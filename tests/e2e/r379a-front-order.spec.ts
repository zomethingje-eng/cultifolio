/**
 * Round 379 (Design's reply 14, 1): the front page's first screen. Proves:
 *
 * 1. On a phone the plant stands under the search and its line, its photograph whole above the tab bar at 390 x 844, with
 *    room left for the examples' second row; then the figures, then the jump row; the order drawn is the order the keyboard
 *    and a screen reader meet.
 * 2. On a desktop the plant stays beside the search, its foot over the figures.
 * 3. Nothing moves after the first paint, at either width.
 *
 * On f5dfdb10: 1 FAILED (the photograph ran from 695 px under the tab bar at 787). 2 and 3 passed, and hold.
 */
import { chromiumOnly } from './helpers/engines';
import { test, expect, type Page } from '@playwright/test';
import { servePhotos } from './r62w-shapes';

test.use({ locale: 'en-GB', serviceWorkers: 'block' });
test.beforeEach(async ({ page }) => { await servePhotos(page); });
async function open(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await page.locator('html[data-ready]').waitFor({ state: 'attached' });
  await page.evaluate(() => document.fonts.ready);
}
const box = async (p: Page, sel: string) => (await p.locator(sel).first().boundingBox())!;

test('r379a 1: a phone opens on the search and then the plant, and the order drawn is the order read', async ({ page }) => {
  await open(page, 390, 844);
  const photo = await box(page, '#front-today a.ph');
  // The live page's examples take two rows on a phone (r363a 3); the test corpus has one, so a row's 46 px are left for the other.
  expect(photo.y + photo.height + 46).toBeLessThanOrEqual((await box(page, '#tabbar')).y);
  const flow = ['#front-h', '.frontwhat', '.frontsearch', '.tries', '.free', '#front-today', '#front-proof', 'nav.jump', '#front-say-h'];
  const r = await page.evaluate((ss) => {
    const els = ss.map((s) => document.querySelector(s)!);
    return { tops: els.map((e) => Math.round(e.getBoundingClientRect().top)), dom: els.every((e, i) => !i || !!(els[i - 1].compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING)) };
  }, flow);
  expect([...r.tops].sort((a, b) => a - b)).toEqual(r.tops);
  expect(r.dom).toBe(true);
});

test('r379a 2: a desktop keeps the plant beside the search, the figures under both', async ({ page }) => {
  await open(page, 1280, 900);
  const plant = await box(page, '#front-today'), search = await box(page, '.frontsearch'), proof = await box(page, '#front-proof');
  expect(plant.x).toBeGreaterThanOrEqual(search.x + search.width);
  expect(plant.y).toBeLessThan(search.y);
  expect(proof.y).toBeGreaterThanOrEqual(plant.y + plant.height);
});

for (const [w, h] of [[390, 844], [1280, 900]] as const)
  test(`r379a 3: nothing moves after the first paint (${w} px)`, chromiumOnly('only Chromium reports layout shifts'), async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { moved: number }).moved = 0;
      if (PerformanceObserver.supportedEntryTypes.includes('layout-shift')) new PerformanceObserver((l) => { for (const e of l.getEntries() as unknown as Array<{ value: number }>) (window as unknown as { moved: number }).moved += e.value; }).observe({ type: 'layout-shift', buffered: true });
    });
    await open(page, w, h);
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => (window as unknown as { moved: number }).moved)).toBeLessThan(0.01);
  });
