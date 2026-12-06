import { test, expect, Page } from '@playwright/test';

const backend = 'http://127.0.0.1:8089/backend';
const testUser = { id: -1, name: 'Prueba automatizada', email: 'qa@example.test' };

async function localSession(page: Page) {
  await page.addInitScript(user => {
    if (!localStorage.getItem('currentUser')) localStorage.setItem('currentUser', JSON.stringify(user));
  }, testUser);
}

test('catálogo real: contrato y detalle', async ({ request }) => {
  const response = await request.get(`${backend}/api.php`);
  expect(response.status()).toBe(200);
  const catalog = await response.json();
  expect(catalog.status).toBe('success');
  expect(catalog.total).toBe(catalog.data.length);
  expect(catalog.total).toBeGreaterThan(0);
  expect(new Set(catalog.data.map((uma: { id: number }) => uma.id)).size).toBe(catalog.total);
  const first = catalog.data[0];
  for (const uma of catalog.data) {
    expect(uma.name).toBeTruthy();
    expect(uma.rarity).toBeGreaterThanOrEqual(1);
    expect(uma.rarity).toBeLessThanOrEqual(5);
    expect(Object.keys(uma.baseStats)).toHaveLength(5);
    expect(Object.keys(uma.aptitudes)).toHaveLength(10);
  }
  const detail = await request.get(`${backend}/api.php?id=${first.id}`);
  expect(detail.status()).toBe(200);
  expect((await detail.json()).data).toEqual(first);
  expect((await request.get(`${backend}/api.php?id=2147483647`)).status()).toBe(404);
});

test('compatibilidad: endpoint y tabla de afinidades disponibles', async ({ request }) => {
  const response = await request.get(`${backend}/api.php?action=compatibility&id=1`);
  expect(response.status(), await response.text()).toBe(200);
  expect(Array.isArray((await response.json()).data)).toBe(true);
});

test('login: guard, credenciales incorrectas y formulario sin conexión', async ({ page, context }) => {
  await page.route('**/backend/login.php', route => route.continue({ url: `${backend}/login.php` }));
  await page.goto('/tabs/tab3');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByPlaceholder('Correo electrónico').fill('qa-inexistente@example.test');
  await page.getByPlaceholder('Contraseña', { exact: true }).fill('clave-invalida');
  await page.getByRole('button', { name: 'INICIAR SESIÓN', exact: true }).click();
  await expect(page.locator('.alert-danger')).toContainText('Revisa tu correo y contraseña');
  await expect(page.getByRole('button', { name: 'INICIAR SESIÓN', exact: true })).toBeEnabled();
  await context.setOffline(true);
  await page.getByRole('button', { name: 'INICIAR SESIÓN', exact: true }).click();
  await expect(page.locator('.alert-danger')).toContainText('Necesitas conexión');
  await expect(page.getByPlaceholder('Correo electrónico')).toHaveValue('qa-inexistente@example.test');
  await expect(page.getByPlaceholder('Contraseña', { exact: true })).toHaveValue('clave-invalida');
  expect(await page.evaluate(() => localStorage.getItem('currentUser'))).toBeNull();
});

test('catálogo en navegador: datos persistentes, vista móvil y recuperación', async ({ page }) => {
  await localSession(page);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const started = Date.now();
  await page.goto('/tabs/tab1');
  await expect(page.locator('.directory-grid app-uma-card').first()).toBeVisible({ timeout: 30000 });
  const count = await page.locator('.directory-grid app-uma-card').count();
  console.log(`Catálogo: ${count} tarjetas en ${Date.now() - started} ms`);
  expect(count).toBeGreaterThan(0);
  const firstName = await page.locator('.directory-grid ion-card-title').first().textContent();
  const firstCard = page.locator('app-uma-card').first();
  await firstCard.locator('ion-segment-button[value="max"]').click();
  await expect(firstCard.locator('ion-segment-button[value="max"]')).toHaveClass(/segment-button-checked/);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/catalogo-movil.png' });

  // Se mantiene disponible la interfaz web; solo se corta el backend.
  // Abrir la web desde cero sin red requiere un service worker que el proyecto no incluye.
  await page.route('**/backend/**', route => route.abort('failed'));
  await page.reload();
  await expect(page.locator('.directory-grid app-uma-card')).toHaveCount(count);
  await expect(page.locator('.status-panel')).toContainText('copia guardada');
  await expect(page.locator('.directory-grid ion-card-title').first()).toHaveText(firstName!);
  await page.unroute('**/backend/**');
  await page.getByRole('button', { name: 'Actualizar catálogo', exact: true }).click();
  await expect(page.locator('.status-panel')).toBeHidden({ timeout: 30000 });
  expect(errors).toEqual([]);
});

