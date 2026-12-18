/**
 * r319b, round 319 (the guard GATE-FAILURES owed since 17 December: a fixture photograph asked of the real host, whose
 * failure came before or after the first paint as the run's timing had it). The stand-in answers every photograph host
 * with one fixed 4:3 photograph, the same in every run (scripts/dev/no-internet.mjs); every other host is still refused.
 * 1. A species page's lead photograph loads, as the fixed photograph (the stand-in's 4,317 bytes, 4:3), and is not drawn as failed.
 * 2. In a context a spec makes itself (browser.newContext), the same.
 * 3. Any other outside address is still refused at once (the page never waits on the internet).
 * 4. A spec's own route still answers first: a failure routed by the spec is drawn as failed.
 * 1 and 2 fail on 463f080c, where every photograph failed. Every engine.
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

const lead = '.hero.photo:not(.failed) .phbox img';

/** The photograph's shape as loaded: `naturalWidth` is scaled by the srcset candidate's density (736 for 800 at 1280 px), so
 *  the 4:3 of the fixed photograph is read, and the answer's own bytes say it was the stand-in's. */
const shape = (page: import('@playwright/test').Page) => page.locator(lead).evaluate((i: HTMLImageElement) => (i.complete && i.naturalHeight ? Math.round((i.naturalWidth / i.naturalHeight) * 100) / 100 : 0));
const fromStandIn = (page: import('@playwright/test').Page) => page.waitForResponse((r) => /img\.cultifolio\.com|inaturalist-open-data/.test(r.url()) && r.request().resourceType() === 'image', { timeout: 15_000 }).then(async (r) => [r.status(), (await r.body()).length]);

test('r319b 1: the lead photograph is the stand-in\'s fixed photograph, loaded @phone', async ({ page }) => {
  const answer = fromStandIn(page);
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  expect(await answer).toEqual([200, 4317]);
  await expect.poll(() => shape(page), { timeout: 15_000 }).toBe(1.33);
  await expect(page.locator('.hero.photo.failed')).toHaveCount(0);
});

test('r319b 2: a context a spec makes itself is answered the same', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL });
  const page = await ctx.newPage();
  const answer = fromStandIn(page);
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  expect(await answer).toEqual([200, 4317]);
  await expect.poll(() => shape(page), { timeout: 15_000 }).toBe(1.33);
  await ctx.close();
});

test('r319b 3: any other outside address is refused at once', async ({ page }) => {
  await page.goto('/'); await ready(page);
  const t0 = Date.now();
  const r = await page.evaluate(() => fetch('https://api.gbif.org/v1/occurrence/search?limit=0', { mode: 'no-cors' }).then(() => 'answered', () => 'refused'));
  expect(r).toBe('refused');
  expect(Date.now() - t0).toBeLessThan(5_000);
});

test('r319b 4: a spec\'s own route answers first, and a routed failure is drawn as failed', async ({ page }) => {
  await page.route(/img\.cultifolio\.com|inaturalist-open-data/, (r) => r.fulfill({ status: 404, body: '' }));
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await expect(page.locator('.hero.photo.failed')).toHaveCount(1, { timeout: 15_000 });
});
