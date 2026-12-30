/**
 * Round 447 (the owner: the front page's words said little of the data a page holds).
 * 1. From 641 px a second line names what a page gathers, with the footer's count of sources; its room is the same in the
 *    web face, a narrower and a wider one and the fallback, so nothing under it moves.
 * 2. On a phone it is not drawn, and the search box is on the first screen.
 * On 7cd8b93a: 1 FAILED (no such line); 2 holds what was.
 * On 5a469890: 1 FAILED (at 1,024 px two lines in the web face, three in a wider one; GitHub's stand-in face was such a one).
 * Round 448: the words no longer say that every page has every part. On 97bd0203: 1 FAILED.
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test('r447a 1: the line on what a page holds, its count the page\'s own, its room the same in every face', async ({ browser, baseURL }) => {
  const WIDTHS = [641, 800, 899, 900, 1000, 1016, 1024, 1040, 1050, 1060, 1100, 1366];
  const room: Record<string, number[]> = {};
  for (const face of ['web', 'narrow', 'wide', 'fallback']) {
    const ctx = await browser.newContext({ baseURL, viewport: { width: 1366, height: 800 }, locale: 'en-GB', serviceWorkers: 'block' });
    if (face === 'fallback') await ctx.route(/\.woff2(\?|$)/, (r) => r.abort());
    const page = await ctx.newPage();
    await page.goto('/'); await ready(page);
    if (face !== 'fallback') await page.evaluate(() => document.fonts.ready);
    if (face === 'narrow' || face === 'wide') await page.addStyleTag({ content: `.frontholds { letter-spacing: ${face === 'narrow' ? '-0.01em' : '0.01em'}; }` });
    const p = page.locator('.frontholds');
    await expect(p).toBeVisible();
    const n = (await page.locator('#front-proof dd').last().innerText()).trim();
    await expect(p).toHaveText(new RegExp(`^Where our ${n} sources hold them, pages also give native range, .* and published papers\\.$`));
    room[face] = [];
    for (const width of WIDTHS) { await page.setViewportSize({ width, height: 800 }); room[face].push(Math.round((await p.boundingBox())!.height)); }
    await ctx.close();
  }
  for (const face of ['narrow', 'wide', 'fallback']) for (const [i, w] of WIDTHS.entries()) expect(Math.abs(room[face][i] - room.web[i]), `${face} at ${w} px: ${JSON.stringify(room)}`).toBeLessThan(4);
});

test('r447a 2: on a phone the line is not drawn and the search box is on the first screen', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, locale: 'en-GB', serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.goto('/'); await ready(page);
  await expect(page.locator('.frontholds')).toBeHidden();
  const b = (await page.locator('.frontsearch').boundingBox())!;
  expect(b.y + b.height).toBeLessThan(844);
  await ctx.close();
});
