import { test, expect } from '@playwright/test';

const baseStats = { speed: 100, stamina: 90, power: 80, guts: 70, wit: 60 };
const emptyRanks = { turf: 'G', dirt: 'G', short: 'G', mile: 'G', medium: 'G', long: 'G', front: 'G', leader: 'G', betweener: 'G', chaser: 'G' };
const umas = [
  { id: 1, name: 'Águila', rarity: 1, imageUrl: '', baseStats, growthRates: baseStats, aptitudes: { ...emptyRanks, turf: 'A', short: 'S', front: 'A' } },
  { id: 2, name: 'Bravo', rarity: 5, imageUrl: '', baseStats: { ...baseStats, speed: 120 }, growthRates: baseStats, aptitudes: { ...emptyRanks, dirt: 'A', mile: 'A', leader: 'A' } },
  { id: 3, name: 'Charlie', rarity: 3, imageUrl: '', baseStats, growthRates: baseStats, aptitudes: { ...emptyRanks, turf: 'B', long: 'A', chaser: 'A' } }
];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('currentUser', JSON.stringify({ id: -1, name: 'Prueba', email: 'qa@example.test' })));
  await page.route('**/backend/api.php', route => route.fulfill({ json: { status: 'success', data: umas } }));
});

test('búsqueda, filtros combinados, orden y reinicio en escritorio', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tabs/tab1');
  const cards = page.locator('.directory-grid app-uma-card');
  const filters = page.locator('.catalog-sidebar app-catalog-filters');
  await expect(cards).toHaveCount(3);
  await page.getByRole('searchbox', { name: 'Buscar Uma Musume' }).fill('aguila');
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText('Águila');
  await page.getByRole('searchbox', { name: 'Buscar Uma Musume' }).fill('');
  await filters.getByRole('checkbox', { name: 'Turf' }).check();
  await expect(cards).toHaveCount(1);
  await filters.getByRole('checkbox', { name: 'Dirt' }).check();
  await expect(cards).toHaveCount(2);
  await filters.getByRole('checkbox', { name: 'Mile' }).check();
  await filters.getByRole('checkbox', { name: 'Leader' }).check();
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText('Bravo');
  await filters.getByRole('button', { name: '1★' }).click();
  await expect(page.getByText('No hay corredoras que coincidan con los filtros.')).toBeVisible();
  await filters.getByRole('button', { name: 'Reset All' }).click();
  await expect(cards).toHaveCount(3);
  await filters.getByLabel('Sort By').selectOption('speed-desc');
  await expect(cards.first()).toContainText('Bravo');
  await filters.getByRole('button', { name: '5★' }).click();
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText('Bravo');
  await page.route('**/backend/api.php', route => route.abort('failed'));
  await page.reload();
  await expect(page.locator('.status-panel')).toContainText('copia guardada');
  await expect(cards).toHaveCount(3);
  await filters.getByRole('checkbox', { name: 'Dirt' }).check();
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText('Bravo');
});

test('los accesos móviles actualizan el mismo estado de filtros', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tabs/tab1');
  await expect(page.locator('.directory-grid app-uma-card')).toHaveCount(3);
  await page.getByRole('button', { name: 'Rarity', exact: true }).click();
  let modal = page.locator('ion-modal.filter-modal');
  await modal.getByRole('button', { name: '5★' }).click();
  await modal.getByRole('button', { name: 'Cerrar filtros' }).click();
  await expect(page.locator('.directory-grid app-uma-card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Sort', exact: true }).click();
  modal = page.locator('ion-modal.filter-modal');
  await expect(modal.getByRole('button', { name: '5★' })).toHaveAttribute('aria-pressed', 'true');
  await modal.getByRole('button', { name: 'Reset All' }).click();
  await modal.getByLabel('Sort By').selectOption('name-desc');
  await modal.getByRole('button', { name: 'Cerrar filtros' }).click();
  await expect(page.locator('.directory-grid app-uma-card')).toHaveCount(3);
  await expect(page.locator('.directory-grid app-uma-card').first()).toContainText('Charlie');
});
