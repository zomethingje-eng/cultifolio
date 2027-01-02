/**
 * Round 318: the second pass of round 280's layout-shift audit, as a measurement (UX-5 session 2, 18 December 2026).
 *
 * This file measures; it asserts nothing about what moved yet. Its findings are the round's table for the coordinator
 * and the reviewer (ux-handoff\reports), and each mend that is ruled turns its row into an assertion here.
 *
 * Two kinds of reading, kept apart (the lesson of r316b 13):
 * - "held": the browser's database opened 1.5 s late, its storage answers 1.8 s late, and every /api answer held until
 *   the first measure is taken (round 280's holds, and the sheet's). Every pressable control's box and every section's
 *   top is read before the release and again once everything has answered; what moved is listed with its px. Box
 *   positions work in every engine, so these run in all four.
 * - "plain": a full load of a page already visited, nothing held, as a reader's reload. The layout-shift entries are
 *   read with their nodes and boxes. Those entries are Chromium's alone (elsewhere the observer reads nothing and would
 *   say nothing moved), so these tests are Chromium's, marked so.
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { chromiumOnly } from './helpers/engines';
import { goneQuiet } from './helpers/settled';

test.use({ serviceWorkers: 'block' });

const acc = (id: string, f: Record<string, unknown>): Row[] => Object.entries(f).map(([k, v]) => ['accession', id, k, v] as Row);
const FIXTURE: Row[] = [
  ['location', 'ws', 'name', 'Kitchen sill'], ['location', 'ws', 'type', 'windowsill'],
  ...acc('p1', { acc: '2026-0001', taxonName: 'Copiapoa cinerea', taxonKey: 5384013, status: 'growing', nameKind: 'species', locationId: 'ws', acquired: '2026-12-01' }),
  ...acc('p2', { acc: '2026-0002', taxonName: 'Copiapoa humilis', status: 'growing', nameKind: 'species', locationId: 'ws', acquired: '2026-12-02' }),
  ['sowing', 's1', 'no', 'S2026-001'], ['sowing', 's1', 'taxonName', 'Copiapoa cinerea'], ['sowing', 's1', 'method', 'seed'], ['sowing', 's1', 'sown', '2026-11-01'], ['sowing', 's1', 'count', 12], ['sowing', 's1', 'status', 'active']
];

/** The pages, and whose they are: a mover on another session's page is listed for its holder, not mended here. */
const PAGES: Array<[string, string]> = [
  ['/plants/2026-0001', 'plant page (316b, this round)'],
  ['/plants', 'My plants (round 280 list: the image column)'],
  ['/today', 'Today: the frost bar, the forecast (round 280 list)'],
  ['/places', 'places (round 280 list)'],
  ['/places/ws', 'a space (round 280 list)'],
  ['/propagation', 'propagation (round 280 list)'],
  ['/compare?s=copiapoa-cinerea,copiapoa-humilis', 'compare (round 280 list)'],
  ['/growers', 'growers (round 280 list)'],
  ['/settings', 'settings: its own fields and location sentence (round 280 list)'],
  ['/', 'front page: the Today panel, the install bar (session 1: listed only)'],
  ['/?by=genus', 'the catalogue: r67v V10 after round 309 (session 1: listed only)'],
  ['/species/copiapoa-cinerea', 'a species page: growing panels, Follow, Show in my months (session 1: listed only)']
];

/** A grower: two plants in a space and a sowing, and the device's hints written by a page that opened the collection. */
async function grower(page: Page, rows: Row[] = FIXTURE) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, rows, Date.now() - 86_400_000, 'r318aaaaaaaaa001');
  await page.goto('/plants'); await ready(page);
  await page.locator('a.accrow').first().waitFor({ timeout: 20_000 });
}

