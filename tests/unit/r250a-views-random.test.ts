/**
 * Round 250 (docs/REVIEW-ROUND-250.md; the second review's 89, REVIEW 77 step two). Proves, on an index made here:
 *
 * 1. Every ready-made view's address is in the browse page's one spelling and reads back as exactly its filters, so a view
 *    is a browse address and nothing in it is dropped or moved.
 * 2. /views names each view as the browse engine heads its address (`titleOf`), each filter in its words, and counts what
 *    the address gives; a filter on a habitat figure says how many it cannot place; a view whose filter the index does
 *    not hold says so and counts nothing (rule 2), never the wider view.
 * 3. /random sends a species of the index, as a redirect no cache keeps, and draws every species of its pool (since round 351 the
 *    species with a photograph and a habitat climate; r351c): over many visits each is sent.
 *
 * On 19899923: FAILED (no $lib/browse/views, no /views, no /random).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { slugify } from '$core/names';
import { browseTableOf } from '$lib/browse/table';
import { prepared, runQuery, parseQuery, titleOf, EMPTY } from '$lib/browse/engine';
import { facetFilterWords, FACET_KEYS } from '$lib/browse/habitat-filters';
import { _forgetIndex, type IndexEntry } from '$lib/server/dossiers';
import { resetRateLimits } from '$lib/server/sync';
import { METRIC } from '$core/units';

const e = (k: number, name: string, family: string, o: Partial<IndexEntry> = {}): IndexEntry => ({ key: `k${k}`, gbif: 9000 + k, slug: slugify(name), name, family, origin: ['Cape Provinces'], photos: 1, open: 1, climate: 'ok', changed: 20765, grown: 10 + k, ...o }) as IndexEntry;
const INDEX: IndexEntry[] = [
  e(1, 'Lithops lesliei', 'Aizoaceae', { night: 3.1, group: 'arid', life: 'succulent perennial', rain: 80, yr: 'fog' }),
  e(2, 'Opuntia fragilis', 'Cactaceae', { low: -31.5, night: -14.0, group: 'arid', life: 'succulent shrub', rain: 300, yr: 'summer' }),
  e(3, 'Dionaea muscipula', 'Droseraceae', { low: -9.0, night: 1.5, group: 'carnivore', life: 'perennial', rain: 1300, yr: 'summer' }),
  e(4, 'Galanthus nivalis', 'Amaryllidaceae', { low: -22.0, night: -6.0, group: 'geophyte', life: 'bulbous geophyte', rain: 600, yr: 'winter' }),
  e(5, 'Senecio vulgaris', 'Asteraceae', { life: 'annual or perennial', climate: 'pending' })
];
const kv = () => { const m = new Map<string, string>(); return { get: async (k: string) => m.get(k) ?? null, put: async (k: string, v: string) => void m.set(k, v) }; };
const platformOf = (idx: IndexEntry[]) => { const tag = `"r250-${idx.length}-${idx[0].group ?? 'x'}"`; return { env: { STORE: { get: async () => ({ text: async () => JSON.stringify(idx), json: async () => idx, etag: tag }), head: async () => ({ etag: tag }) }, QUEUE: kv() } } as unknown as App.Platform; };
const ev = (path: string, idx: IndexEntry[]) => ({ params: {}, platform: platformOf(idx), fetch: (async () => new Response('', { status: 404 })) as unknown as typeof fetch, url: new URL(`https://cultifolio.com${path}`), setHeaders: () => {}, getClientAddress: () => '192.0.2.9', locals: {}, cookies: { get: () => undefined }, request: new Request(`https://cultifolio.com${path}`) }) as never;
type ViewRow = { id: string; title: string; href: string; held: boolean; n: number | null; unplaced: Array<{ key: string; n: number }> };

const views = () => import('$lib/browse/views');

describe('r250a 1: each view is a browse address', () => {
  it('its address reads back as exactly its filters, in the one spelling', async () => {
    const { READY_VIEWS, queryOfView, hrefOfView } = await views();
    expect(READY_VIEWS.length).toBeGreaterThanOrEqual(6);
    for (const v of READY_VIEWS) {
      const href = hrefOfView(v);
      expect(href.startsWith('/browse?'), v.id).toBe(true);
      const back = parseQuery(new URL(`https://cultifolio.com${href}`).searchParams);
      const { gone: _gone, ...read } = back;
      expect(read, v.id).toEqual(queryOfView(v));
      // At least one filter, and every tick one the page offers (parseQuery leaves out a tick it does not know).
      expect(FACET_KEYS.some((k) => queryOfView(v)[k].length) || queryOfView(v).r.length, v.id).toBeTruthy();
    }
    expect(new Set(READY_VIEWS.map((v) => v.id)).size).toBe(READY_VIEWS.length);
  });
});

describe('r250a 2: /views', () => {
  beforeEach(() => { _forgetIndex(); resetRateLimits(); vi.spyOn(console, 'warn').mockImplementation(() => {}); });
  it('names each view as browse heads it, counts what it gives, and says what a filter cannot place', async () => {
    const { READY_VIEWS, queryOfView } = await views();
    const { load } = await import('../../src/routes/views/+page.server');
    const r = (await load(ev('/views', INDEX))) as { views: ViewRow[]; total: number };
    expect(r.total).toBe(5);
    const p = prepared(browseTableOf(INDEX));
    expect(r.views.map((v) => v.id)).toEqual(READY_VIEWS.map((v) => v.id));
    for (const [i, v] of READY_VIEWS.entries()) {
      const row = r.views[i], q = queryOfView(v);
      expect(row.held, v.id).toBe(true);
      expect((row as { name?: string }).name, v.id).toBe(v.name); // round 457: a short name, the rule under it
      expect(row.title, v.id).toBe(titleOf(p, q, METRIC));
      for (const k of FACET_KEYS) if (q[k].length) expect(row.title.toLowerCase(), `${v.id} ${k}`).toContain(facetFilterWords(k, q[k], METRIC)!.toLowerCase());
      expect(row.n, v.id).toBe(runQuery(p, q).total);
    }
    // The cold succulents: Opuntia fragilis alone (−31.5 °C); Lithops, a succulent with no record low, is not counted, and said.
    const cold = r.views.find((v) => v.id === 'arid-record-low-20')!;
    expect(cold.n).toBe(1);
    expect(cold.unplaced).toEqual([{ key: 'cold', n: 1 }]);
    expect(r.views.find((v) => v.id === 'under-100-mm')!.n).toBe(1);
    expect(r.views.find((v) => v.id === 'carnivorous')!.n).toBe(1);
    // Round 251: a species in no care group is an answer, not a figure missing: the group says nothing not counted.
    expect(r.views.find((v) => v.id === 'carnivorous')!.unplaced).toEqual([]);
    expect(r.views.find((v) => v.id === 'arid-little-rain')!.n).toBe(1);
    // Galanthus: a geophyte of wet winters, its origin given here as the Cape Provinces.
    expect(r.views.find((v) => v.id === 'geophyte-cape-wet-winters')!.n).toBe(1);
    expect(r.views.find((v) => v.id === 'little-rain-fog')!.n).toBe(1);
  });
  it('a view whose filter the index does not hold says so and counts nothing', async () => {
    const { load } = await import('../../src/routes/views/+page.server');
    // An index written before the care groups and the coldest month's night (round 202): no such columns.
    const old = INDEX.map(({ group: _g, night: _n, life: _l, ...x }) => x as IndexEntry);
    const r = (await load(ev('/views', old))) as { views: ViewRow[] };
    for (const id of ['arid-record-low-20', 'geophyte-cape-wet-winters', 'cold-nights', 'arid-little-rain', 'carnivorous']) {
      const row = r.views.find((v) => v.id === id)!;
      expect(row.held, id).toBe(false);
      expect(row.n, id).toBeNull();
    }
    expect(r.views.find((v) => v.id === 'under-100-mm')!.held).toBe(true);
  });
});

describe('r250a 3: a species at random', () => {
  beforeEach(() => { _forgetIndex(); resetRateLimits(); vi.spyOn(console, 'warn').mockImplementation(() => {}); });
  it('a redirect to a species of the index, kept by no cache, and every species drawn', async () => {
    const { GET } = await import('../../src/routes/random/+server');
    const seen = new Set<string>();
    for (let k = 0; k < 200; k++) {
      const res = await GET(ev('/random', INDEX));
      expect(res.status).toBe(302);
      expect(res.headers.get('cache-control')).toBe('no-store');
      seen.add(res.headers.get('location')!);
    }
    expect([...seen].sort()).toEqual(INDEX.filter((x) => x.climate === 'ok').map((x) => `/species/${x.slug}`).sort());
  });
});
void EMPTY;
