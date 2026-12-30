/**
 * Round 447 (the owner: the front page's words said little of the data a page holds).
 * 1. From 641 px a second line names what a page gathers, with the footer's count of sources; its room is the same in the
 *    web face and the fallback, so nothing under it moves.
 * 2. On a phone it is not drawn, and the search box is on the first screen.
 * On 7cd8b93a: 1 FAILED (no such line); 2 holds what was.
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test('r447a 1: the line on what a page holds, its count the page\'s own, its room the same in either face', async ({ browser, baseURL }) => {
  for (const width of [800, 1024, 1366]) {
    const h: number[] = [];
    for (const face of ['web', 'fallback']) {
      const ctx = await browser.newContext({ baseURL, viewport: { width, height: 800 }, locale: 'en-GB', serviceWorkers: 'block' });
      if (face === 'fallback') await ctx.route(/\.woff2(\?|$)/, (r) => r.abort());
      const page = await ctx.newPage();
      await page.goto('/'); await ready(page);
      if (face === 'web') await page.evaluate(() => document.fonts.ready);
      const p = page.locator('.frontholds');
      await expect(p).toBeVisible();
      const n = (await page.locator('#front-proof dd').last().innerText()).trim();
      await expect(p).toHaveText(new RegExp(`^Each page also gathers what ${n} sources hold: native range, .* and published papers\\.$`));
      h.push((await p.boundingBox())!.height);
      await ctx.close();
    }
    expect(Math.abs(h[0] - h[1]), `${width} px: ${h}`).toBeLessThan(4);
  }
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
