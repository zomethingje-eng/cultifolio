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
 * 1. Scripts off at 1,280 px, the photographs refused and the fonts held by a route: after the jump to W and one wheel
 *    notch (which ends the browser's re-aiming, as the load event did), the heading stays within 1 px when the fonts
 *    land. Failed on main every time (the heading 21.7 px higher).
 * 2. With the script, the rows still have anchoring off once started (the upward fill keeps its own scroll).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
import { NO_STATE } from './helpers/folds';
import { chromiumOnly } from './helpers/engines';

const HOSTS = /^https?:\/\/(img\.cultifolio\.com|inaturalist-open-data\.s3\.amazonaws\.com|static\.inaturalist\.org|upload\.wikimedia\.org|api\.gbif\.org)\//;

test('r339a 1: a letter followed with no script stays put when the fonts land late (1280 px)', chromiumOnly("r208b 8's own engine: Safari's engine has no scroll anchoring, and in Firefox a font held by a route and then let through never settles document.fonts."), async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, storageState: NO_STATE, serviceWorkers: 'block', locale: 'en-GB', viewport: { width: 1280, height: 844 }, baseURL });
  try {
    const p = await ctx.newPage();
    await p.route(HOSTS, (r) => r.abort());
    let release!: () => void;
    const held = new Promise<void>((res) => (release = res));
    await p.route(/\.woff2(\?|$)/, async (r) => { await held; await r.continue(); });
    // Not the load event: a font asked for early enough holds it in Chromium, and with the font held the page never loads.
    await p.goto('/?by=genus&from=W#l-W', { waitUntil: 'domcontentloaded' });
    const top = () => p.locator('#l-W').evaluate((e) => e.getBoundingClientRect().top);
    await expect.poll(top).toBeGreaterThan(0);
    // The browser re-aims a jump to its fragment until the load event or the reader's own scroll; one wheel notch ends it,
    // as the load event did in the gate's runs (the fonts landing after it).
    // The wheel's scroll is waited for: on GitHub's runner it landed after a read that had already settled, so the test
    // took the notch itself for the fonts' move (round 339's gate, c42e9334: 120.9 px, then 80.7, 40.3 px apart).
    const y0 = await p.evaluate(() => scrollY);
    await p.mouse.move(640, 600);
    await p.mouse.wheel(0, 40);
    await expect.poll(() => p.evaluate(() => scrollY), { message: 'the wheel scrolled the page' }).toBeGreaterThan(y0 + 20);
    let before = await top();
    await expect.poll(async () => { const was = before; before = await top(); return Math.abs(before - was) < 0.5; }, { intervals: [200, 200, 300] }).toBe(true);
    expect(await p.evaluate(() => document.fonts.status), 'the fonts still held').toBe('loading');
    release();
    await p.evaluate(() => document.fonts.ready);
    let now = await top();
    await expect.poll(async () => { const was = now; now = await top(); return Math.abs(now - was) < 0.5; }, { intervals: [200, 200, 300] }).toBe(true);
    expect(Math.abs(now - before), `before the fonts ${before}, with them ${now}`).toBeLessThanOrEqual(1);
  } finally {
    await ctx.close();
  }
});

test('r339a 2: once started, the rows keep anchoring off for the script\'s own fill @phone', async ({ page }) => {
  await page.goto('/?by=genus'); await ready(page);
  test.skip(!(await page.evaluate(() => CSS.supports('overflow-anchor', 'none'))), 'no scroll anchoring in this engine (Safari\'s)');
  expect(await page.locator('.rows').evaluate((e) => getComputedStyle(e).overflowAnchor)).toBe('none');
});