/** The layout-shift log from the next page on, each entry with its nodes and their boxes (Chromium's entries alone). */
async function logShifts(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { shifts: Array<{ t: number; v: number; input: boolean; moved: string[] }> };
    w.shifts = [];
    const name = (n: Node | null) => {
      if (!n || !(n instanceof Element)) return n ? `#${n.nodeName.toLowerCase()}` : '?';
      return n.tagName.toLowerCase() + (n.id ? `#${n.id}` : '') + (n.classList.length ? `.${[...n.classList].slice(0, 2).join('.')}` : '');
    };
    new PerformanceObserver((l) => {
      for (const e of l.getEntries() as unknown as Array<{ startTime: number; value: number; hadRecentInput: boolean; sources?: Array<{ node: Node | null; previousRect: DOMRectReadOnly; currentRect: DOMRectReadOnly }> }>) {
        w.shifts.push({ t: Math.round(e.startTime), v: e.value, input: e.hadRecentInput, moved: (e.sources ?? []).map((s) => `${name(s.node)} x ${Math.round(s.previousRect.x)}->${Math.round(s.currentRect.x)} y ${Math.round(s.previousRect.y)}->${Math.round(s.currentRect.y)} h ${Math.round(s.previousRect.height)}->${Math.round(s.currentRect.height)}`) });
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
}

/** Round 280's holds from the next page on: the database opened 1.5 s late, the storage answers 1.8 s late. */
async function holdLate(page: Page) {
  await page.addInitScript(() => {
    const open = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (this: IDBFactory, ...a: [string, number?]) {
      const req = open.apply(this, a);
      let held = true;
      req.addEventListener('success', (e) => {
        if (!held) return;
        e.stopImmediatePropagation();
        setTimeout(() => { held = false; req.dispatchEvent(new Event('success')); }, 1500);
      });
      return req;
    };
    const S = (globalThis as unknown as { StorageManager?: { prototype: Record<string, unknown> } }).StorageManager;
    for (const n of ['estimate', 'persisted']) {
      const real = S?.prototype[n] as ((...a: unknown[]) => Promise<unknown>) | undefined;
      if (!S || typeof real !== 'function') continue;
      S.prototype[n] = function (this: unknown, ...a: unknown[]) {
        const answer = real.apply(this, a);
        return new Promise((res, rej) => setTimeout(() => answer.then(res, rej), 1800));
      };
    }
  });
}

/** Every /api answer held until `letGo`. */
async function holdApi(page: Page) {
  let go!: () => void;
  const gate = new Promise<void>((r) => (go = r));
  await page.route('**/api/**', async (route) => { await gate; await route.continue().catch(() => undefined); });
  return () => go();
}

/** Every visible pressable control and every section's heading: its box on the page, keyed by what it is. */
const boxes = (page: Page) => page.evaluate(() => {
  const out: Record<string, [number, number, number, number]> = {};
  const seen = new Map<string, number>();
  const sel = 'a[href], button, input, select, textarea, summary, [role=button], h1, h2, h3, section, footer';
  for (const el of document.querySelectorAll<HTMLElement>(sel)) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
    const words = (el.getAttribute('aria-label') ?? el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 28);
    const base = `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : el.classList.length ? '.' + el.classList[0] : ''} "${words}"`;
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    out[n > 1 ? `${base} (${n})` : base] = [Math.round(r.left + scrollX), Math.round(r.top + scrollY), Math.round(r.width), Math.round(r.height)];
  }
  return out;
});
/** Two animation frames, or false after `ms` without them (the layout is read without one either way). */
const frameOr = (page: Page, ms: number) => page.evaluate((ms) => new Promise<boolean>((r) => { setTimeout(() => r(false), ms); requestAnimationFrame(() => requestAnimationFrame(() => r(true))); }), ms);
const frames = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

/** What moved between two readings: each box in both whose left, top, width or height changed by more than 1 px. */
function moved(a: Record<string, number[]>, b: Record<string, number[]>) {
  const out: string[] = [];
  for (const [k, p] of Object.entries(a)) {
    const q = b[k];
    if (!q) continue;
    const d = p.map((v, i) => q[i] - v);
    if (d.some((x) => Math.abs(x) > 1)) out.push(`${k}: ${['x', 'y', 'w', 'h'].map((n, i) => (Math.abs(d[i]) > 1 ? `${n} ${p[i]}->${q[i]}` : '')).filter(Boolean).join(' ')}`);
  }
  return out;
}

const shiftsOf = (page: Page) => page.evaluate(() => (window as unknown as { shifts: Array<{ t: number; v: number; input: boolean; moved: string[] }> }).shifts.filter((s) => !s.input));

for (const width of [1280, 390]) {
  for (const [path, what] of PAGES) {
    test(`r318a held: ${path} (${width} px)${width === 390 ? ' @phone' : ''}`, async ({ page }, info) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width, height: 900 });
      await grower(page);
      await holdLate(page);
      const letGo = await holdApi(page);
      await page.goto(path); await ready(page);
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await frames(page);
      const first = await boxes(page);
      const t0 = await page.evaluate(() => Math.round(performance.now()));
      letGo();
      await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 30_000 }).catch(() => undefined);
      await goneQuiet(page, 500).catch(() => undefined); // the page gone quiet after the release, not a fixed pause (r85q-sleeps)
      await frames(page);
      const last = await boxes(page);
      const arrived = Object.keys(last).filter((k) => !first[k]);
      const gone = Object.keys(first).filter((k) => !last[k]);
      const rows = moved(first, last);
      info.annotations.push({ type: 'audit', description: JSON.stringify({ kind: 'held', path, what, width, releasedAt: t0, moved: rows, arrived: arrived.slice(0, 40), gone: gone.slice(0, 40) }) });
    });

    test(`r318a plain: ${path} (${width} px)${width === 390 ? ' @phone' : ''}`, chromiumOnly('it reads layout-shift entries, which only Chromium gives; elsewhere the observer reads nothing and would say nothing moved'), async ({ page }, info) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width, height: 900 });
      await grower(page);
      await page.goto(path); await ready(page);
      await page.waitForLoadState('networkidle').catch(() => undefined);
      await logShifts(page);
      await page.reload(); await ready(page);
      await goneQuiet(page, 1000).catch(() => undefined); // a second with nothing asked, then two frames: the shifts read after it
      const shifts = await shiftsOf(page);
      const cls = shifts.reduce((n, s) => n + s.v, 0);
      info.annotations.push({ type: 'audit', description: JSON.stringify({ kind: 'plain', path, what, width, cls: +cls.toFixed(4), shifts: shifts.map((s) => ({ t: s.t, v: +s.v.toFixed(4), moved: s.moved })) }) });
    });
  }
}

