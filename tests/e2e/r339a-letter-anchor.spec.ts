/**
 * Round 339 (the coordinator, 19 December 2026; r208b 8 at 1,280 px in Chromium failed about one run in five on main,
 * the letter W at 99.3 px with scripts off against 120.7 with them; GATE-FAILURES' LATE DRAW row of round 271, seen again
 * in rounds 333 and 324-326). With no script, the browser's own jump to #l-W is re-aimed only until the load event. The
 * lead's link line ("The whole page for Copiapoa cinerea (a different species each day, …)") is two lines in the stand-in
 * face and one in Source Sans at 1,280 px (a 740 px box), so when the fonts came after the load event (the photographs
 * from outside hosts failing at once, as the runner's proxy makes them) the line lost 21.7 px and the heading moved up:
 * the rows had scroll anchoring off from the first paint (round forty-eight, for the script's own upward fill). It is off
 * now only once the page has started.
 *
 * 1. Scripts off at 1,280 px, the photographs refused: once the page has loaded (the browser no longer re-aims its jump)
 *    and the heading is still, the lead's line is made 22 px taller, the change the font swap made, and W's heading stays
 *    within 1 px. Failed on main every time. Its first form held the fonts by a route and ended the re-aiming with a
 *    wheel notch; on GitHub's runner the notch's scroll did not settle as on the PC, and the test read the notch as the
 *    fonts' move twice (c42e9334 on both tries, 990a979d on its first: 120.9 px, then 80.7).
 * 2. With the script, the rows still have anchoring off once started (the upward fill keeps its own scroll).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
import { NO_STATE } from './helpers/folds';

const HOSTS = /^https?:\/\/(img\.cultifolio\.com|inaturalist-open-data\.s3\.amazonaws\.com|static\.inaturalist\.org|upload\.wikimedia\.org|api\.gbif\.org)\//;

test('r339a 1: a letter followed with no script stays at its heading when a line above it changes after the load (1280 px)', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, storageState: NO_STATE, serviceWorkers: 'block', locale: 'en-GB', viewport: { width: 1280, height: 844 }, baseURL });
  try {
    const p = await ctx.newPage();
    await p.route(HOSTS, (r) => r.abort());
    await p.goto('/?by=genus&from=W#l-W');
    await p.waitForLoadState('load');
    test.skip(!(await p.evaluate(() => CSS.supports('overflow-anchor', 'none'))), 'no scroll anchoring in this engine');
    // No wait on document.fonts.ready: in Firefox with scripts off it never settles (the test timed out on it, 10 of 10).
    // The heading still for two reads in a row stands in for it.
    const top = () => p.locator('#l-W').evaluate((e) => e.getBoundingClientRect().top);
    let before = await top();
    await expect.poll(async () => { const was = before; before = await top(); return Math.abs(before - was) < 0.5; }, { intervals: [300, 300, 500] }).toBe(true);
    expect(before, 'the jump left W on the screen').toBeGreaterThan(0);
    // What the fonts' late landing did, made directly: the lead's line, above the rows, changes height by a line.
    await p.locator('p.leadmore').evaluate((e) => { (e as HTMLElement).style.paddingTop = '22px'; });
    let now = await top();
    await expect.poll(async () => { const was = now; now = await top(); return Math.abs(now - was) < 0.5; }, { intervals: [300, 300, 500] }).toBe(true);
    expect(Math.abs(now - before), `before the change ${before}, after it ${now}`).toBeLessThanOrEqual(1);
  } finally {
    await ctx.close();
  }
});

test('r339a 2: once started, the rows keep anchoring off for the script\'s own fill @phone', async ({ page }) => {
  await page.goto('/?by=genus'); await ready(page);
  test.skip(!(await page.evaluate(() => CSS.supports('overflow-anchor', 'none'))), 'no scroll anchoring in this engine');
  expect(await page.locator('.rows').evaluate((e) => getComputedStyle(e).overflowAnchor)).toBe('none');
});
