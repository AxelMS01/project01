import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('currentUser', JSON.stringify({ id: -1, name: 'QA ubicación', email: 'qa@example.test' })));
  // Estas pruebas verifican fallos de red de forma determinista, sin depender del servidor de mosaicos.
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
});

test('exploración sin permiso, navegación, marcadores, enlaces y diseño móvil', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tabs/locations');
  await expect(page.locator('.place-card')).toHaveCount(4);
  await expect(page.locator('option[value="distance"]')).toHaveJSProperty('disabled', true);
  await expect(page.locator('.coordinates')).toHaveCount(0);
  await expect(page.locator('.distance')).toHaveCount(0);
  await expect(page.locator('.leaflet-interactive')).toHaveCount(4);
  await expect(page.getByRole('alert')).toContainText('mosaicos');
  const tokyo = page.locator('[data-place-id="tokyo-racecourse"]');
  await expect(tokyo.getByRole('link', { name: 'Abrir Google Maps' })).toHaveAttribute('href', 'https://www.google.com/maps/search/?api=1&query=35.6625,139.485');
  await tokyo.getByRole('button', { name: 'Ver en el mapa' }).click();
  await expect(page.locator('.selected-place')).toContainText('Tokyo Racecourse');
  await expect(page.locator('.leaflet-popup')).toContainText('Tokyo Racecourse');
  await page.locator('[aria-label="Seleccionar Tokyo Racecourse"]').focus();
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/locations-mobile.png', fullPage: true });
  await page.locator('ion-tab-button[tab="tab1"]').click();
  await page.getByRole('link', { name: 'Abrir perfil', exact: true }).click();
  await expect(page).toHaveURL(/tab3$/);
  await page.getByRole('tab', { name: 'Real World Locations' }).click();
  await expect(page.locator('.leaflet-interactive')).toHaveCount(4);
  expect(errors).toEqual([]);
});

test('coordenadas web de prueba fuera de Japón y orden de proximidad', async ({ page, context }) => {
  // Posición simulada EXCLUSIVAMENTE por Playwright; no es evidencia de GPS físico.
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 19.4326, longitude: -99.1332, accuracy: 1500 });
  await page.goto('/tabs/locations');
  await expect(page.locator('.coordinates')).toHaveCount(0);
  await page.getByRole('button', { name: 'Obtener mi ubicación', exact: true }).click();
  await expect(page.getByTestId('latitude')).toHaveText('19,432600');
  await expect(page.getByTestId('longitude')).toHaveText('-99,133200');
  await expect(page.locator('.distance')).toHaveCount(4);
  await expect(page.getByText('El dispositivo proporcionó una ubicación aproximada', { exact: false })).toBeVisible();
  await page.getByLabel('Ordenar lugares').selectOption('distance');
  const distances = await page.locator('.distance').allTextContents();
  const numbers = distances.map(value => Number(value.replace(/[^\d,]/g, '').replace(',', '.')));
  expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
  await page.getByLabel('Ordenar lugares').selectOption('name');
  await expect(page.locator('.place-card h3').first()).toHaveText('Kasamatsu Racecourse');
  expect(await page.evaluate(() => Object.keys(localStorage).some(key => /latitude|longitude|geolocation/i.test(key)))).toBe(false);
});

test('permiso rechazado y reintento conservan el catálogo sin distancias', async ({ page, context }) => {
  await context.clearPermissions();
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_success, failure) => failure?.({ code: 1, message: 'Denied' } as GeolocationPositionError);
  });
  await page.goto('/tabs/locations');
  await page.getByRole('button', { name: 'Obtener mi ubicación', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'No concediste' })).toBeVisible();
  await expect(page.locator('.place-card')).toHaveCount(4);
  await expect(page.locator('.distance')).toHaveCount(0);
  await page.getByRole('button', { name: 'Volver a intentar' }).click();
  await expect(page.getByRole('button', { name: 'Volver a intentar' })).toBeEnabled();
});

test('sin Internet mantiene catálogo y muestra aviso', async ({ page, context }) => {
  await page.goto('/tabs/locations');
  await expect(page.locator('.place-card')).toHaveCount(4);
  await context.setOffline(true);
  await expect(page.locator('.locations-shell [role="status"]')).toContainText('Sin conexión a Internet');
  await expect(page.locator('.place-card')).toHaveCount(4);
  await expect(page.locator('option[value="distance"]')).toHaveJSProperty('disabled', true);
  await context.setOffline(false);
});
