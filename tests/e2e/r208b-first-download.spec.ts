/**
 * Round 208 (docs/REVIEW-ROUND-208.md; the review hand-off's 78, step two, and 78.6 on the coordinator's terms). Proves,
 * as served:
 *
 * 1. A species page's and the front page's first download hold none of the collection's code: their responses announce
 *    no chunk of the store, the vault, the seal or the sync engine, and the page asks for them after its own HTML.
 * 2. Rule 2 while the collection's code is on its way: a grower's My plants, with that code held back, never says there
 *    are no plants; let through, the plant is there.
 * 3. A phone's print with nothing scrolled to: the map not drawn and the photographs not loaded are left out, and a line
 *    with the page's address says so; no map prints as sea. After the print the screen is as it was.
 * 4. A desktop keeps round 86's U1: in a short window, with no scroll, the close-up is drawn once the lead has come.
 * 5. A reader who asks to save data gets no idle download on a desktop either.
 *
 * 2 holds the chunks in a new context carrying the collection: in the same context WebKit and Firefox served them from
 * their memory cache on the second visit, unseen by the route (merge6's gate, 6 December 2026).
 *
 * On 8f13643: 1 FAILED (the store's chunks were in every page's preload list); 3 FAILED (no line, and on a phone the
 * close-up was drawn at idle, so the test's premise failed with it: the idle step fetched everything); 5 FAILED (the
 * close-up drawn at idle with Save-Data on). 2 and 4 held before and guard the change.
 */
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { inject } from './helpers/inject';
import { goneQuiet } from './helpers/settled';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });
const ready = (p: Page) => p.locator('html[data-ready]').waitFor({ state: 'attached' });
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
/** Every photograph answered at once with one pixel, so what loads is the page's own asking, never the network's. */
const photos = (p: Page) => p.route(/img\.cultifolio\.com|inaturalist|wikimedia|staticflickr|api\.gbif\.org/, (r) => (r.request().resourceType() === 'image' ? r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }) : r.continue()));

/**
 * The built files of the store, the vault, the seal and the sync engine, read from the build the server serves: the
 * chunks $lib/db/open imports on demand (the one that so imports the engine's entry), as scripts/check-bundle.mjs finds
 * them; the bundler gives only the engine an entry of its own.
 */
function storeFiles(): string[] {
  const m = JSON.parse(readFileSync('.svelte-kit/output/client/.vite/manifest.json', 'utf8')) as Record<string, { file: string; src?: string; dynamicImports?: string[] }>;
  const ENGINE = 'src/lib/sync/engine.svelte.ts';
  const loaders = Object.values(m).filter((e) => (e.dynamicImports ?? []).includes(ENGINE));
  expect(loaders.length, 'one chunk loads the collection code on demand').toBe(1);
  const files = loaders[0].dynamicImports!.map((k) => m[k].file);
  expect(files.length, 'the store, the engine, the vault and the seal').toBe(4);
  return files;
}

test("r208b 1: a reader's first download holds none of the collection's code", async ({ request, page }) => {
  const store = storeFiles();
  for (const path of ['/species/copiapoa-cinerea', '/']) {
    const res = await request.get(path);
    const announced = `${res.headers()['link'] ?? ''}\n${await res.text()}`;
    for (const f of store) expect(announced, `${path} announces ${f}`).not.toContain(f.split('/').pop()!);
  }
  // The page asks for them itself, after its own HTML.
  const asked: string[] = [];
  page.on('request', (r) => asked.push(new URL(r.url()).pathname));
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  for (const f of store) expect(asked, f).toContain(`/${f}`);
});

