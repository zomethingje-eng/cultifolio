/**
 * Round 458: the frost bar waits until the collection is read. It was drawn while whether a plant may be outside was not known yet, and
 * taken away once the collection was read with no plant outside: the page jumped 45 px under the finger, and a press on "New space" was
 * lost (GitHub's check of 35211846, smoke-3's round fifty-three; found in its recording). The app's late files are held back here, so the
 * wait is long enough to see. On 2e3cd8d3: 1 FAILED, the bar was drawn and taken away.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' }); // the forecast below is what answers
const frosty = { lat: 40.38, lon: -80.05, forecast: { source: 'met.no', fetched: '2026-11-01T00:00:00Z', days: [{ date: '2026-11-02', tmin: -2, tmax: 9, precipMm: 0, steps: 24 }, { date: '2026-11-03', tmin: 4, tmax: 12, precipMm: 0, steps: 24 }], hoursCovered: 48, offsetH: -5, firstFrost: '2026-11-02' }, alerts: [], alertsStatus: 'none', risk: { level: 'frost', text: 'Frost forecast: −2.0 °C around 05:00 Monday solar time (2026-11-02, MET Norway).' }, attribution: ['Forecast data from MET Norway (CC BY 4.0)'] };

async function open(page: Page) {
  await page.clock.setFixedTime(new Date('2026-11-01T12:00:00Z'));
  await page.route(/\/api\/forecast/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(frosty) }));
  // What is asked for once the collection is open, half a second later: the part that says whether a plant may be outside is one of them.
  await page.route(/\/_app\/immutable\/.*\.js/, async (r) => {
    if (await page.evaluate(() => document.documentElement?.dataset.collection === 'open').catch(() => false)) await new Promise((f) => setTimeout(f, 500));
    await r.continue().catch(() => undefined);
  });
  await page.addInitScript(() => {
    localStorage.setItem('cultifolio.frost.site', JSON.stringify({ lat: 40.38, lon: -80.05, name: 'Mt Lebanon' }));
    const w = window as unknown as { __bars: number }; w.__bars = 0;
    new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n instanceof Element && (n.matches('.frostrow') || n.querySelector('.frostrow'))) w.__bars++; }).observe(document, { childList: true, subtree: true });
  });
}

test('r458e 1: with no plant outside, no frost bar is drawn and taken away @phone', async ({ page }) => {
  await open(page);
  const asked = page.waitForResponse(/\/api\/forecast/);
  await page.goto('/places'); await ready(page); await asked;
  await expect(page.locator('html')).toHaveAttribute('data-collection', 'open');
  await page.waitForFunction(() => performance.now() > 3000);
  expect(await page.evaluate(() => (window as unknown as { __bars: number }).__bars)).toBe(0);
});

test('r458e 2: a collection that is never read still has its bar, after the wait', async ({ page }) => {
  await open(page);
  // The part that reads the plants never comes: a frost is said all the same.
  await page.route(/\/_app\/immutable\/.*\.js/, async (r) => {
    if (await page.evaluate(() => document.documentElement?.dataset.collection === 'open').catch(() => false)) return r.abort();
    await r.continue().catch(() => undefined);
  });
  await page.goto('/places'); await ready(page);
  await expect(page.locator('#frostbar')).toContainText('Frost forecast', { timeout: 15_000 });
});
