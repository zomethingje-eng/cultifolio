/**
 * Round 425 (docs/REVIEW-ROUND-425.md; the reviewer's replies 128 and 129, Design's replies 30 and 31), on the pages as served:
 *
 * 1. Every tile with a habitat climate gives the coldest month's nights first and beside it the record low or that the page has none,
 *    both whole at 320 px; read aloud, each figure stands before its whole label (round 433 made the two lines one).
 * 2. The two orders by their names, the nights first; a saved link by the record low still sorts by it.
 * 3. A flora's habitat text stands under "Habitat in brief", in sight with nothing pressed, and nowhere else; the flowering time stays.
 * 4. The Light sheet says first that it counts no shade.
 * 5. /group is "Plant groups" and says what the groups are.
 *
 * On cfe80aa6 (rounds 422 to 424) every test fails.
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

test('r425b 1: one cold figure on every tile, the record low beside it, whole on a narrow screen @phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/browse?climate=1');
  await ready(page);
  const tiles = page.locator('.tiles li');
  await expect(tiles.first()).toBeVisible();
  const n = await tiles.count(); // each with a record low: the fixture's only page without one has no climate (its words: r425a 1)
  expect(n).toBeGreaterThan(1);
  for (let i = 0; i < n; i++) {
    const cold = tiles.nth(i).locator('.meta.cold');
    await expect(cold).toHaveCount(1);
    await expect(cold.locator('[aria-hidden="true"]')).toHaveText(/^\u2212?[\d.]+\s°[CF]\saverage, (\u2212?[\d.]+\s°[CF]\srecord\slow|no record low on this page)/);
    await expect(cold.locator('.sr')).toHaveText(/^\u2212?[\d.]+\s°[CF] · coldest month's nights, average.*, (\u2212?[\d.]+\s°[CF] · record low|no record low on this page)/);
  }
  expect(await page.locator('.tiles .meta.cold').evaluateAll((xs) => xs.filter((x) => x.scrollWidth > x.clientWidth + 1 || getComputedStyle(x).textOverflow === 'ellipsis').length)).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('r425b 2: the two orders by name, and a saved link by the record low @phone', async ({ page }) => {
  await page.goto('/browse?sort=low');
  await ready(page);
  await expect(page.locator('.bv .sort.wide-sort a')).toHaveText(['A–Z', "coldest month's nights, coldest first", 'record low, coldest first']);
  await expect(page.locator('.bv .sort.wide-sort a[aria-current="true"]')).toHaveText('record low, coldest first');
});

test('r425b 3: a flora\'s habitat text stands under the brief, in sight, and nowhere else @phone', async ({ page }) => {
  await page.goto('/species/astrophytum-asterias');
  await ready(page);
  const row = page.locator('#ls-test-flora-grows');
  await expect(row).toHaveCount(1);
  await expect(row).toBeVisible();
  await expect(row).toContainText('“Made-up slopes, alt. 50 m.”');
  expect(await row.evaluate((r) => { const b = document.querySelector('section.brief')!; return { after: !!(b.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING), gap: Math.round(r.getBoundingClientRect().top - b.getBoundingClientRect().bottom), wild: !!r.closest('#s-habitat, [data-fold="s-habitat"]') }; }))
    .toEqual({ after: true, gap: expect.any(Number), wild: false });
  await expect(page.locator('#ls-test-flora-flowers')).toHaveCount(1);
});

test('r425b 4: the Light sheet says first that no shade is counted @phone', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  await page.getByRole('button', { name: /^Light/ }).first().click();
  await expect(page.locator('#light-open')).toBeVisible();
  await expect(page.locator('#light-open')).toHaveText('Light over open ground where it grows wild. It does not count shade from other plants or rocks.');
});

test('r425b 5: plant groups, and what they are @phone', async ({ page }) => {
  await page.goto('/group');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Plant groups');
  await expect(page.locator('#group-what')).toHaveText('The groups growers sort plants into. None says what a plant needs.');
  await expect(page.locator('main')).not.toContainText(/care group/i);
});