test('r208b 2: My plants, its collection code held back, never says there are no plants', async ({ page, browser }) => {
  await page.goto('/plants'); await ready(page);
  await inject(page, [['accession', 'r208-a', 'acc', '2026-0208'], ['accession', 'r208-a', 'taxonName', 'Copiapoa cinerea'], ['accession', 'r208-a', 'status', 'growing']], Date.now() - 3_600_000);
  // The held visit is a new context holding this one's collection: the store's chunks are then asked of the network on
  // it, in every engine. On a second visit in the same context WebKit and Firefox took them from their memory cache, which
  // no route sees, and the hold held nothing (merge6's gate, round 208's fix; Playwright's route turns Chromium's off).
  const state = await page.context().storageState({ indexedDB: true });
  const ctx = await browser.newContext({ storageState: state, serviceWorkers: 'block', locale: 'en-GB', viewport: page.viewportSize() });
  try {
    await ctx.addInitScript(() => { try { sessionStorage.setItem('cultifolio.backupNudgeHidden', '1'); } catch { /* fine */ } });
    const held = await ctx.newPage();
    const store = new RegExp(storeFiles().map((f) => f.split('/').pop()!.replace(/\./g, '\\.')).join('|'));
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    let asked = 0;
    await held.route(store, async (r) => { asked++; await gate; await r.continue(); });
    await held.goto(new URL('/plants', page.url()).href, { waitUntil: 'commit' });
    await expect.poll(() => asked).toBeGreaterThan(0);
    await held.waitForLoadState('domcontentloaded');
    await expect(held.locator('#first-ways')).toHaveCount(0);
    await expect(held.getByText('Nothing here yet')).toHaveCount(0);
    release();
    await ready(held);
    await expect(held.getByText('2026-0208').first()).toBeVisible();
    await expect(held.locator('#first-ways')).toHaveCount(0);
  } finally {
    await ctx.close();
  }
});

test("r208b 3: a phone's print with nothing scrolled to says what it did not load, and prints no map as sea @phone-only", async ({ page }) => {
  await photos(page);
  await page.goto('/species/welwitschia-mirabilis'); await ready(page);
  await goneQuiet(page, 1500); // the lead come and the browser idle: a phone fetches nothing more without a scroll
  const far = await page.locator('.mapbox svg.map-region').evaluate((s) => s.getBoundingClientRect().top - 2 * innerHeight);
  expect(far, 'the close-up begins more than a screen below the first').toBeGreaterThan(0);
  expect(await page.locator('.mapbox svg.map-region use[data-href]').count(), 'the close-up not drawn').toBeGreaterThan(0);
  const address = new URL(page.url());
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
  // No map that waits for its file is laid out in the print, and the line says so with the page's address.
  const printedUndrawn = await page.locator('.mapbox').evaluateAll((boxes) => boxes.filter((b) => b.querySelector('use[data-href]') && b.getClientRects().length > 0).length);
  expect(printedUndrawn, 'no undrawn map in the print').toBe(0);
  const lines = page.locator('article.species p.unprinted');
  const mapLine = lines.filter({ hasText: 'This map was not drawn on this device before printing' });
  await expect(mapLine.first()).toBeVisible();
  await expect(mapLine.first()).toContainText(`${address.origin}${address.pathname}`);
  // Nor an empty frame: every photograph laid out in the print has loaded.
  const empty = await page.locator('article.species img').evaluateAll((ims) => ims.filter((i) => i.getClientRects().length > 0 && !((i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth > 0)).length);
  expect(empty, 'no empty frame in the print').toBe(0);
  // After the print the screen is as it was: no line, no mark.
  await page.evaluate(() => dispatchEvent(new Event('afterprint')));
  await page.emulateMedia({ media: 'screen' });
  await expect(lines).toHaveCount(0);
  await expect(page.locator('article.species [data-unprinted]')).toHaveCount(0);
});

test('r208b 4: a desktop keeps the idle step: in a short window the close-up is drawn with no scroll', async ({ page }) => {
  await photos(page);
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto('/species/welwitschia-mirabilis'); await ready(page);
  expect(await page.locator('.mapbox svg.map-region').evaluate((s) => s.getBoundingClientRect().top - 2 * innerHeight), 'the close-up begins more than a screen below').toBeGreaterThan(0);
  await expect.poll(() => page.locator('.maprow use[data-href]').count(), { message: 'every map drawn with no scroll', timeout: 20_000 }).toBe(0);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test('r208b 5: with Save-Data, a desktop fetches nothing at idle either', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } }); });
  await photos(page);
  await page.setViewportSize({ width: 1280, height: 480 });
  const asked: string[] = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/maps/')) asked.push(u.pathname); });
  await page.goto('/species/welwitschia-mirabilis'); await ready(page);
  await goneQuiet(page, 1500); // a negative: the idle step would have asked by now (it waits 5 s at most, from the lead)
  await page.evaluate(() => new Promise((r) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(() => r(true), { timeout: 6000 }) : setTimeout(() => r(true), 300)))); // the browser idle once more
  await goneQuiet(page, 500);
  expect(asked.filter((f) => f === '/maps/land50.svg' || f.startsWith('/maps/r/'))).toEqual([]);
  expect(await page.locator('.mapbox svg.map-region use[data-href]').count()).toBeGreaterThan(0);
});
