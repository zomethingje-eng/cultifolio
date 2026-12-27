/**
 * Round 404 (docs/REVIEW-ROUND-404.md; the second outside reviews), on the served pages, for what the site's own styles decide:
 *
 * 1. A region's page in the order "coldest record low first" says where each low is read and names the region; in its own
 *    order it has no such line; nothing slides sideways.
 * 2. Maihueniopsis domeykoensis, read from 4 records: the six carry no bar and say why; "from 4 records" stands after the low
 *    in the closed line on a phone, whole in the index of sections on a desktop, and in the chart's label, inside the chart.
 *
 * The words of a part-sea cell, which no page of the fixture has, are r404a to r404c's.
 * On a0e3518d, read from its code and not run there: both FAIL (no line; bars from 4 records, the chart's low bare).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });
const slides = (page: Page) => page.evaluate(() => { window.scrollTo(300, window.scrollY); const x = window.scrollX; window.scrollTo(0, window.scrollY); return x; });

test('r404d 1: the order by the record low says where a low is read @phone', async ({ page }) => {
  await page.goto('/region/chile-north?sort=low'); await ready(page);
  await expect(page.locator('#bv-low-order')).toHaveText("These are plants native to Chile North, in the order of their record low. Each low is read at one typical spot in the plant's whole range, which can be outside Chile North.");
  expect(await slides(page)).toBe(0);
  await page.goto('/region/chile-north'); await ready(page);
  await expect(page.locator('#bv-low-order')).toHaveCount(0);
});

test('r404d 2: four records: no bar and why, and the low says how few wherever it is printed @phone', async ({ page }) => {
  await page.goto('/species/maihueniopsis-domeykoensis'); await ready(page);
  await expect(page.locator('#six-bars')).toHaveText('No bar under these figures: 4 wild spots are too few to rank them among other species.');
  await expect(page.locator('dl.six .pbar')).toHaveCount(0);
  if ((page.viewportSize()?.width ?? 0) < 900) await expect(page.locator('[data-fold="s-cold"]')).toContainText(/Record low −?0\.2\s°C( in \d{4})?, from 4 wild spots/);
  else {
    const fact = page.locator('nav.sindex a[href="#hardiness"] .ixf');
    await expect(fact).toHaveText(/^record .*0\.2\s°C from 4 wild spots$/);
    expect(await fact.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
    // The longest it can be: both doubts, whole at a desktop's narrowest.
    await page.setViewportSize({ width: 920, height: 800 });
    await fact.evaluate((e) => { e.textContent = 'record −12.6 °C from 11 wild spots, reads warm'; });
    expect(await fact.evaluate((e) => [e.scrollWidth <= e.clientWidth, e.getClientRects().length])).toEqual([true, 1]);
  }
  await page.evaluate(() => { for (const id of ['s-climate', 'one-chart-fold']) { const d = document.getElementById(id)?.closest('details') ?? document.getElementById(id); if (d instanceof HTMLDetailsElement) d.open = true; } });
  const svg = page.locator('figure.climo svg:visible').first();
  await svg.scrollIntoViewIfNeeded();
  const label = svg.locator('.extlab', { hasText: 'from 4 wild spots' });
  await expect(label).toHaveCount(1);
  await expect.poll(async () => { const a = (await svg.boundingBox())!, b = (await label.boundingBox())!; return b.x >= a.x && b.x + b.width <= a.x + a.width; }).toBe(true);
  expect(await slides(page)).toBe(0);
});
