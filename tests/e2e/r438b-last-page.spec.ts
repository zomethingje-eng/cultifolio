/**
 * Round 438: the framework's last page, drawn over the whole document when the scripts every page starts from did not arrive, in
 * the site's own words (src/error.html). While the missing parts are asked for again it said "500 Internal Error", for 2.5 to 10 s.
 *
 * 1. While it asks again: "Opening this page" from the first moment, never the status or the framework's words.
 * 2. When it stops: that the page did not open, that the plants are untouched, and two ways on. Both hold at 390 and 1280 px.
 * 3. The same file as the server sends it, with no script: the second words, for they are true there too.
 *
 * On 5be58d02: 1 and 2 FAILED in all three engines ("500 Internal Error"), 3 FAILED (no such file).
 */
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ready } from './helpers/smoke';
import { NO_STATE } from './helpers/folds';

test.use({ serviceWorkers: 'block' });
const NODES = /\/_app\/immutable\/nodes\/[^/]+\.js$/;
const shown = (t: string) => t.replace(/\s+/g, ' ').trim();
const WAITING = 'Cultifolio Opening this page Part of it did not arrive the first time, and is being asked for again. It can take some seconds.';
const STOPPED = 'Cultifolio This page did not open Something it needs did not arrive. This does not touch your plants, which are kept in this browser. Open it again The front page';

test('r438b 1 and 2: what the page says while it asks again, and when it stops @phone', async ({ page }) => {
  test.setTimeout(60_000);
  let shut = true;
  await page.route(NODES, (r) => (shut ? r.fulfill({ status: 404, headers: { 'cache-control': 'no-store' }, body: '' }) : r.continue()));
  // Everything the document showed from the moment the framework gave the page up, at each frame it changed.
  await page.addInitScript(() => {
    const w = window as unknown as { __said: string[] }; w.__said = [];
    const look = () => { if (document.body && !document.querySelector('main#main, #shell')) { const t = document.body.innerText.replace(/\s+/g, ' ').trim(); if (t && w.__said.at(-1) !== t) w.__said.push(t); } requestAnimationFrame(look); };
    look();
  });
  await page.goto('/species/copiapoa-cinerea'); // before the start, on purpose
  await expect(page.locator('#waiting')).toBeVisible({ timeout: 20_000 }); // the run's first page may wait on a cold server for its scripts
  await expect(page.locator('#stopped')).toBeHidden();
  expect(shown(await page.locator('body').innerText())).toBe(WAITING);
  await expect(page.locator('#stopped')).toBeVisible({ timeout: 40_000 });
  await expect(page.locator('#waiting')).toBeHidden();
  expect(shown(await page.locator('body').innerText())).toBe(STOPPED);
  await expect(page).toHaveTitle('Cultifolio');
  expect(await page.evaluate(() => (window as unknown as { __said: string[] }).__said)).toEqual([WAITING, STOPPED]);
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 700 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  shut = false;
  await page.getByRole('link', { name: 'Open it again' }).click();
  await ready(page);
  await expect(page.locator('h1').first()).toHaveText(/Copiapoa cinerea/);
});

test.describe('with no script', () => {
  test.use({ javaScriptEnabled: false, storageState: NO_STATE }); // the kept state is written by a script, which Firefox waits for with scripts off
  test('r438b 3: the file as the server sends it says the page did not open', async ({ page }) => {
    const html = readFileSync('src/error.html', 'utf8').replace('%sveltekit.status%', '500');
    expect(html).not.toMatch(/<script|%sveltekit|Internal Error/);
    await page.setContent(html);
    await expect(page.locator('#waiting')).toBeHidden();
    await expect(page.locator('#stopped h1')).toHaveText('This page did not open');
    await expect(page.locator('#stopped a').nth(0)).toHaveAttribute('href', '');
    await expect(page.locator('#stopped a').nth(1)).toHaveAttribute('href', '/');
  });
});