/**
 * The cold first visit (reviewer reply 38, 3): a first reader, cache cold, photographs answered.
 * - Cold: a context of its own, made for the one load, with no service worker (blocked), no storage, no cookies and an
 *   empty HTTP cache; nothing of the site has been opened in it before the measured load.
 * - Photographs: the test servers hold no image. Every page's photograph is an address on the real image hosts, which
 *   the suite never asks (playwright.config.ts: a stand-in answers 502 at once). Here every image request off the test
 *   server is answered by a JPEG made on the spot: noise (so its weight is a real photograph's, about 40 to 120 KB at the
 *   sizes asked), 4:3, its width read from the address where it says one (else 500 px), after a set delay. So the pass shows
 *   what moves when photographs of a real weight arrive late into the boxes the page drew for them; it does not show a
 *   photograph of another shape (3:4, a panorama) arriving into a box that does not declare its shape: for those, the
 *   test lists every image the page drew without a declared size (no width and height, no aspect-ratio).
 * - At 390: a phone, CPU x4, 1.6 Mbit/s down, 150 ms (r85u A16f's profile), photographs answered 600 ms after asked.
 *   At 1280: no throttle, photographs answered 250 ms after asked.
 */
async function coldVisit(browser: import('@playwright/test').Browser, baseURL: string, path: string, width: number) {
  const sharp = (await import('sharp')).default;
  const made = new Map<number, Buffer>();
  const jpeg = async (w: number) => {
    if (!made.has(w)) {
      const h = Math.round((w * 3) / 4);
      const raw = Buffer.alloc(w * h * 3);
      for (let i = 0; i < raw.length; i++) raw[i] = (Math.random() * 64 + ((i % 3) * 40 + 60)) | 0;
      made.set(w, await sharp(raw, { raw: { width: w, height: h, channels: 3 } }).jpeg({ quality: 80 }).toBuffer());
    }
    return made.get(w)!;
  };
  const ctx = await browser.newContext({ baseURL, viewport: { width, height: width === 390 ? 844 : 900 }, serviceWorkers: 'block', ...(width === 390 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 3 } : {}) });
  const page = await ctx.newPage();
  const origin = new URL(baseURL).origin;
  const asked: string[] = [];
  await page.route((u) => u.origin !== origin, async (route) => {
    const r = route.request();
    if (r.resourceType() !== 'image') return route.continue().catch(() => undefined);
    asked.push(r.url());
    const m = /\/(?:q\d+\/)?(\d{2,4})(?:px)?[/_.-]/.exec(new URL(r.url()).pathname) ?? /[?&]w(?:idth)?=(\d{2,4})/.exec(r.url());
    const w = Math.min(1600, Math.max(64, m ? Number(m[1]) : 500));
    await new Promise((res) => setTimeout(res, width === 390 ? 600 : 250));
    await route.fulfill({ status: 200, contentType: 'image/jpeg', body: await jpeg(w), headers: { 'cache-control': 'max-age=31536000' } }).catch(() => undefined);
  });
  await logShifts(page);
  const cdp = width === 390 ? await ctx.newCDPSession(page) : null;
  if (cdp) {
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  }
  try {
    await page.goto(path, { waitUntil: 'commit' }); await ready(page);
    await goneQuiet(page, 1500, 60_000).catch(() => undefined); // the photographs answered and nothing asked for 1.5 s, then two frames
  } finally {
    if (cdp) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }).catch(() => undefined);
  }
  const shifts = await shiftsOf(page);
  const undeclared = await page.evaluate(() => [...document.images].filter((i) => i.getBoundingClientRect().width > 0 && !(i.getAttribute('width') && i.getAttribute('height')) && getComputedStyle(i).aspectRatio === 'auto').map((i) => `${i.className || i.parentElement?.className || 'img'} ${Math.round(i.getBoundingClientRect().width)}x${Math.round(i.getBoundingClientRect().height)}`));
  await ctx.close();
  return { shifts, asked: asked.length, undeclared };
}

for (const path of ['/', '/species/copiapoa-cinerea', '/?by=genus']) {
  for (const width of [390, 1280]) {
    test(`r318a cold: ${path} (${width} px), a first reader's first visit with photographs${width === 390 ? ' @phone' : ''}`, chromiumOnly('it reads layout-shift entries and throttles through the DevTools protocol, which only Chromium has'), async ({ browser, baseURL }, info) => {
      test.setTimeout(180_000);
      const r = await coldVisit(browser, baseURL!, path, width);
      const cls = r.shifts.reduce((n, s) => n + s.v, 0);
      info.annotations.push({ type: 'audit', description: JSON.stringify({ kind: 'cold', path, width, cls: +cls.toFixed(4), photos: r.asked, undeclared: r.undeclared, shifts: r.shifts.map((s) => ({ t: s.t, v: +s.v.toFixed(4), moved: s.moved })) }) });
    });
  }
}

// The audit's rows mended in round 318, as assertions (each FAILED on 506e145f, round 316b's tree).

