/**
 * Round 374 (docs/REVIEW-ROUND-374.md): what the other places as typical read, beside the average coldest night. On the second
 * server (@files), where Copiapoa cinerea holds a span of twelve weather cells, 4.4 to 8.6 °C, 3.1 to 10.2 °C over all of
 * them, and reads 6.2 °C at the place shown. Proves:
 *
 * 1. The cold card has one line for it, the six cards of a row stay one height, and nothing is wider than the page.
 * 2. The card's sheet gives the eight in ten and the two ends, and no longer the count alone (round 373).
 * 3. The zone under the name is one zone; its words for a screen reader, and "How cold it gets", give the run.
 * 4. "Set it beside where you grow": inside the span neither warmer nor cooler is said; outside, the span follows; the box
 *    keeps within a line of its height through both (round 379).
 * 5. Compare gives the span under the figure, and the row says once what it is.
 *    A page with yearly lows and no span worked out says so (Copiapoa cinerea on the first server).
 * 6. A sheet scrolled keeps its title clear: nothing in it is drawn over the title (it was, on the live site to round 373).
 *
 * On 333681ae every test FAILED: a page held no span; the sheet's steps were over its title.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { openSix, closeSix } from './helpers/six';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });
const SLUG = '/species/copiapoa-cinerea';
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

for (const [w, h] of [[390, 844], [1280, 900]] as const) test(`r374b 1: the card's line, the row's height and the page's width at ${w} px @files`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(SLUG); await ready(page);
  await expect(page.locator('#cold-alike')).toHaveText('Most typical places: 4 to 9\u00a0°C');
  const rows = await page.evaluate(() => {
    const by = new Map<number, number[]>();
    for (const b of document.querySelectorAll('button[id^=six-btn-]')) { const r = b.getBoundingClientRect(), t = Math.round(r.top); by.set(t, [...(by.get(t) ?? []), Math.round(r.height)]); }
    return [...by.values()];
  });
  expect(rows.flat()).toHaveLength(6);
  for (const r of rows) expect(Math.max(...r) - Math.min(...r)).toBeLessThanOrEqual(1);
  expect(await fits(page)).toBe(true);
});

test('r374b 2, 3: the sheet, the zone and How cold it gets @files', async ({ page }) => {
  await page.goto(SLUG); await ready(page);
  const s = await openSix(page, 'cold');
  await expect(s.locator('#cold-span')).toHaveText('Eight in ten of the typical places read from 4.4 to 8.6\u00a0°C; all of them, from 3.1 to 10.2\u00a0°C.');
  await expect(s).not.toContainText('as close to the middle');
  await closeSix(page, 'cold');
  const RUN = '11a at the place shown. Most typical places run from 10b to 11b.';
  await expect(page.locator(`a[href="#hardiness"][title="${RUN}"]`)).toHaveCount(1);
  await expect(page.locator('#zone-run')).toHaveText(RUN);
});

test('r374b 4: the comparison inside the span and outside it, the box within a line through both @files', async ({ page }) => {
  await page.goto(SLUG); await ready(page);
  const heights: number[] = [];
  for (const [kind, t, says, not] of [
    ['windowsill', '7', "is within what most of this plant's typical places read, 4.4 to 8.6\u00a0°C. The place shown reads 6.2\u00a0°C.", /warmer|cooler/],
    ['greenhouse', '12', 'Most typical places read from 4.4 to 8.6\u00a0°C.', /is within what/]
  ] as const) {
    await page.locator(`#set-beside [data-kind=${kind}]`).click();
    await page.locator('#where-temp').fill(t); await page.locator('#where-save').click();
    await expect(page.locator('dialog.sheet[aria-labelledby="where-h"]')).toBeHidden();
    await expect(page.locator('#set-beside-answer')).toContainText(says);
    await expect(page.locator('#set-beside-answer')).not.toContainText(not);
    heights.push(await page.locator('#set-beside').evaluate((e) => Math.round(e.getBoundingClientRect().height)));
  }
  // Round 379: each answer takes its own height, and the two kinds are a line apart at most (one height for both until then).
  expect(Math.abs(heights[1] - heights[0])).toBeLessThanOrEqual(25);
});

test('r374b 5: Compare gives the span under the figure @files', async ({ page }) => {
  await page.goto('/compare?s=copiapoa-cinerea,copiapoa-humilis'); await ready(page);
  await expect(page.getByText('4 to 9\u00a0°C', { exact: true })).toBeVisible();
  await expect(page.getByText('Under each figure: what its typical places read.')).toHaveCount(1);
  expect(await fits(page)).toBe(true);
});

test('r374b 6: a scrolled sheet keeps its title clear @phone', async ({ page }) => {
  await page.goto(SLUG); await ready(page);
  await expect(page.locator('#cold-alike')).toHaveText('Typical places not worked out yet');
  await openSix(page, 'cold');
  await expect(page.locator('dialog[open] #cold-span')).toHaveText('The other typical places are not worked out for this page yet.');
  const over = await page.evaluate(() => {
    const d = document.querySelector('dialog[open]')!, h = d.querySelector('header')!, panel = h.parentElement!, said: string[] = [];
    const room = panel.scrollHeight - panel.clientHeight;
    for (let y = 0; y <= room; y += 12) {
      panel.scrollTop = y;
      const r = h.getBoundingClientRect();
      if (Math.abs(r.top - panel.getBoundingClientRect().top) > 1) said.push(`${y}: the title is ${r.top - panel.getBoundingClientRect().top} px down`);
      for (const x of [r.left + 11, r.left + 60]) for (const dy of [2, 8, r.height / 2, r.height - 4]) {
        const e = document.elementFromPoint(x, r.top + dy);
        if (e && e !== panel && !h.contains(e)) said.push(`${y}: ${e.tagName} ${e.textContent?.slice(0, 30)}`);
      }
    }
    return { room, said };
  });
  expect(over.room).toBeGreaterThan(200);
  expect(over.said).toEqual([]);
});
