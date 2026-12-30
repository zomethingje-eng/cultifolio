/**
 * Rounds 447 to 449 (the owner: the front page's words said little of the data a page holds).
 * 1. The one paragraph under the headline names what a page holds, "when known" but for the native range (round 448, the
 *    reviewer: no page has every part), and no other line says it again. Its room is the same in the web face, a narrower
 *    and a wider one and the fallback, so nothing under it moves. Rounds 447 and 448 had a line of its own for it.
 * 2. On a phone the search box is on the first screen, and the whole paragraph is drawn.
 * On 7df17856: 1 and 2 FAILED (two paragraphs, the second not drawn on a phone).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

const WORDS = /^Look up a species for its native range and, when known, its habitat climate, coldest nights in \d+ years, flowering, conservation status, uses and papers\. Every figure cites its source\.$/;

test('r447a 1: the front page\'s one paragraph says what a page holds, its room the same in every face', async ({ browser, baseURL }) => {
  const WIDTHS = [320, 334, 341, 348, 359, 360, 375, 390, 412, 434, 444, 453, 480, 600, 640, 641, 800, 899, 900, 980, 996, 1004, 1008, 1020, 1039, 1040, 1100, 1366];
  const room: Record<string, number[]> = {};
  for (const face of ['web', 'narrow', 'wide', 'fallback']) {
    const ctx = await browser.newContext({ baseURL, viewport: { width: 1366, height: 800 }, locale: 'en-GB', serviceWorkers: 'block' });
    if (face === 'fallback') await ctx.route(/\.woff2(\?|$)/, (r) => r.abort());
    const page = await ctx.newPage();
    await page.goto('/'); await ready(page);
    if (face !== 'fallback') await page.evaluate(() => document.fonts.ready);
    if (face === 'narrow' || face === 'wide') await page.addStyleTag({ content: `.frontpitch .frontwhat { letter-spacing: ${face === 'narrow' ? '-0.01em' : '0.01em'}; }` });
    const p = page.locator('.frontpitch > p:not(.frontkick, .frontmine)');
    await expect(p).toHaveText([WORDS]);
    room[face] = [];
    for (const width of WIDTHS) { await page.setViewportSize({ width, height: 800 }); room[face].push(Math.round((await p.boundingBox())!.height)); }
    await ctx.close();
  }
  for (const face of ['narrow', 'wide', 'fallback']) for (const [i, w] of WIDTHS.entries()) expect(Math.abs(room[face][i] - room.web[i]), `${face} at ${w} px: ${JSON.stringify(room)}`).toBeLessThan(4);
});

test('r447a 2: on a phone the paragraph is whole and the search box is on the first screen', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, locale: 'en-GB', serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.goto('/'); await ready(page);
  await expect(page.locator('.frontpitch > p:not(.frontkick, .frontmine)')).toHaveText([WORDS]);
  await expect(page.locator('.frontwhat')).toBeVisible();
  const b = (await page.locator('.frontsearch').boundingBox())!;
  expect(b.y + b.height).toBeLessThan(844);
  await ctx.close();
});
