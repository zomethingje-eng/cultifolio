/**
 * Round 332 (r260b-region 1, found once round 319's fixture index held the record low and the coldest month's night):
 * on a phone the browse view's order line, its links 44 px tall each, took three lines, and with the actions under it
 * put Namibia's first plant at 854 px, below the first screen. Under 900 px the order is now one line that opens
 * (details.sortd): its summary says the order now, its links inside as before. From 900 px the line is as it was.
 *
 * 1. At 390 px: the fold is closed, one line of at least 44 px, saying "Order: A–Z"; the wide line is not drawn.
 *    Opened, the links are there, each 44 px tall, the current one marked; following one keeps the page and the new
 *    order is the summary's.
 * 2. At 1280 px: the wide line is drawn as before and the fold is not.
 * Failed on the base: no details.sortd.
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

test('r332d 1: at 390 px the order is one line that opens @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/browse?view=list'); await ready(page);
  const fold = page.locator('.bv details.sortd');
  await expect(fold).toBeVisible();
  await expect(fold).not.toHaveAttribute('open', '');
  await expect(page.locator('.bv .sort.wide-sort')).toBeHidden();
  const sum = fold.locator('summary');
  await expect(sum).toHaveText('Order: A–Z');
  const box = (await sum.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  await sum.click();
  await expect(fold).toHaveAttribute('open', '');
  const links = fold.locator('a');
  await expect(links).toHaveText(['A–Z', "coldest month's nights, coldest first", 'record low, coldest first']);
  for (const b of await links.evaluateAll((as) => as.map((a) => a.getBoundingClientRect().height))) expect(b).toBeGreaterThanOrEqual(44);
  await expect(fold.locator('a[aria-current]')).toHaveText('A–Z');
  await fold.getByRole('link', { name: 'record low, coldest first' }).click();
  await expect(page).toHaveURL(/sort=low/);
  await ready(page);
  await expect(page.locator('.bv details.sortd summary')).toHaveText('Order: record low, coldest first');
});

test('r332d 2: at 1280 px the order line is as it was, and no fold', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/browse?view=list'); await ready(page);
  await expect(page.locator('.bv .sort.wide-sort')).toBeVisible();
  await expect(page.locator('.bv .sort.wide-sort')).toHaveText("Order: A–Z coldest month's nights, coldest first record low, coldest first (most grown is not counted in this build)");
  await expect(page.locator('.bv details.sortd')).toBeHidden();
});
