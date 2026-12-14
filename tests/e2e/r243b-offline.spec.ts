/**
 * Round 243's gate d (docs/GATE-FAILURES.md, NETWORK): six Firefox tests timed out on both tries, each with a page whose
 * load waited on the internet: the fixture's photographs are made-up addresses on the real hosts, and r77c's page with
 * scripts off asked img.cultifolio.com for nine, one of which Firefox never had answered (curl had it in 0.1 s), so the
 * page's load never fired. Alone, four of the six failed in one run and none in the next. Gate e saw it in Chromium's
 * phone (r86f U3 1b: /?view=mine drawn, its load never fired). No test now asks anything of the internet
 * (playwright.config.ts, OFFLINE and OFFLINE_FIREFOX): every address but the test server's is refused at once.
 *
 * This proves it in every engine: a species page whose photographs are on the real hosts loads with scripts off within
 * 15 s, and a fetch of an outside address fails within 2 s. With Firefox's guard taken off (8 December 2026), the first
 * FAILED on its only try: the page's load waited on the internet.
 */
import { test, expect } from '@playwright/test';
import { NO_STATE } from './helpers/folds';

test.use({ serviceWorkers: 'block' });

test('r243b: with scripts off, a species page whose photographs are on the real hosts loads', async ({ browser }) => {
  const raw = await browser.newPage({ javaScriptEnabled: false, storageState: NO_STATE });
  const t = Date.now();
  await raw.goto('/species/copiapoa-cinerea', { timeout: 15_000 });
  expect(Date.now() - t).toBeLessThan(15_000);
  await expect(raw.locator('h1')).toContainText('Copiapoa cinerea');
  await raw.close();
});

test('r243b: an outside address is refused at once; the test server answers', async ({ page }) => {
  await page.goto('/about'); // before the start, on purpose: the fetch below asks nothing of the page, only of the browser's network
  const outside = await page.evaluate(async () => {
    const t = performance.now();
    try { await fetch('https://img.cultifolio.com/inat/900/medium.jpg', { mode: 'no-cors', cache: 'no-store' }); return { ok: true, ms: performance.now() - t }; }
    catch { return { ok: false, ms: performance.now() - t }; }
  });
  expect(outside.ok, 'an outside address is not reached').toBe(false);
  expect(outside.ms).toBeLessThan(2000);
  expect((await page.request.get('/about')).status()).toBe(200);
});
