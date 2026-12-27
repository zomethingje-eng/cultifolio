/**
 * Round 361 (stage 3 of the first-visit rework): on the served page each of the six figures the page has carries a bar, its
 * sheet says the bar in words, and the line under the six says among how many species. On acc41f50 there was no bar.
 * Run on the server whose corpus is read through its lookup files (@files): the bars' table is one of them.
 */
import { test, expect, type Page } from '@playwright/test';
import { openSix, closeSix } from './helpers/six';

async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

for (const [width, height] of [[390, 844], [1280, 900]] as const) test(`r361b 1: at ${width} px a bar a figure, its words for a screen reader and in the sheet the same @files`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const cards = page.locator('dl.six .card');
  const barred = cards.filter({ has: page.locator('.pbar') });
  expect(await barred.count()).toBeGreaterThan(3);
  await expect(page.locator('#six-bars')).toContainText('species with a habitat climate from 12 or more wild spots');
  const said = (await page.locator('dl.six .m-rain .pbar + .vh').textContent())!.trim();
  expect(said).toMatch(/^(Wetter than \d{1,2} in 100 species with a habitat climate from 12 or more wild spots|Fewer than 1 in 100 species with a habitat climate from 12 or more wild spots are drier)\. [\d,]+ species counted\.$/);
  const rain = await openSix(page, 'rain');
  await expect(rain.locator('#among-rain')).toHaveText(said);
  await closeSix(page, 'rain');
  const inside = await barred.evaluateAll((els) => els.every((e) => { const b = e.querySelector('.pbar')!.getBoundingClientRect(), m = e.querySelector('.pbar > span')!.getBoundingClientRect(), c = e.getBoundingClientRect(); return b.width > 20 && m.left >= c.left && m.right <= c.right; }));
  expect(inside).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('r361b 2: the bars are in the page the server sends @files', async ({ request }) => {
  const html = await (await request.get('/species/copiapoa-cinerea')).text();
  expect(html).toMatch(/class="pbar[^"]*"/);
  expect(html).toContain('id="six-bars"');
});
