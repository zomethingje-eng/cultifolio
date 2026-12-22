/**
 * Round 345 (round 328's C): at desktop width the front page's first paint does not wait on its photographs. In WebKit at
 * 1280 x 900, with every photograph held 10 s, the first contentful paint comes within 2 s (before the round: 10.07 s, at
 * the load event; round 328's probe, r328p).
 *
 * Why it waited: WebKit paints a loading page once it counts more than 200 characters of text or 32 x 32 px of picture. It
 * counts no text set in a web font still loading, and no SVG whose width is a percentage; the desktop's first screen held
 * only those (the hero's year strip is width 100%), so nothing counted until the load event, which waits on the
 * photographs. A phone painted at once: its tab bar's 18 px icons count. The mend (since round 360 in src/lib/ui/front/YearChart.svelte) gives the
 * strip a fixed width capped at its box. If the hero ever loses its strip, or the strip's width rule is changed, this is
 * the test that will say so.
 *
 * THE RULE THIS TEST RESTS ON: nothing is sent to the page between the navigation and the reading. Any earlier Playwright
 * command to the page (an evaluate, a screenshot, a wait on the page, a routed document) lets WebKit paint, and this test
 * would then pass on a page that still waits. The waits are Node's own clock, and the one reading comes at 3 s.
 *
 * WebKit only (the engine with the rule); the other engines list it as skipped.
 */
import { test, expect } from '@playwright/test';

const HOST = /^https:\/\/img\.cultifolio\.com\//;
const HOLD_MS = 10_000;
const READ_AT_MS = 3_000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

test('r345p: the front page at 1280 px paints within 2 s with its photographs held 10 s (WebKit)', async ({ page }, info) => {
  test.skip(info.project.name !== 'webkit', 'the WebKit desktop project only: the rule is WebKit\'s, at desktop width');
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  let held = 0;
  await page.route(HOST, async (route) => {
    held++;
    await sleep(HOLD_MS);
    await route.fulfill({ status: 404, body: '' }).catch(() => undefined);
  });
  await page.goto('/', { waitUntil: 'commit' }); // before the start, on purpose: a wait for the page's start would let WebKit paint (the rule above)
  await sleep(READ_AT_MS); // Node's clock: nothing is sent to the page until the reading (the rule above)
  const r = await page.evaluate(() => {
    const fcp = performance.getEntriesByType('paint').find((e) => e.name === 'first-contentful-paint');
    return { fcp: fcp ? Math.round(fcp.startTime) : null, strip: !!document.querySelector('#front-today .yc svg') };
  });
  expect(held, 'photographs were asked for and held, so the page had something to wait on').toBeGreaterThan(0);
  expect(r.strip, 'today\'s plant\'s year is drawn (the mend rests on it)').toBe(true);
  expect(r.fcp, 'a first contentful paint while the photographs were held').not.toBeNull();
  expect(r.fcp!, `first contentful paint at ${r.fcp} ms`).toBeLessThan(2000);
});
