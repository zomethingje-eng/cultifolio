/**
 * Round 243's gate d (docs/GATE-FAILURES.md, NETWORK): six Firefox tests timed out on both tries, each with a page whose
 * load waited on the internet: the fixture's photographs are made-up addresses on the real hosts, and r77c's page with
 * scripts off asked img.cultifolio.com for nine, one of which Firefox never had answered (curl had it in 0.1 s), so the
 * page's load never fired. Alone, four of the six failed in one run and none in the next. Firefox's tests now ask nothing
 * of the internet (playwright.config.ts, OFFLINE_FIREFOX): every address but the test server's is refused at once.
 *
 * This proves it in Firefox: a species page whose photographs are on the real hosts loads with scripts off within 15 s.
 * With the guard taken off (8 December 2026), it FAILED on its only try: the page's load waited on the internet.
 */
import { test, expect } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

test('r243b: with scripts off, a species page whose photographs are on the real hosts loads', async ({ browser, browserName }) => {
  test.skip(browserName !== 'firefox', 'the guard is Firefox\'s (where the stall was seen)');
  const raw = await browser.newPage({ javaScriptEnabled: false });
  const t = Date.now();
  await raw.goto('/species/copiapoa-cinerea', { timeout: 15_000 });
  expect(Date.now() - t).toBeLessThan(15_000);
  await expect(raw.locator('h1')).toContainText('Copiapoa cinerea');
  await raw.close();
});
