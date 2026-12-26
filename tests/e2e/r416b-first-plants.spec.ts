/**
 * Round 416 (docs/REVIEW-ROUND-416.md; Design's hand-off of 26 December 2026, the rows above the plants). Proves, on a phone:
 *
 * 1. A region's first row of plants, photographs and names, ends above the bar at the foot of a 390 by 844 screen.
 * 2. Pin, Share, Download CSV and "Its columns and sources" are drawn once: under the plants and above the pages under 700 px,
 *    in the row over them from 700 px.
 * 3. Filters, the count and Tiles / List / Map stand on one row, a filtered count of the longest kind among them, with no
 *    sideways scroll at 360 px; a filtered list says of how many.
 *
 * On ff9dfc43: 1, 2 and 3 FAIL (the four links stand over the plants; the switch on a row of its own).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
const LINKS = ['Share link', 'Download CSV', 'Its columns and sources'];

test('r416b 1: the first row of plants whole on a phone\'s first screen @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/region/namibia'); await ready(page);
  const ends = await page.locator('ul.tiles li .nm').evaluateAll((es) => es.slice(0, 2).map((e) => e.getBoundingClientRect().bottom));
  expect(Math.max(...ends)).toBeLessThan(787);
});

test('r416b 2: the four links once each, under the plants on a phone and over them from 700 px @phone', async ({ page }) => {
  for (const [w, under] of [[390, true], [699, true], [700, false], [1280, false]] as const) {
    await page.setViewportSize({ width: w, height: 844 });
    await page.goto('/region/namibia'); await ready(page);
    const pin = page.getByRole('button', { name: 'Pin this view' });
    await expect(pin, `${w}`).toHaveCount(1);
    const first = (await page.locator('ul.tiles li').first().boundingBox())!, last = (await page.locator('ul.tiles li').last().boundingBox())!, pages = (await page.locator('nav.pager').boundingBox())!;
    for (const l of [pin, ...LINKS.map((t) => page.locator('a:visible', { hasText: t }))]) {
      await expect(l).toHaveCount(1);
      const y = (await l.boundingBox())!.y;
      if (under) { expect(y, `${w}`).toBeGreaterThanOrEqual(last.y + last.height); expect(y).toBeLessThan(pages.y); }
      else expect(y, `${w}`).toBeLessThan(first.y);
    }
  }
});

test('r416b 3: the bar is one row, at its longest count too; a filtered list says of how many @phone', async ({ page }) => {
  for (const w of [390, 360, 320]) {
    await page.setViewportSize({ width: w, height: 740 });
    await page.goto('/browse?r=NAM&climate=1'); await ready(page);
    await expect(page.locator('.phonebar .cnt')).toHaveText(/^\d+ of \d+/);
    await page.locator('.phonebar .cnt').evaluate((e) => { e.querySelector('b')!.textContent = '9,999'; e.querySelector('.of')!.textContent = 'of 11,121'; });
    await page.locator('.phonebar .filters').evaluate((e) => { e.textContent = 'Filters (3)'; });
    const bar = (await page.locator('.phonebar').boundingBox())!;
    expect(bar.height, `${w}`).toBeLessThan(70);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${w}`).toBe(true);
  }
});
