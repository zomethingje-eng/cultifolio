/**
 * r260b-months: round 260, the UX hand-off's 94.6, the grower's report form's month pickers.
 *
 * 1. At 1280 px each month picker ("Months kept dry", "Months it flowered") is one row of twelve, Jan to Dec left to right.
 * 2. At 390 px each is two rows of six, every chip at least 44 px tall.
 * 3. The pickers' legends are set as the form's other field labels are (the class swap: `.field > .lbl`), not in
 *    sentence case beside small-capital labels.
 *
 * Not run on the old code. There, by the hand-off's measure on /guides/write?species=welwitschia-mirabilis: a wrapped row
 * of 42 x 34 px chips, eleven and then "Dec" alone at 1280 px, seven and five at 390 px; the legend in sentence case.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ locale: 'en-GB', serviceWorkers: 'block' });

const PICKERS = ['#m-flower']; // round 458: the dry months are said in the winter's words

async function chips(page: Page, sel: string) {
  return page.locator(`${sel} button.mchip`).evaluateAll((bs) => bs.map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent!.trim(), x: r.left, y: Math.round(r.top), h: r.height }; }));
}

test('r260b-months 1: at 1280 px each month picker is one row of twelve', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/guides/write?species=copiapoa-cinerea'); await ready(page);
  await page.locator('#r-figures > summary').click(); // round 406: the months are in the one fold
  for (const sel of PICKERS) {
    const c = await chips(page, sel);
    expect(c.map((x) => x.t)).toEqual(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);
    expect(new Set(c.map((x) => x.y)).size, `${sel}: one row`).toBe(1);
    for (let i = 1; i < 12; i++) expect(c[i].x).toBeGreaterThan(c[i - 1].x);
    // Each chip's word fits its chip.
    const cut = await page.locator(`${sel} button.mchip`).evaluateAll((bs) => bs.filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent));
    expect(cut).toEqual([]);
  }
});

test('r260b-months 2: at 390 px two rows of six, each chip at least 44 px tall @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/guides/write?species=copiapoa-cinerea'); await ready(page);
  await page.locator('#r-figures > summary').click(); // round 406: the months are in the one fold
  for (const sel of PICKERS) {
    const c = await chips(page, sel);
    expect(c).toHaveLength(12);
    const rows = [...new Set(c.map((x) => x.y))];
    expect(rows, `${sel}: two rows`).toHaveLength(2);
    expect(c.filter((x) => x.y === rows[0]).map((x) => x.t)).toEqual(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']);
    expect(c.filter((x) => x.y === rows[1]).map((x) => x.t)).toEqual(['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);
    for (const x of c) expect(x.h, `${sel} ${x.t}`).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('r260b-months 3: the pickers\' legends are set as the other field labels are', async ({ page }) => {
  await page.goto('/guides/write?species=copiapoa-cinerea'); await ready(page);
  await page.locator('#r-figures > summary').click(); // round 406: the months are in the one fold
  const look = (sel: string) => page.locator(sel).first().evaluate((e) => { const s = getComputedStyle(e); return [s.textTransform, s.fontSize, s.fontWeight, s.letterSpacing, s.color].join(' '); });
  const label = await look('label.field:has(#m-setting) > span');
  for (const sel of PICKERS) expect(await look(`${sel} > legend`), sel).toBe(label);
});
