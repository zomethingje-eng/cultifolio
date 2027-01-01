/**
 * Round 331: the header's trail is drawn by the server (src/lib/ui/crumb.svelte.ts), so the bar stands at its first paint
 * where it stands once the page has started. Before, every page that set its trail in an effect drew the bar without the
 * trail, the back link and the wordmark's collapsed form, and moved it at start (round 318's audit).
 * - r331a 1 to 3: at 1280, 900 and 390 px, on every page whose trail the route fixes and on the five whose last name is the
 *   device's (a plant, its report, a batch, a space, a photo round in a space), the bar's parts (the wordmark, the back link,
 *   the trail, the search, the places) have the same boxes at the first frame that has a bar (the server's page before it
 *   starts; for the grower's pages, which the device draws, the app's first frame) and at rest, within 1 px; the trail's
 *   text at rest is the page's own.
 * - r331a 4: no layout-shift entry of a plain reload names a node of the bar (Chromium's entries), but for the nudge of a
 *   web font landing after the first layout (round 350, below).
 * - r331a 4b (round 350): with the fonts held 300 ms, that nudge is seen and told apart, and no other entry names the bar.
 *
 * Round 350, r331a 4's flake (GATE-FAILURES: one sighting on 19 December, a second on 21 December; then 5 of 60 in a hunt
 * at two workers, each trace kept). Every failure named the bar's text, or what stands after it in its row: the main
 * nav, the add button, "More" and the "/" hint at 1280; the search button at 900 and 390. The pages set their faces with
 * font-display: swap and metric-matched fallback faces (src/lib/ui/theme.css, rounds 44 to 87): a face that lands after
 * the first layout, on a cold visit or on a loaded machine (the hunt's /about/corrections answered in 1,992 ms), sets the
 * same words a few pixels wider or narrower, and the items after them in the bar move. Held 300 ms, the fonts moved the
 * bar on the first page at 1280 three times in three; not held, never. That nudge is the fallback faces' known residue,
 * not the trail's fault this test guards, so an entry within a second of a face landing (document.fonts' loadingdone,
 * either side)
 * is kept apart and said, and any other entry still fails.
 *   Since round 387 a face that comes late is not drawn on that page, so as served the held fonts nudge nothing; 4b asks that
 *   first, and proves the watcher on the same pages with the sheet's `swap` put back.
 * - r331a 5: two readers at once, each bar's trail its own (the trail is per request, never the Worker's module state).
 * - r331a 6: at 1280 px, a grower's Sync drawn, the trail draws the page's own name whole beside the search field (160 px at
 *   least), on /compare, a species page and a plant's page; its earlier parts are still the trail a screen reader reads.
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { chromiumOnly } from './helpers/engines';
import { framesSettled } from './helpers/settled';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });

const acc = (id: string, f: Record<string, unknown>): Row[] => Object.entries(f).map(([k, v]) => ['accession', id, k, v] as Row);
const FIXTURE: Row[] = [
  ['location', 'ws', 'name', 'Kitchen sill'], ['location', 'ws', 'type', 'windowsill'],
  ...acc('p1', { acc: '2026-0001', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', locationId: 'ws', acquired: '2026-12-01' }),
  ['sowing', 's1', 'no', 'S2026-001'], ['sowing', 's1', 'taxonName', 'Copiapoa cinerea'], ['sowing', 's1', 'method', 'seed'], ['sowing', 's1', 'sown', '2026-11-01'], ['sowing', 's1', 'count', 12], ['sowing', 's1', 'status', 'active'],
];
const FIXED = ['/about/corrections', '/about/data', '/about/formats', '/about/how', '/about/posting', '/about/privacy', '/about/questions', '/changes', '/backup', '/labels', '/sync',
  '/plants/flowering', '/plants/gone', '/plants/import', '/plants/new', '/plants/report', '/plants/walk', '/propagation/new', '/propagation/offer', '/compare', '/desk',
  '/species/copiapoa-cinerea']; // round 388: its trail comes with the page's data; before, 1 to 3 FAILED on it (no trail at the first frame) and 4 at 1280 (the search field, 0.002)
/** The held pages, and what their trail says at rest. */
const HELD: Array<[string, RegExp]> = [
  ['/plants/p1', /2026-0001 · Copiapoa cinerea/], ['/plants/p1/report', /Write a guide/], ['/propagation/s1', /S2026-001 · Copiapoa cinerea/],
  ['/places/ws', /Kitchen sill/], ['/plants/round?space=ws', /Kitchen sill.*Photo round/],
];

