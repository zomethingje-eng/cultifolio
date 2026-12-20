/**
 * r313c-area-names: round 313 (the owner's D54; D57), the fifteen area names as Kew's file writes them, in the browser.
 *
 * 1. A renamed region's page: its heading is Kew's name, and it says the scheme's 2001 name in that table's spelling.
 * 2. An old address is followed to the region's own, its query kept; /region/panama is Panamá's own page, with no
 *    2001 sentence.
 * 3. A species page whose file was built before the round ("Sudan" among its introduced regions, the fixture
 *    Hesperocyparis lusitanica) names the area by its code: "Sudan-South Sudan".
 *
 * The search box's offer of "Turkey" and "Yugoslavia" is held on the server by r313b 3: the box lists a region only
 * where species are native to it, and the fixture corpus has none native to the fifteen.
 * Not run on the old code: there /region/turkiye is a 404.
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

test('r313c 1: a renamed region\'s page names it as Kew does, and says the 2001 name', async ({ page }) => {
  await page.goto('/region/turkiye'); await ready(page);
  await expect(page.locator('h1')).toHaveText('Türkiye');
  await expect(page.locator('#name-2001')).toHaveText('The scheme’s 2001 edition names this area “Turkey”.');
  await page.goto('/region/gambia'); await ready(page);
  await expect(page.locator('h1')).toHaveText('Gambia');
  await expect(page.locator('#name-2001')).toHaveText('The scheme’s 2001 edition names this area “Gambia, The”.');
  await expect(page.locator('header.ehead')).not.toContainText('Kew writes');
});

test('r313c 2: an old address leads to the region, its query kept; /region/panama is Panamá\'s own', async ({ page }) => {
  await page.goto('/region/yugoslavia?view=list'); await ready(page);
  expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe('/region/nw-balkan-pen?view=list');
  await expect(page.locator('h1')).toHaveText('NW. Balkan Pen.');
  await expect(page.locator('#name-2001')).toHaveText('The scheme’s 2001 edition names this area “Yugoslavia”.');
  const res = await page.goto('/region/panama'); await ready(page);
  expect(res?.status()).toBe(200);
  expect(new URL(page.url()).pathname).toBe('/region/panama');
  await expect(page.locator('h1')).toHaveText('Panamá');
  await expect(page.locator('#name-2001')).toHaveCount(0);
});

test('r313c 3: a page file built before the round is named by its codes', async ({ page }) => {
  await page.goto('/species/hesperocyparis-lusitanica'); await ready(page);
  const cell = page.locator('#introduced');
  await expect(cell).toContainText('Sudan-South Sudan');
  // The old name alone, "Sudan", is nowhere once the new one is taken out.
  expect((await cell.innerText()).replaceAll('Sudan-South Sudan', '')).not.toContain('Sudan');
});