test('imágenes en web de producción: guardado completo y reapertura sin backend', async ({ page }) => {
  await localSession(page);
  await page.goto('/tabs/tab1');
  await expect(page.locator('.directory-grid app-uma-card').first()).toBeVisible({ timeout: 30000 });
  const count = await page.locator('.directory-grid app-uma-card').count();
  await expect(page.locator('.image-status')).toContainText('Catálogo e imágenes disponibles sin conexión');
  const stored = await page.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('offline_uma_image_v1_')).length);
  expect(stored).toBe(count);
  await page.route('**/backend/**', route => route.abort('failed'));
  await page.reload();
  await expect(page.locator('.directory-grid app-uma-card')).toHaveCount(count);
  expect(await page.locator('.directory-grid img').evaluateAll(images => images.every(image => (image as HTMLImageElement).src.startsWith('data:image/')))).toBe(true);
});

test('imágenes públicas: CORS y revalidación HTTP', async ({ request }) => {
  const image = 'http://localhost:8088/backend/public/images/oguri_cap.png';
  const origin = 'http://127.0.0.1:4205';
  const response = await request.get(image, { headers: { Origin: origin } });
  expect(response.status()).toBe(200);
  expect(response.headers()['access-control-allow-origin']).toBe('*');
  expect(response.headers()['access-control-expose-headers'].toLowerCase()).toContain('etag');
  expect(response.headers()['access-control-expose-headers'].toLowerCase()).toContain('last-modified');
  const etag = response.headers()['etag'];
  expect(etag).toBeTruthy();
  const preflight = await request.fetch(image, { method: 'OPTIONS', headers: {
    Origin: origin, 'Access-Control-Request-Method': 'GET',
    'Access-Control-Request-Headers': 'if-none-match,if-modified-since'
  } });
  expect(preflight.ok()).toBeTruthy();
  expect(preflight.headers()['access-control-allow-headers'].toLowerCase()).toContain('if-none-match');
  expect(preflight.headers()['access-control-allow-headers'].toLowerCase()).toContain('if-modified-since');
  const cached = await request.get(image, { headers: { Origin: origin, 'If-None-Match': etag } });
  expect(cached.status()).toBe(304);
  expect(cached.headers()['access-control-allow-origin']).toBe('*');
});

test('contacto: cola persistente sin red y sincronización real sin duplicados', async ({ page, context, request }) => {
  await localSession(page);
  await page.route('**/backend/formulario-contacto.php*', route => route.continue({ url: `${backend}/formulario-contacto.php` }));
  const marker = `QA offline ${Date.now()}`;
  await page.goto('/tabs/tab2');
  await expect(page.getByRole('button', { name: /ENVIAR/ })).toBeEnabled();
  await page.locator('input[placeholder="Ingresa tu nombre"]').fill('Prueba');
  await page.locator('input[placeholder="Ingresa tu apellido"]').fill('Automatizada');
  await page.locator('input[placeholder="ejemplo@correo.com"]').fill('qa@example.test');
  await page.locator('textarea[placeholder="Escribe tu mensaje aquí..."]').fill(marker);
  await context.setOffline(true);
  await page.getByRole('button', { name: /GUARDAR PARA ENVIAR/ }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('offline_pending_contact_messages') || '[]').length)).toBe(1);
  await expect(page.locator('textarea[placeholder="Escribe tu mensaje aquí..."]')).toHaveValue('');
  try {
    await context.setOffline(false);
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('offline_pending_contact_messages') || '[]').length)).toBe(0);
    await expect(page.locator('.form-card-content [role="status"]')).toContainText('Todos los mensajes pendientes se enviaron correctamente');
    const response = await request.get(`${backend}/formulario-contacto.php`);
    const matches = (await response.json()).data.filter((item: { mensaje: string }) => item.mensaje === marker);
    expect(matches).toHaveLength(1);
  } finally {
    await context.setOffline(false);
    const response = await request.get(`${backend}/formulario-contacto.php`);
    for (const item of (await response.json()).data) {
      if (item.mensaje === marker) await request.delete(`${backend}/formulario-contacto.php?id=${item.id}`);
    }
  }
});

test('perfil: edición local persistente y cierre de sesión', async ({ page }) => {
  await localSession(page);
  await page.goto('/tabs/tab3');
  await expect(page.locator('ion-card-title')).toHaveText(testUser.name);
  await page.getByRole('button', { name: 'MODIFICAR INFORMACIÓN' }).click();
  await page.getByRole('alertdialog').getByPlaceholder('Nombre completo').fill('Nombre de prueba actualizado');
  await page.getByRole('button', { name: 'Guardar Cambios', exact: true }).click();
  await page.reload();
  await expect(page.locator('ion-card-title')).toHaveText('Nombre de prueba actualizado');
  await page.getByRole('button', { name: 'CERRAR SESIÓN', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cerrar Sesión', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem('currentUser'))).toBeNull();
});