async function grower(page: Page) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, FIXTURE, Date.now() - 86_400_000, 'r331aaaaaaaaa001');
  // a visit that opens the collection writes the device's hints (the Sync link's room, round 280), as a grower's visits do
  await page.goto('/plants'); await ready(page);
  await page.locator('a.accrow').first().waitFor({ timeout: 20_000 });
}

type Bar = Record<'wordmark' | 'back' | 'trail' | 'search' | 'places', number[] | null>;
/** The bar's parts' boxes, rounded: those that are drawn. (The same function is the init script's, below.) */
function readBar(): Bar {
  const at = (sel: string) => { const e = document.querySelector<HTMLElement>(sel); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); };
  return { wordmark: at('#topbar .wordmark'), back: at('#topbar a.iconbtn[aria-label="Back"]'), trail: at('#topbar nav.crumb'), search: at('#topbar .site-search'), places: at('#topbar nav.topseg') };
}
const bar = (page: Page) => page.evaluate(readBar);
/** The bar at the first frame that has one: the server's page before it starts, or, where the device draws the page (the
 *  grower's pages, no server render), the app's first frame. */
async function watchFirst(page: Page) {
  // The first frame that has the whole bar: #main, which follows the bar's </header>, already parsed. Firefox runs frames
  // while the page is still being parsed, and its first frame with #topbar had the search box and not yet the places
  // (parsed after it), a bar half read, not one that moved (r331a 1 to 3 in Firefox, 19 December). Such a frame is noted.
  await page.addInitScript(`(() => { const readBar = ${readBar.toString()}; const w = window; w.__r331first = null; w.__r331partial = 0;
    const look = () => { if (document.getElementById('topbar')) { if (document.getElementById('main')) { w.__r331first = readBar(); w.__r331face = [...document.fonts].some((f) => f.status === 'loading'); return; } w.__r331partial++; } requestAnimationFrame(look); };
    requestAnimationFrame(look); })()`);
}
const close = (a: Bar, b: Bar, by = 1) => (Object.keys(a) as Array<keyof Bar>).every((k) => (a[k] === null) === (b[k] === null) && (a[k] ?? []).every((v, i) => Math.abs(v - b[k]![i]) <= by));

async function firstAndRest(page: Page, path: string) {
  await page.goto(path); await ready(page);
  // The app marks itself ready when it starts, which on a page the device draws can come before the browser's first frame:
  // WebKit under load on GitHub read no first frame yet at ready (r331a 3, /propagation/s1, 509846cb). So the read waits for
  // that frame's own record, polled on a timer, not by frames (WebKit can hold frames back: r318b 3).
  const t0 = Date.now();
  await page.waitForFunction(() => (window as unknown as { __r331first: Bar | null }).__r331first !== null, undefined, { polling: 50, timeout: 20_000 }).catch(() => undefined);
  const waited = Date.now() - t0;
  if (waited > 100) test.info().annotations.push({ type: 'r331a first frame after ready', description: `${path}: ${waited} ms` });
  const partial = await page.evaluate(() => (window as unknown as { __r331partial: number }).__r331partial);
  if (partial) test.info().annotations.push({ type: 'r331a frames with the bar half parsed', description: `${path}: ${partial}` });
  const first = await page.evaluate(() => (window as unknown as { __r331first: Bar | null }).__r331first);
  expect(first, `${path}: a bar at the first frame`).not.toBeNull();
  // Round 428: a face still on its way at the first frame moves the bar's words by a pixel or two as it lands, within the tenth of a
  // second it is allowed: the faces' known residue, as in r331a 4, on the live version too (3 of 20 runs in Firefox, 27 December 2026).
  const by = (await page.evaluate(() => (window as unknown as { __r331face: boolean }).__r331face)) ? 3 : 1;
  if (by > 1) test.info().annotations.push({ type: 'r331a a face on its way at the first frame', description: path });
  return { first: first!, rest: await bar(page), by };
}

