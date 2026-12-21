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
 * 6. A grower's species view (/?view=mine) holds still as Today's panel comes, at once (a and b's fast half) or late:
 *    past 1.5 s the view is drawn with the panel's room held. On cf68a3e: 6b FAILED (no room held: no
 *    `.today-wait`). 6a held on cf68a3e and guards the fast arrival; the fast case's failure is r62a 61-5's, which on
 *    cf68a3e measured 0.10086 five times of five in Chromium (merge6's gate's figure: Today came after the tiles and
 *    pushed them down) and passes on this change.
 * 7. Every page drawn on the device (the seven layouts with ssr false) announces the store's four chunks, each by itself,
 *    as modulepreload links with its own, so they arrive in parallel with the page and not after the root layout's load
 *    has started (smoke-4 in Firefox, merge6's gate: no <main> within 5 s on a cold first /plants); a page drawn on the
 *    server (/, a species page, /settings) announces none. On cf68a3e: 7 FAILED (no page announced them). Before the
 *    vault and the seal were imported first in $lib/db/preload, 7 FAILED on the vault (find_deps).
 * 8. A letter's heading lands in the same place, within 4 px, with no JavaScript (the browser's own jump to `#l-X` on the
 *    server's window at the letter, as a tap before hydration gets) as with the page's jump, at 390 and 1280 px (merge6's
 *    gate e, smoke-3:1335).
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
import { goneQuiet, framesSettled } from './helpers/settled';
import { chromiumOnly } from './helpers/engines';
import { allOpen, NO_STATE } from './helpers/folds';

// Round 265: this file reads the long species page; on a phone every section starts open (helpers/folds.ts).
test.beforeEach(async ({ context }) => allOpen(context));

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
  const m = JSON.parse(readFileSync('.svelte-kit/output/client/.vite/manifest.json', 'utf8')) as Record<string, { file: string; src?: string; name?: string; dynamicImports?: string[] }>;
  const ENGINE = 'src/lib/sync/engine.svelte.ts';
  // By its entry while only dynamic imports reach it; a shared chunk named for it once $lib/db/preload imports it too.
  const isEngine = (d: string) => d === ENGINE || m[d]?.src === ENGINE || (!m[d]?.src && m[d]?.name === 'engine.svelte');
  const loaders = Object.values(m).filter((e) => (e.dynamicImports ?? []).some(isEngine));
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

test("r208b 7: every page drawn on the device announces the collection's code with its own, and a page drawn on the server none", async ({ request, page }) => {
  const store = storeFiles().map((f) => f.split('/').pop()!);
  // Each chunk by itself, the vault and the seal included (SvelteKit's find_deps left those two out until $lib/db/preload
  // imported them first), as a modulepreload in the response's Link header or its HTML.
  const preloads = (text: string) => new Set([...text.matchAll(/<([^>]+)>;\s*rel="?modulepreload|<link[^>]*rel="modulepreload"[^>]*href="([^"]+)"|<link[^>]*href="([^"]+)"[^>]*rel="modulepreload"/g)].map((x) => (x[1] ?? x[2] ?? x[3]).split('/').pop()!));
  const announced = async (path: string) => { const res = await request.get(path); return preloads(`${res.headers()['link'] ?? ''}\n${await res.text()}`); };
  for (const path of ['/plants', '/propagation', '/places', '/today', '/labels', '/backup', '/sync']) {
    const a = await announced(path);
    for (const f of store) expect(a.has(f), `${path} announces ${f}`).toBe(true);
  }
  // A page drawn on the server, a collection page among them, announces none.
  for (const path of ['/', '/species/copiapoa-cinerea', '/settings']) {
    const a = await announced(path);
    for (const f of store) expect(a.has(f), `${path} announces ${f}`).toBe(false);
  }
  // And the page, so announced, draws its frame and asks for each.
  const asked = new Set<string>();
  page.on('request', (r) => asked.add(new URL(r.url()).pathname));
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('main')).toBeVisible();
  for (const f of store) expect([...asked].some((u) => u.endsWith(`/${f}`)), f).toBe(true);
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
  // Round 270: Copiapoa cinerea, whose close-up is far down; on Welwitschia (no year, no cold) the two columns from 900 px
  // brought "Where it grows wild" to 883 px, inside two screens of 480 px.
  await photos(page);
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  expect(await page.locator('.mapbox svg.map-region').evaluate((s) => s.getBoundingClientRect().top - 2 * innerHeight), 'the close-up begins more than a screen below').toBeGreaterThan(0);
  await expect.poll(() => page.locator('.maprow use[data-href]').count(), { message: 'every map drawn with no scroll', timeout: 20_000 }).toBe(0);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

/**
 * r208b 6 (merge6's gate, r62a 61-5 at 0.10): a grower's view of their species does not move when Today's panel comes,
 * fast or slow. Fast: the view waits for it under the skeleton. Slow (its file held until the room is drawn): past the skeleton's ceiling the
 * view is drawn with Today's room held, and the panel takes that room. Both at 1280 px, the layout shift under 0.1.
 */
for (const slow of [false, true]) {
  test(`r208b 6${slow ? 'b' : 'a'}: a grower's species view holds still as Today comes ${slow ? 'late' : 'at once'}`, chromiumOnly("layout-shift entries are Chromium's alone; WebKit and Firefox report none, so there the sum is always 0"), async ({ page }, info) => {
    test.skip(info.project.name.startsWith('phone'), 'measured at 1280 px');
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/plants'); await ready(page);
    const rows: Parameters<typeof inject>[1] = [['location', 'gh', 'name', 'Greenhouse'], ['location', 'gh', 'type', 'greenhouse']];
    for (let i = 1; i <= 8; i++) rows.push(['accession', `t${i}`, 'acc', `2026-02${String(i).padStart(2, '0')}`], ['accession', `t${i}`, 'taxonName', i % 2 ? 'Copiapoa cinerea' : 'Welwitschia mirabilis'], ['accession', `t${i}`, 'status', 'growing'], ['accession', `t${i}`, 'locationId', 'gh']);
    await inject(page, rows, Date.now() - 3_600_000);
    await page.goto('/?view=mine'); await ready(page); await page.locator('a.tile, a.accrow').first().waitFor();
    if (slow) {
      // Today's chunk: its own entry while only the front page imports it on demand, a chunk named for it once /today's
      // pages import it too (as they do), so by entry or by name.
      const m = JSON.parse(readFileSync('.svelte-kit/output/client/.vite/manifest.json', 'utf8')) as Record<string, { file: string; name?: string; src?: string }>;
      const today = (m['src/lib/ui/Today.svelte'] ?? Object.values(m).find((e) => !e.src && e.name === 'Today' && e.file.endsWith('.js')))?.file;
      expect(today, "Today's own chunk").toBeTruthy();
      // A fresh context, so the chunk is asked of the network in every engine (r208b 2's reason).
      const state = await page.context().storageState({ indexedDB: true });
      const ctx = await page.context().browser()!.newContext({ storageState: state, serviceWorkers: 'block', locale: 'en-GB', viewport: { width: 1280, height: 900 } });
      try {
        await ctx.addInitScript(() => { try { localStorage.setItem('cultifolio.persistAfterFirst', '1'); sessionStorage.setItem('cultifolio.backupNudgeHidden', '1'); } catch { /* fine */ } });
        const p = await ctx.newPage();
        // Held until the test lets it go, not for a fixed time: a page that started late under load (the follow-up's run,
        // once in Chromium) found the panel's file already come at 4 s, and the room was never drawn.
        let release!: () => void;
        const gate = new Promise<void>((r) => (release = r));
        await p.route(new RegExp(today!.split('/').pop()!.replace(/\./g, '\\.')), async (r) => { await gate; await r.continue(); });
        await p.addInitScript(() => { const w = window as unknown as { __cls: number }; w.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries() as unknown as Array<{ value: number; hadRecentInput: boolean }>) if (!e.hadRecentInput) w.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
        await p.goto(new URL('/?view=mine', page.url()).href); await ready(p);
        await p.locator('.today-wait').waitFor({ state: 'attached', timeout: 15_000 }); // past the ceiling: the view drawn before the panel, its room held
        await expect(p.locator('a.tile, a.accrow').first()).toBeVisible();
        release();
        await expect(p.locator('.today-wait')).toHaveCount(0, { timeout: 15_000 });
        await framesSettled(p);
        expect(await p.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(0.1);
      } finally {
        await ctx.close();
      }
    } else {
      await page.addInitScript(() => { const w = window as unknown as { __cls: number }; w.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries() as unknown as Array<{ value: number; hadRecentInput: boolean }>) if (!e.hadRecentInput) w.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
      await page.reload(); await ready(page); await page.locator('a.tile, a.accrow').first().waitFor(); await framesSettled(page);
      expect(await page.locator('.today-wait').count()).toBe(0);
      expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(0.1);
    }
  });
}

test('r208b 5: with Save-Data, a desktop fetches nothing at idle either', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } }); });
  await photos(page);
  await page.setViewportSize({ width: 1280, height: 480 });
  const asked: string[] = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/maps/')) asked.push(u.pathname); });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await goneQuiet(page, 1500); // a negative: the idle step would have asked by now (it waits 5 s at most, from the lead)
  await page.evaluate(() => new Promise((r) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(() => r(true), { timeout: 6000 }) : setTimeout(() => r(true), 300)))); // the browser idle once more
  await goneQuiet(page, 500);
  expect(asked.filter((f) => f === '/maps/land50.svg' || f.startsWith('/maps/r/'))).toEqual([]);
  expect(await page.locator('.mapbox svg.map-region use[data-href]').count()).toBeGreaterThan(0);
});

/**
 * r208b 8 (merge6's gate e: smoke-3:1335 in Chromium, a letter tapped before the page had started): the browser's own jump
 * to a letter, with no JavaScript, puts the heading where the page's jump puts it, within 4 px, on a phone and a desktop,
 * so a tap before hydration lands in place and nothing moves once the page starts. Before, the browser's landing added
 * html's scroll-padding to the letter's margin and sat lower (with cf68a3e's margins: FAILED, 211 against 165 px at 390
 * and 271 against 116 at 1280, alike in Chromium, WebKit and Firefox).
 */
for (const width of [390, 1280]) {
  test(`r208b 8: a letter's heading lands in the same place with no JavaScript as with it (${width} px)`, async ({ page, browser }, info) => {
    test.skip(info.project.name.startsWith('phone'), 'the widths are set here');
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/?by=genus'); await ready(page);
    await page.locator('.letters a', { hasText: 'W' }).click();
    await expect.poll(async () => page.evaluate(() => Math.round(document.getElementById('l-W')?.getBoundingClientRect().top ?? -1))).toBeGreaterThan(0);
    await framesSettled(page);
    const withJs = await page.evaluate(() => document.getElementById('l-W')!.getBoundingClientRect().top);
    const ctx = await browser.newContext({ javaScriptEnabled: false, storageState: NO_STATE, serviceWorkers: 'block', locale: 'en-GB', viewport: { width, height: 844 } });
    try {
      const p = await ctx.newPage();
      await p.goto(new URL('/?by=genus&from=W#l-W', page.url()).href);
      await p.waitForLoadState('load');
      // Read after the browser's own jump has settled, by polling the place: with scripts off a page's own animation frames
      // are not a clock the test can wait on (it timed out so in every engine).
      const top = () => p.locator('#l-W').evaluate((e) => e.getBoundingClientRect().top);
      // First the jump itself: W on the screen. On the train's gate of 19 December (7f0067ce, chromium 1/4) the first try
      // read W at 1,472.9 px, the page still at its top, twice 200 ms apart, so the poll below took it as settled; the retry
      // passed, and 30 runs on the PC did. Most likely the browser makes its jump in a rendering update that a read does not
      // force, and a busy runner had made none yet (not proven).
      await expect.poll(async () => { const t = await top(); return t > 0 && t < 844; }, { timeout: 15_000 }).toBe(true);
      let withoutJs = await top();
      await expect.poll(async () => { const was = withoutJs; withoutJs = await top(); return Math.abs(withoutJs - was) < 0.5; }, { intervals: [200, 200, 300] }).toBe(true);
      expect(Math.abs(withoutJs - withJs), `no JavaScript ${withoutJs}, with it ${withJs}`).toBeLessThanOrEqual(4);
    } finally {
      await ctx.close();
    }
  });
}