test('r318b 1: on a phone the bar\'s More is not drawn before the page starts, so the search icon stands where the started page puts it; the tab bar\'s More is there without scripts @phone', async ({ browser, baseURL, page }) => {
  test.setTimeout(90_000);
  // Without scripts: a context of its own (scripts are a context's setting), read once the document is parsed. Each step
  // timed, so a timeout names its step (A2's Firefox run timed out making a context).
  const t0 = Date.now(), at: string[] = [];
  const step = (n: string) => { at.push(`${n} ${Date.now() - t0} ms`); console.log(`r318b 1 ${test.info().project.name}: ${at[at.length - 1]}`); };
  // No storage state: the config's (the open sections in three origins' localStorage) is written by opening each origin
  // in the new context, and with scripts off Firefox's opening of the first waited the test's whole 90 s three times on
  // 18 December (A2, B8, E2: "navigating to http://127.0.0.1:4173, waiting until load", inside newContext). This
  // context reads the bar alone, which no stored section touches.
  // And the test's own page opens the site first, as r214b's does before its no-script context: with it still blank,
  // Firefox's newPage() in the second context never answered (9 of 10, 18 December, 20:00 UTC; with it, 10 of 10 made).
  await page.goto('/about');
  const ctx = await browser.newContext({ baseURL, javaScriptEnabled: false, viewport: { width: 390, height: 844 }, serviceWorkers: 'block', storageState: { cookies: [], origins: [] }, locale: 'en-GB' });
  step('context');
  const off = await ctx.newPage();
  step('page');
  await off.goto('/settings', { waitUntil: 'domcontentloaded' });
  step('parsed');
  // The faces by the load event, not by document.fonts.ready: an evaluate in the page's own world never returns in
  // Firefox with scripts off (the trace of 18 December, 21:10 UTC: 10 of 10), and .catch cannot end a wait that never
  // ends. Locator reads run in Playwright's own world, which scripts off leaves running.
  await off.waitForLoadState('load');
  const before = {
    x: Math.round((await off.locator('#topbar .iconbtn.searchicon').boundingBox())!.x),
    bar: await off.locator('#topbar details.bardet').isVisible(),
    tab: await off.locator('#tabbar details.tabdet > summary').isVisible()
  };
  await ctx.close();
  step('closed');
  test.info().annotations.push({ type: 'r318b 1 steps', description: at.join(', ') });
  // Started: the test's own page.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/settings'); await ready(page);
  const started = Math.round((await page.locator('#topbar .iconbtn.searchicon').boundingBox())!.x);
  expect(before.bar, 'the bar\'s More disclosure on a phone before the page starts').toBe(false);
  expect(before.tab, 'the tab bar\'s More, a way to the menu without scripts').toBe(true);
  expect(before.x, 'the search icon before and after the page starts').toBe(started);
});

for (const path of ['/plants', '/places/ws']) {
  for (const width of [1280, 390]) {
    test(`r318b 2: main starts under the bar, so its box does not move as the page draws its first block (${path}, ${width} px)${width === 390 ? ' @phone' : ''}`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width, height: 900 });
      await grower(page);
      await page.goto(path); await ready(page);
      await page.waitForLoadState('networkidle').catch(() => undefined);
      await frames(page);
      const { main, above } = await page.evaluate(() => {
        const m = document.getElementById('main')!;
        const prev = m.previousElementSibling!;
        return { main: Math.round(m.getBoundingClientRect().top), above: Math.round(prev.getBoundingClientRect().bottom) };
      });
      // main's top is where the block before it ends (the bar, or a notice under it): no first block's margin above it.
      expect(main, 'main\'s top against the bottom of what is above it').toBe(above);
    });
  }
}

for (const width of [1280, 390]) {
  test(`r318b 3: a compared photograph failing after the columns are drawn keeps its credit's room, so no row rises (${width} px)${width === 390 ? ' @phone' : ''}`, async ({ page, baseURL }, info) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 900 });
    const origin = new URL(baseURL!).origin;
    let go!: () => void;
    const gate = new Promise<void>((r) => (go = r));
    await page.route((u) => u.origin !== origin, async (route) => {
      if (route.request().resourceType() !== 'image') return route.continue().catch(() => undefined);
      await gate;
      await route.abort().catch(() => undefined);
    });
    // The photographs are held, so the page's load event waits on them: read from the parsed document.
    await page.goto('/compare?s=copiapoa-cinerea,copiapoa-humilis', { waitUntil: 'domcontentloaded' }); await ready(page);
    await expect(page.locator('.cmp .head')).toBeVisible({ timeout: 20_000 });
    // Not frames(): with both photographs held, WebKit at 1280 px ran no animation frame for the test's whole 90 s (10
    // of 10, 18 December), 390 px and the other engines did. A layout read needs no frame; whether one came is noted.
    info.annotations.push({ type: 'r318b 3 frame before', description: String(await frameOr(page, 2000)) });
    const row = () => page.evaluate(() => Math.round(document.querySelector('.cmp .row:not(.head)')!.getBoundingClientRect().top + scrollY));
    const before = await row();
    go();
    await expect(page.locator('.cmp .head')).toContainText('did not load', { timeout: 20_000 });
    info.annotations.push({ type: 'r318b 3 frame after', description: String(await frameOr(page, 2000)) });
    expect(await row(), 'the first row under the photographs').toBe(before);
    await expect(page.locator('.head a.cred')).toHaveCount(0);
  });
}

/**
 * The last backup's reading on Today, held or failed: GrowLayer's readSince reads the vault's change keys
 * (vault.changeKeys, the `changes` store's getAllKeys), which nothing else on Today's load reads. `fail` throws there, so the
 * read rejects; a number holds its answer that many ms past the store's own.
 */