for (const [width, tag] of [[1280, ''], [900, ''], [390, ' @phone']] as const) {
  test(`r331a ${width === 1280 ? 1 : width === 900 ? 2 : 3}: the bar at its first paint is the bar at rest, ${width} px${tag}`, async ({ page }) => {
    test.setTimeout(240_000);
    await grower(page);
    await watchFirst(page);
    await page.setViewportSize({ width, height: 844 });
    const off: string[] = [];
    for (const path of FIXED) {
      const { first, rest, by } = await firstAndRest(page, path);
      expect(rest.trail, `${path}: a trail at rest`).not.toBeNull();
      if (!close(first, rest, by)) off.push(`${path}: ${JSON.stringify(first)} then ${JSON.stringify(rest)}`);
    }
    for (const [path, says] of HELD) {
      const { first, rest, by } = await firstAndRest(page, path);
      await expect(page.locator('#topbar nav.crumb'), path).toHaveText(says, { timeout: 20_000 });
      const after = await bar(page);
      if (!close(first, after, by)) off.push(`${path}: ${JSON.stringify(first)} then ${JSON.stringify(after)} (at ready ${JSON.stringify(rest)})`);
    }
    expect(off, 'the bar moved between its first paint and rest').toEqual([]);
  });
}

/** Records the bar's layout-shift entries with their times, and the times web fonts landed (round 350). */
async function watchBar(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __r331: { shifts: Array<[number, string]>; fonts: number[] } };
    w.__r331 = { shifts: [], fonts: [] };
    document.fonts.addEventListener('loadingdone', () => w.__r331.fonts.push(performance.now()));
    new PerformanceObserver((l) => {
      for (const e of l.getEntries() as unknown as Array<{ sources?: Array<{ node?: Node | null }>; hadRecentInput: boolean; startTime: number }>) {
        if (e.hadRecentInput) continue;
        for (const s of e.sources ?? []) { const n = s.node; const el = n instanceof Element ? n : n?.parentElement; if (el?.closest('#topbar')) w.__r331.shifts.push([e.startTime, el.outerHTML.slice(0, 80)]); }
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
}
/**
 * The bar's entries on this page, split (read once the page has settled, so every face's landing is in): those within a
 * second of a face landing, and the rest. Either side: the face is used as it lands and its loadingdone is dispatched
 * after (held 300 ms: the entries at 391 ms and 355 ms, loadingdone at 449 ms and 390 ms).
 */
async function barShifts(page: Page) {
  return page.evaluate(() => {
    const { shifts, fonts } = (window as unknown as { __r331: { shifts: Array<[number, string]>; fonts: number[] } }).__r331;
    const font: string[] = [], other: string[] = [];
    for (const [t, html] of shifts) (fonts.some((f) => Math.abs(t - f) <= 1000) ? font : other).push(html);
    return { font, other };
  });
}

test('r331a 4: a plain reload\'s layout shifts name no node of the bar', chromiumOnly('layout-shift entries with their sources are Chromium\'s'), async ({ page }) => {
  test.setTimeout(240_000);
  await grower(page);
  await watchBar(page);
  const found: string[] = [], fonts: string[] = [];
  for (const width of [1280, 900, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const [path, says] of [...FIXED.map((p) => [p, /./] as [string, RegExp]), ...HELD]) {
      await page.goto(path); await ready(page);
      await expect(page.locator('#topbar nav.crumb'), path).toHaveText(says, { timeout: 20_000 });
      await framesSettled(page); // the last frame's shifts reach the observer (no fixed pause: r85q-sleeps)
      const s = await barShifts(page);
      if (s.other.length) found.push(`${width} ${path}: ${s.other.join(' | ')}`);
      if (s.font.length) fonts.push(`${width} ${path}`);
    }
  }
  if (fonts.length) test.info().annotations.push({ type: 'font nudge', description: fonts.join('; ') });
  expect(found).toEqual([]);
});

test('r331a 4b: the fonts held 300 ms, nothing moves the bar; with swap put back their nudge is seen and told apart', chromiumOnly('layout-shift entries with their sources are Chromium\'s'), async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000);
  // No grower's state first: a page opened before would put the fonts in the memory cache, where no hold reaches them.
  await page.route(/\.woff2$/, async (r) => { await new Promise((res) => setTimeout(res, 300)); await r.continue(); });
  await watchBar(page);
  await page.setViewportSize({ width: 1280, height: 844 });
  const open = async (p: Page) => {
    const fonts: string[] = [], found: string[] = [];
    for (const path of ['/about/corrections', '/about/how', '/about/posting']) {
      await p.goto(path); await ready(p);
      await framesSettled(p);
      const s = await barShifts(p);
      if (s.font.length) fonts.push(path);
      if (s.other.length) found.push(`${path}: ${s.other.join(' | ')}`);
    }
    return { fonts, found };
  };
  expect(await open(page), 'as served (round 387): a late face moves nothing').toEqual({ fonts: [], found: [] });
  // The watcher proved: the same pages with the sheet as it was before round 387, in a browser context whose cache is empty.
  const ctx = await browser.newContext({ baseURL, viewport: { width: 1280, height: 844 }, locale: 'en-GB', serviceWorkers: 'block' });
  try {
    const old = await ctx.newPage();
    await old.route(/\.css(\?|$)/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace(/font-display:\s*optional/g, 'font-display:swap') }); });
    await old.route(/\.woff2$/, async (r) => { await new Promise((res) => setTimeout(res, 300)); await r.continue(); });
    await watchBar(old);
    const s = await open(old);
    expect(s.found).toEqual([]);
    expect(s.fonts.length, 'the held fonts nudged the bar (round 350: 3 of 3 before the split)').toBeGreaterThan(0);
  } finally { await ctx.close(); }
});

