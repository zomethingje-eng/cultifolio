/**
 * Round 414 (docs/REVIEW-ROUND-414.md), on the served pages of the second server (@files), where Copiapoa humilis stands for
 * a page whose rain the stations show too high and C. cinerea for one with no gauge among its places. Proves:
 *
 * 1. The Rain card's line, the row's six cards one height, nothing wider than the page; the sheet's sentences and sources.
 * 2. No gauge among its places: nothing on the card, the sentence on the sheet.
 * 3. A genus's page and Compare say it after the marked plant's rain and not after the other's.
 * 4. /about/how has the rule where the card's line in it leads.
 *
 * On 7af2fb4f every test FAILED: neither line was in the page.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { openSix } from './helpers/six';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const CARD = 'Reads high: gauges in the north of Chile catch less';

for (const [w, h] of [[360, 780], [390, 844], [1280, 900]] as const) test(`r414b 1: the card and its sheet at ${w} px @files`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  await page.goto('/species/copiapoa-humilis'); await ready(page);
  await expect(page.locator('#rain-high')).toHaveText(CARD);
  const rows = await page.evaluate(() => {
    const by = new Map<number, number[]>();
    for (const b of document.querySelectorAll('button[id^=six-btn-]')) { const r = b.getBoundingClientRect(), t = Math.round(r.top); by.set(t, [...(by.get(t) ?? []), Math.round(r.height)]); }
    return [...by.values()];
  });
  expect(rows.flat()).toHaveLength(6);
  for (const r of rows) expect(Math.max(...r) - Math.min(...r)).toBeLessThanOrEqual(1);
  expect(await fits(page)).toBe(true);
  await openSix(page, 'rain');
  await expect(page.locator('#rain-gauges')).toContainText('At all 11 weather stations we have read in the north of Chile, CHELSA gives more than twice what the gauges average');
  await expect(page.locator('#rain-gauges + .psrc')).toContainText('read 26 December 2026');
  expect(await fits(page)).toBe(true);
});

test('r414b 2: no gauge among its places @files', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await expect(page.locator('#rain-high')).toHaveCount(0);
  await openSix(page, 'rain');
  await expect(page.locator('#rain-gauges')).toContainText('No rain gauge we have read stands among these places.');
});

test('r414b 3: a genus and Compare @files', async ({ page }) => {
  await page.goto('/genus/copiapoa'); await ready(page);
  await expect(page.locator('main')).toContainText(/mm of rain a year, reads high/);
  expect(((await page.locator('main').innerText()).match(/reads high/g) ?? []).length).toBe(1);
  await page.goto('/compare?s=copiapoa-humilis,copiapoa-cinerea'); await ready(page);
  await expect(page.locator('.pairrow.m-rain .cell').first()).toContainText(CARD);
  await expect(page.locator('.pairrow.m-rain .cell').nth(1)).not.toContainText('Reads high');
});

test('r414b 4: the rule on /about/how @files', async ({ page }) => {
  await page.goto('/about/how#rain-gauges'); await ready(page);
  await expect(page.locator('#rain-gauges')).toBeInViewport();
  await expect(page.locator('#brief-rain')).toHaveCount(1);
});