async function sinceRead(page: Page, how: 'fail' | number) {
  await page.addInitScript((how) => {
    const real = IDBObjectStore.prototype.getAllKeys;
    IDBObjectStore.prototype.getAllKeys = function (this: IDBObjectStore, ...a: Parameters<IDBObjectStore['getAllKeys']>) {
      if (this.name !== 'changes') return real.apply(this, a);
      if (how === 'fail') throw new DOMException('r318b: the reading fails', 'UnknownError');
      const req = real.apply(this, a);
      const ls: Record<string, Array<(e: unknown) => void>> = { success: [], error: [] };
      const fake = Object.create(IDBRequest.prototype) as IDBRequest;
      Object.defineProperty(fake, 'result', { get: () => req.result });
      Object.defineProperty(fake, 'error', { get: () => req.error });
      Object.defineProperty(fake, 'addEventListener', { value: (t: string, f: (e: unknown) => void) => (ls[t] ??= []).push(f) });
      Object.defineProperty(fake, 'removeEventListener', { value: (t: string, f: (e: unknown) => void) => { ls[t] = (ls[t] ?? []).filter((x) => x !== f); } });
      req.addEventListener('success', () => setTimeout(() => { (window as unknown as { __r318sinceAt?: number }).__r318sinceAt = performance.now(); for (const f of ls.success) f({ target: fake }); }, how));
      req.addEventListener('error', () => { for (const f of ls.error) f({ target: fake }); });
      return fake;
    } as typeof real;
  }, how);
}

/** Where "How Today decides" and the frost watch first stood, and where they stand now (page coordinates). */
async function todayTops(page: Page) {
  return page.evaluate(() => Object.fromEntries(['how-today', 'frost'].map((id) => { const e = document.getElementById(id); return [id, e ? Math.round(e.getBoundingClientRect().top + scrollY) : null]; })));
}
async function watchFirst(page: Page) {
  await page.addInitScript(() => {
    const first: Record<string, number> = {};
    (window as unknown as { __r318first: Record<string, number> }).__r318first = first;
    const look = () => { for (const id of ['how-today', 'frost', 'day-one']) { if (first[id] !== undefined) continue; const e = document.getElementById(id); if (e && e.getBoundingClientRect().height) first[id] = Math.round(e.getBoundingClientRect().top + scrollY); } requestAnimationFrame(look); };
    requestAnimationFrame(look);
  });
}
const firstTops = (page: Page) => page.evaluate(() => (window as unknown as { __r318first: Record<string, number> }).__r318first);

test('r318b 4: Today, the backup reading fails: the frost watch and "How Today decides" are drawn, and no day-one list @phone', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await grower(page);
  await sinceRead(page, 'fail');
  await page.goto('/today'); await ready(page);
  await expect(page.locator('#frost')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('#how-today')).toBeVisible();
  await expect(page.locator('#day-one')).toHaveCount(0);
});

test('r318b 5: Today, the backup reading slower than the ceiling: the sections are drawn at the ceiling, and day one\'s list at the foot moves nothing above it @phone', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await grower(page);
  await sinceRead(page, 4_000);
  await watchFirst(page);
  await page.goto('/today'); await ready(page);
  await expect(page.locator('#frost')).toBeVisible({ timeout: 15_000 });
  // Drawn before the reading came: the ceiling, not the answer, let them in.
  expect(await page.evaluate(() => (window as unknown as { __r318sinceAt?: number }).__r318sinceAt), 'the reading had not answered when the frost watch was drawn').toBeUndefined();
  await expect(page.locator('.dayonefoot #day-one')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('#water #day-one')).toHaveCount(0);
  await frames(page);
  const first = await firstTops(page), now = await todayTops(page);
  expect(now['how-today'], '"How Today decides", first drawn and at rest').toBe(first['how-today']);
  expect(now.frost, 'the frost watch, first drawn and at rest').toBe(first.frost);
  const foot = await page.evaluate(() => Math.round(document.getElementById('day-one')!.getBoundingClientRect().top + scrollY));
  expect(foot, 'day one\'s list under the frost watch').toBeGreaterThan(now.frost!);
});

