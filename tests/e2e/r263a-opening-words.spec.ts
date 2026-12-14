/**
 * Round 263 (UX-3 round 110, item C; the owner's wording of 13 December): the home page's opening words are three
 * paragraphs. Served with scripts off, with no trace of the old one; their two counts are the page description's; "open
 * source" goes where "the source" goes; no sideways scroll at 320 px; the whole search box above the tab bar on a phone.
 *
 * On 1bd09829: one paragraph ("Worked out from wild records for 52,551 of 69,372 species, …"), no "open source" in it:
 * r263a 1 and 2 FAILED; 3 and 4 passed (the box sat higher).
 */
import { test, expect, type Page } from '@playwright/test';
import { NO_STATE } from './helpers/folds';

test.use({ locale: 'en-GB' });
async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

const FIRST = 'Worked out from wild records. Not advice on how to grow it.';
const THIRD = 'Keep your collection on your device. Free and open source, with no account, no tracking and no advertising.';

test('r263a 1: with scripts off the home page serves the three paragraphs, no trace of the old one, its counts the description\'s', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, javaScriptEnabled: false, storageState: NO_STATE, locale: 'en-GB' });
  try {
    const p = await ctx.newPage();
    await p.goto('/');
    const what = p.locator('.frontpitch .frontwhat');
    await expect(what).toHaveCount(3);
    const desc = (await p.locator('meta[name="description"]').getAttribute('content')) ?? '';
    const [, total, climate] = /([\d,]+) species, sourced habitat climate for ([\d,]+)/.exec(desc)!;
    await expect(what.nth(0)).toHaveText(FIRST);
    await expect(what.nth(1)).toHaveText(`${total} species, a habitat climate for ${climate} of them, and every figure names its source and the day it was read. Set a plant's habitat beside your own conditions, outdoors, in a greenhouse, on a windowsill or under lights.`);
    await expect(what.nth(2)).toHaveText(THIRD);
    const body = await p.locator('main').innerText();
    for (const old of ['Worked out from wild records for', 'says where it came from and the day it was read', 'For people who grow plants', 'Keep your own plants beside it']) expect(body).not.toContain(old);
  } finally { await ctx.close(); }
});

test('r263a 2: "open source" is the one link in the three, and goes where "the source" goes', async ({ page }) => {
  await page.goto('/'); await ready(page);
  const links = page.locator('.frontpitch .frontwhat a');
  await expect(links).toHaveCount(1);
  await expect(links).toHaveText('open source');
  const there = await page.getByRole('link', { name: 'the source', exact: true }).first().getAttribute('href');
  expect(there).toBe('/about#source');
  await expect(links).toHaveAttribute('href', there!);
});

test('r263a 3: no sideways scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/'); await ready(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

for (const [w, h] of [[375, 667], [390, 844]] as const) {
  test(`r263a 4: at ${w} x ${h} the whole search box is above the tab bar on first paint @phone-only`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/'); await ready(page);
    const box = (await page.locator('main .frontsearch input').boundingBox())!;
    const bar = (await page.locator('#tabbar').boundingBox())!;
    expect(box.y + box.height, `the box's foot ${Math.round(box.y + box.height)}, the bar's top ${Math.round(bar.y)}`).toBeLessThanOrEqual(bar.y);
  });
}