// The server draws these four (the grower's pages are drawn on the device, where each tab has its own module state).
test('r331a 5: two readers at once, each bar its own trail', async ({ browser, page }) => {
  const base = test.info().project.use.baseURL!;
  // Firefox (r318b 1's three waits, GATE-FAILURES of 18 December): a context with scripts off and the config's storage
  // state never opens, and its first page never opens unless this test's own page has opened a site page first.
  await page.goto('/about');
  const none = { cookies: [], origins: [] };
  const a = await browser.newContext({ javaScriptEnabled: false, baseURL: base, serviceWorkers: 'block', storageState: none });
  const b = await browser.newContext({ javaScriptEnabled: false, baseURL: base, serviceWorkers: 'block', storageState: none });
  try {
    const [pa, pb] = await Promise.all([a.newPage(), b.newPage()]);
    for (let i = 0; i < 5; i++) {
      // Pages the server draws: the plants' pages are drawn on the device (ssr = false), so with scripts off they have no bar.
      await Promise.all([pa.goto('/about/privacy'), pb.goto('/about/data')]);
      await expect(pa.locator('#topbar nav.crumb li')).toHaveText([/About/, /Privacy/]);
      await expect(pb.locator('#topbar nav.crumb li')).toHaveText([/About/, /The data/]);
      await Promise.all([pa.goto('/changes'), pb.goto('/compare')]);
      await expect(pa.locator('#topbar nav.crumb li')).toHaveText([/About/, /Changes/]);
      await expect(pb.locator('#topbar nav.crumb li')).toHaveText([/Species/, /Compare/]);
    }
  } finally { await a.close(); await b.close(); }
});