for (const width of [390, 1280]) {
  test(`r318b 6: Today, the backup reading inside the ceiling: day one's list in its place, and "How Today decides" and the frost watch drawn where they stay (${width} px)${width === 390 ? ' @phone' : ''}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 900 });
    await grower(page);
    await watchFirst(page);
    await page.goto('/today'); await ready(page);
    await expect(page.locator('#water #day-one')).toBeVisible({ timeout: 15_000 });
    await page.waitForLoadState('networkidle').catch(() => undefined);
    await frames(page);
    const first = await firstTops(page), now = await todayTops(page);
    expect(now['how-today'], '"How Today decides", first drawn and at rest').toBe(first['how-today']);
    expect(now.frost, 'the frost watch, first drawn and at rest').toBe(first.frost);
    await expect(page.locator('.dayonefoot')).toHaveCount(0);
  });
}

/** My plants' "Add a plant": where it was first drawn, and where it stands at rest (page coordinates). */
async function watchAdd(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __r318add?: { x: number; y: number } };
    const look = () => { const e = document.querySelector('.mp a.btn.pri[href="/plants/new"]:not(#first-add)'); if (e && e.getBoundingClientRect().width) { const r = e.getBoundingClientRect(); w.__r318add = { x: Math.round(r.x), y: Math.round(r.y + scrollY) }; return; } requestAnimationFrame(look); };
    requestAnimationFrame(look);
  });
}
async function addAt(page: Page) {
  const first = await page.evaluate(() => (window as unknown as { __r318add?: { x: number; y: number } }).__r318add ?? null);
  const r = await page.locator('.mp a.btn.pri[href="/plants/new"]:not(#first-add)').boundingBox();
  const grid = await page.evaluate(() => getComputedStyle(document.querySelector('.mp')!).display === 'grid');
  return { first, now: r ? { x: Math.round(r.x), y: Math.round(r.y + (await page.evaluate(() => scrollY))) } : null, grid };
}
const ONE: Row[] = [['location', 'ws', 'name', 'Kitchen sill'], ...acc('p1', { acc: '2026-0001', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', locationId: 'ws', acquired: '2026-12-01' })];
async function myPlantsWith(page: Page, rows: Row[] | null, hint: boolean | null) {
  await page.setViewportSize({ width: 1280, height: 900 });
  if (rows) await grower(page, rows);
  else { await page.goto('/plants'); await ready(page); }
  // The hint as the test says, set before each load's first paint (the layout writes the true one after the collection opens).
  if (hint !== null) await page.addInitScript((h) => { try { if (h) localStorage.setItem('cultifolio.plants2', '1'); else localStorage.removeItem('cultifolio.plants2'); } catch { /* none */ } }, hint);
  await watchAdd(page);
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await page.waitForLoadState('networkidle').catch(() => undefined);
  await frames(page);
}

test('r318b 7: My plants, two plants and the hint: "Add a plant" is drawn in the left column it stays in (1280 px)', async ({ page }) => {
  test.setTimeout(90_000);
  await myPlantsWith(page, FIXTURE, true);
  const a = await addAt(page);
  expect(a.grid, 'two columns at rest').toBe(true);
  expect(a.first, '"Add a plant", first drawn and at rest').toEqual(a.now);
});

test('r318b 8: My plants, the hint wrong (it says two or more, the collection holds one): one column at rest, and the move no more than today\'s (1280 px)', async ({ page }) => {
  test.setTimeout(90_000);
  await myPlantsWith(page, ONE, true);
  const a = await addAt(page);
  expect(a.grid, 'one column at rest').toBe(false);
  // Today's move is from the row's right to the left column: here the same distance the other way, or none.
  expect(Math.abs(a.now!.x - a.first!.x), 'the button\'s move across').toBeLessThanOrEqual(925);
  expect(Math.abs(a.now!.y - a.first!.y), 'the button\'s move down').toBeLessThanOrEqual(60);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('cultifolio.plants2')), { message: 'the layout cleared the wrong hint' }).toBeNull();
});

test('r318b 9: My plants, the hint wrong (it says two or more, the collection holds none): the first visit\'s page, one column (1280 px)', async ({ page }) => {
  test.setTimeout(90_000);
  await myPlantsWith(page, null, true);
  await expect(page.locator('.mp a.btn.pri[href="/plants/new"]:not(#first-add)')).toHaveCount(0);
  await expect(page.locator('#first-add')).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.mp')!).display)).not.toBe('grid');
});

test('r318b 10: My plants, two plants and no hint (a first visit on this device, or one from before round 318): drawn as before, then two columns (1280 px)', async ({ page }) => {
  test.setTimeout(90_000);
  await myPlantsWith(page, FIXTURE, false);
  const a = await addAt(page);
  expect(a.grid, 'two columns at rest').toBe(true);
  // First drawn at the row's right, as before round 318, or already at rest: where the collection opens before the first
  // frame there is no move at all, and the test may not ask for one (round 467's gate, chromium 2/4: first drawn at 93).
  expect(a.now!.x, 'at rest in the left column').toBeLessThan(400);
  if (a.first!.x <= 900) expect(a.first, 'drawn at rest from the first frame').toEqual(a.now);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('cultifolio.plants2')), { message: 'the layout wrote the hint' }).toBe('1');
});

test('r318b 11: a hint left from two plants is cleared once the collection is read holding one', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await grower(page, ONE);
  await page.evaluate(() => localStorage.setItem('cultifolio.plants2', '1')); // as a device that held two would have it
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await expect.poll(() => page.evaluate(() => localStorage.getItem('cultifolio.plants2'))).toBeNull();
});

// Round 318 (reviewer reply 39, 4; the owner's yes): the growers page's list of the grower's plants holds its room from the
// first paint by the device's count of growing plants (cultifolio.growingN, 1 to 9; html[data-growing-n]).
/** n growing plants in one space, as a grower's collection holds them. */
const growingRows = (n: number): Row[] => [['location', 'ws', 'name', 'Kitchen sill'],
  ...Array.from({ length: n }, (_, i) => acc(`g${i + 1}`, { acc: `2026-${String(i + 1).padStart(4, '0')}`, taxonName: i % 2 ? 'Copiapoa humilis' : 'Copiapoa cinerea', status: 'growing', nameKind: 'species', locationId: 'ws', acquired: '2026-12-01' })).flat()];
/** Opens /growers at 390 px with the count the test says before the first paint ('none' removes it, null leaves the
 *  device's own), and returns where the memory form was first drawn and where it stands at rest (page coordinates). */
async function growersAt(page: Page, count: string | null) {
  await page.evaluate((c) => { if (c === null) sessionStorage.removeItem('__r318gn'); else sessionStorage.setItem('__r318gn', c); }, count);
  await page.goto('/growers'); await ready(page);
  await layoutA(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await page.waitForLoadState('networkidle').catch(() => undefined);
  await frames(page);
  const first = await page.evaluate(() => (window as unknown as { __r318form?: number }).__r318form ?? null);
  const now = await page.evaluate(() => Math.round(document.querySelector('#growers-memory')!.getBoundingClientRect().top + scrollY));
  // The block this round holds, at rest: from the heading's foot to the form (the lead, the rows and the "more" line, or the
  // line said for none). Before round 318 nothing held it, so the form moved by all of it when the collection opened.
  const block = await page.evaluate(() => Math.round(document.querySelector('#growers-memory')!.getBoundingClientRect().top - document.querySelector('#write-h')!.getBoundingClientRect().bottom));
  return { first, now, block, rows: await page.locator('#growers-mine li').count(), more: await page.locator('#growers-write p.faint').count() };
}
async function growersSetup(page: Page, plants: number) {
  await page.setViewportSize({ width: 390, height: 844 });
  if (plants) await grower(page, growingRows(plants));
  else { await page.goto('/plants'); await ready(page); await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 }); }
  await page.addInitScript(() => {
    const c = sessionStorage.getItem('__r318gn');
    try { if (c === 'none') localStorage.removeItem('cultifolio.growingN'); else if (c) localStorage.setItem('cultifolio.growingN', c); } catch { /* none */ }
    const w = window as unknown as { __r318form?: number };
    const look = () => { const f = document.querySelector('#growers-memory'); if (f && f.getBoundingClientRect().height) { w.__r318form = Math.round(f.getBoundingClientRect().top + scrollY); return; } requestAnimationFrame(look); };
    requestAnimationFrame(look);
  });
}
const gn = (page: Page) => page.evaluate(() => localStorage.getItem('cultifolio.growingN'));
/** Round 273: once a report another test posted is live, /growers reads first and folds its two ways to write
 *  (helpers/growers-page.ts); the list, and the room this round holds for it, are then in a closed disclosure and move
 *  nothing. The e2e server keeps every report the run posts, so which page a test meets depends on what ran before it. */
async function layoutA(page: Page) {
  test.skip((await page.locator('details#growers-pick').count()) > 0, 'a report posted by another test is live: /growers reads first and the list is folded (round 273), so no room is held');
}

test('r318b 12: growers, the count right: the memory form is first drawn where it stays, for two plants and for more than eight (390 px) @phone', async ({ page }) => {
  test.setTimeout(150_000);
  for (const [plants, count, rows, more] of [[2, '2', 2, 0], [11, '9', 8, 1]] as const) {
    await growersSetup(page, plants);
    await expect.poll(() => gn(page), { message: 'the layout wrote the count, capped at 9' }).toBe(count);
    const g = await growersAt(page, null);
    expect([g.rows, g.more], `${plants} plants: the rows and the "more" line`).toEqual([rows, more]);
    expect(g.first, `${plants} plants: the form, first drawn and at rest`).toBe(g.now);
  }
});

for (const [n, plants, wrong, why] of [[13, 2, '5', 'too high'], [14, 3, '1', 'too low']] as const) {
  test(`r318b ${n}: growers, the count ${why}: the right list at rest, the move no more than with no count, and the count put right (390 px) @phone`, async ({ page }) => {
    test.setTimeout(150_000);
    await growersSetup(page, plants);
    const right = await growersAt(page, 'none');
    const g = await growersAt(page, wrong);
    expect(g.rows, 'the list at rest').toBe(plants);
    // Each is a whole pixel of a place that may end in a half (WebKit, 1065 and 1066 in one run): a pixel, never a line.
    expect(Math.abs(g.now - right.now), 'at rest, where it stands with no count').toBeLessThanOrEqual(1);
    expect(Math.abs(g.now - g.first!), 'the form\'s move, no more than before this round (the whole block)').toBeLessThanOrEqual(g.block);
    await expect.poll(() => gn(page), { message: 'the layout put the count right' }).toBe(String(plants));
  });
}

test('r318b 15: growers, no count (a first visit, or a device from before round 318): drawn as before, then the count written (390 px) @phone', async ({ page }) => {
  test.setTimeout(90_000);
  await growersSetup(page, 2);
  const g = await growersAt(page, 'none');
  expect(g.rows).toBe(2);
  expect(Math.abs(g.now - g.first!), 'the form\'s move, no more than before this round (the whole block)').toBeLessThanOrEqual(g.block);
  await expect.poll(() => gn(page)).toBe('2');
});

test('r318b 16: growers, a count left with no plant growing: the line said for none at rest, the count cleared, the move no more than the list\'s own (390 px) @phone', async ({ page }) => {
  test.setTimeout(90_000);
  await growersSetup(page, 0);
  const none = await growersAt(page, 'none');
  expect(none.first, 'no count, none growing: the line\'s room held, nothing moves').toBe(none.now);
  const g = await growersAt(page, '3');
  await expect(page.locator('#growers-mine')).toHaveCount(0);
  await expect(page.getByText('No plant of yours on this device.')).toBeVisible();
  expect(g.now, 'at rest, where it stands with no count').toBe(none.now);
  expect(Math.abs(g.now - g.first!), 'the form\'s move, no more than before this round (the line said for none)').toBeLessThanOrEqual(g.block);
  await expect.poll(() => gn(page), { message: 'the layout cleared the count' }).toBeNull();
});

/** The collection's database answers its opening `ms` late (every listener of the open's success waits), so the collection
 *  opens after the growers page's ceiling. */
async function openLate(page: Page, ms: number) {
  await page.addInitScript((ms) => {
    const real = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (this: IDBFactory, ...a: Parameters<IDBFactory['open']>) {
      const req = real.apply(this, a);
      if (a[0] !== 'cultifolio') return req;
      const add = req.addEventListener.bind(req);
      Object.defineProperty(req, 'addEventListener', { value: (t: string, f: EventListener, o?: unknown) => add(t, t === 'success' ? ((e: Event) => setTimeout(() => f(e), ms)) as EventListener : f, o as AddEventListenerOptions) });
      return req;
    } as typeof real;
  }, ms);
}

test('r318b 17: growers, a count set and the collection sealed until the passcode: the room held is the line said under the lock, and nothing moves (390 px) @phone', async ({ page, context }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await grower(page, growingRows(2));
  await expect.poll(() => gn(page)).toBe('2');
  // Sealed as a grower seals: a backup made today (the way back), the lock, then the collection encrypted under it.
  await page.goto('/backup'); await ready(page);
  const bk = page.waitForEvent('download');
  await page.locator('#bk-export').click();
  await bk;
  await page.locator('#bk-saved-yes').click();
  await expect(page.locator('#bk-saved-q')).toHaveCount(0);
  await page.goto('/settings'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await expect(page.locator('#lock-wayok')).toBeVisible();
  const PASS = 'a long passcode 318';
  await page.locator('#lock-pass1').fill(PASS);
  await page.locator('#lock-pass2').fill(PASS);
  await page.locator('#lock-set').click();
  await expect(page.locator('#lock-on')).toBeVisible();
  await page.locator('#seal-pass').fill(PASS);
  await page.locator('#seal-sure').check();
  await page.locator('#seal-on-btn').click();
  await expect(page.locator('#seal-msg')).toContainText('is encrypted', { timeout: 20_000 });
  await page.close();
  // A new tab, the only one: the lock screen, the collection sealed.
  const two = await context.newPage();
  await two.setViewportSize({ width: 390, height: 844 });
  await two.addInitScript(() => {
    const w = window as unknown as { __r318form?: number };
    const look = () => { const f = document.querySelector('#growers-memory'); if (f && f.getBoundingClientRect().height) { w.__r318form = Math.round(f.getBoundingClientRect().top + scrollY); return; } requestAnimationFrame(look); };
    requestAnimationFrame(look);
  });
  await two.goto('/growers'); await ready(two);
  await layoutA(two);
  await expect(two.locator('#lockscreen')).toBeVisible({ timeout: 20_000 });
  expect(await two.evaluate(() => [document.documentElement.dataset.sealed, document.documentElement.dataset.growingN])).toEqual(['1', '2']);
  // Past the ceiling: the line said for none is the state the ceiling leaves under the lock (no fixed pause, r85q-sleeps).
  await expect(two.getByText('No plant of yours on this device.')).toBeAttached({ timeout: 10_000 });
  await frames(two);
  await expect(two.locator('#growers-mine')).toHaveCount(0);
  const first = await two.evaluate(() => (window as unknown as { __r318form?: number }).__r318form ?? null);
  const now = await two.evaluate(() => Math.round(document.querySelector('#growers-memory')!.getBoundingClientRect().top + scrollY));
  expect(first, 'under the lock, the form first drawn where it stays').toBe(now);
});

test('r318b 18: growers, a count set and the collection not opened by the ceiling: the room gives way to the line said for none, then the list, each move no more than the block (390 px) @phone', async ({ page }) => {
  test.setTimeout(90_000);
  await growersSetup(page, 2);
  await openLate(page, 4000);
  await page.evaluate(() => sessionStorage.setItem('__r318gn', '2'));
  await page.addInitScript(() => {
    const w = window as unknown as { __r318tops?: number[] };
    w.__r318tops = [];
    const look = () => { const f = document.querySelector('#growers-memory'); if (f && f.getBoundingClientRect().height) { const y = Math.round(f.getBoundingClientRect().top + scrollY); if (w.__r318tops!.at(-1) !== y) w.__r318tops!.push(y); } requestAnimationFrame(look); };
    requestAnimationFrame(look);
  });
  await page.goto('/growers'); await ready(page);
  await layoutA(page);
  await expect(page.getByText('No plant of yours on this device.'), 'past the ceiling, the collection still opening').toBeVisible({ timeout: 4000 });
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await expect(page.locator('#growers-mine li')).toHaveCount(2);
  await frames(page);
  const tops = await page.evaluate(() => (window as unknown as { __r318tops: number[] }).__r318tops);
  const block = await page.evaluate(() => Math.round(document.querySelector('#growers-memory')!.getBoundingClientRect().top - document.querySelector('#write-h')!.getBoundingClientRect().bottom));
  test.info().annotations.push({ type: 'the form\'s tops', description: tops.join(' -> ') });
  for (let i = 1; i < tops.length; i++) expect(Math.abs(tops[i] - tops[i - 1]), `move ${i}`).toBeLessThanOrEqual(block);
});
