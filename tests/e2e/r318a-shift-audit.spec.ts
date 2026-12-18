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
import { test, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { chromiumOnly } from './helpers/engines';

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
async function grower(page: Page) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, FIXTURE, Date.now() - 86_400_000, 'r318aaaaaaaaa001');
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
      await page.waitForLoadState('networkidle').catch(() => undefined);
      await page.waitForTimeout(500);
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
      await page.waitForLoadState('networkidle').catch(() => undefined);
      await page.waitForTimeout(1000);
      const shifts = await shiftsOf(page);
      const cls = shifts.reduce((n, s) => n + s.v, 0);
      info.annotations.push({ type: 'audit', description: JSON.stringify({ kind: 'plain', path, what, width, cls: +cls.toFixed(4), shifts: shifts.map((s) => ({ t: s.t, v: +s.v.toFixed(4), moved: s.moved })) }) });
    });
  }
}