test('r331a 6: at 1280 px, Sync drawn, the trail\'s own name is whole beside the search field, its earlier parts read', async ({ page }) => {
  test.setTimeout(90_000);
  // A grower's bar (Sync drawn): with none, the bar had room for the whole trail and this test passed on 18 December while
  // the pictures, taken with a grower's collection open, showed "Species › Comp…".
  await grower(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const [path, last, before] of [['/compare', 'Compare', 'Species'], ['/species/copiapoa-cinerea', 'Copiapoa cinerea', 'Cactaceae'], ['/plants/p1', '2026-0001 · Copiapoa cinerea', 'My plants']] as const) {
    await page.goto(path); await ready(page);
    await expect(page.locator('#topbar a.iconbtn.sync'), `${path}: Sync drawn`).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('listitem').first(), `${path}: the earlier parts read`).toHaveText(new RegExp(before));
    const li = page.locator('#topbar nav.crumb li').last();
    await expect(li, path).toHaveText(new RegExp(last));
    // The cut is drawn at the trail's own box (nav.crumb, overflow hidden), not only inside the last li: on 18 December the
    // li was whole while the nav cut it, so the test reads the nav and its list as well as the last name's box.
    const m = await page.evaluate(() => {
      const nav = document.querySelector<HTMLElement>('#topbar nav.crumb')!;
      const ol = nav.querySelector<HTMLElement>('ol')!;
      const li = [...nav.querySelectorAll<HTMLElement>('li')].at(-1)!;
      // Boxes only: an inline element's clientWidth is 0, and Firefox gives it a scrollWidth (a cut read where none was drawn).
      const inLi = [li, ...li.querySelectorAll<HTMLElement>('*')].filter((e) => getComputedStyle(e).display !== 'inline').some((e) => e.scrollWidth > e.clientWidth + 1);
      const navR = nav.getBoundingClientRect().right, liR = li.getBoundingClientRect().right;
      // Where the name's text is laid out, against the box that shows it: a range's box is the text's own, clipped or not
      // (scrollWidth missed "Species › Comp…" on 19 December).
      const range = document.createRange(); range.selectNodeContents(li);
      const textR = range.getBoundingClientRect().right;
      // The name's own width against the width it is drawn in: the item set to its content's width for one read, in the same
      // task (no frame drawn), then put back. A part of a pixel short draws the ellipsis, which the scroll widths' 1 px missed.
      const drawn = li.getBoundingClientRect().width;
      const keep = li.getAttribute('style');
      li.style.cssText += ';flex:none;max-width:none;width:max-content;';
      const natural = li.getBoundingClientRect().width;
      if (keep === null) li.removeAttribute('style'); else li.setAttribute('style', keep);
      return { inLi, short: +(natural - drawn).toFixed(2), inNav: nav.scrollWidth > nav.clientWidth + 1 || ol.scrollWidth > ol.clientWidth + 1, past: Math.round(Math.max(textR - liR, liR - navR, textR - navR)),
        search: Math.round(document.querySelector('#topbar .site-search')!.getBoundingClientRect().width) };
    });
    expect(m.inLi, `${path}: the last name cut inside its item`).toBe(false);
    expect(m.short, `${path}: the last name drawn narrower than it is (0.06 px drew "Comp…")`).toBeLessThanOrEqual(0.01);
    expect(m.inNav, `${path}: the trail cut at its own box`).toBe(false);
    expect(m.past, `${path}: the last name's text past its box or the trail's`).toBeLessThanOrEqual(1);
    expect(m.search, `${path}: the search field's width`).toBeGreaterThanOrEqual(160);
  }
});

