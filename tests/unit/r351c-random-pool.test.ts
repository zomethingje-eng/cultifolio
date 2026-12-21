/**
 * Round 351 (Design's hand-off of 21 December 2026, item 4; reviewer reply 70). Proves, on an index made here:
 *
 * 1. /random draws every species with a photograph and a habitat climate, counted in cultivation or not, and never one
 *    that lacks either.
 * 2. /views states the number of species /random draws from: the same list, counted.
 * 3. An index written before the column: drawn from whole, and /views gives no pool (the page then says the whole count).
 *    The case is a daily run's index put back under the live code (reviewer reply 71): both still agree.
 * 4. The front page's starter tiles take only a species with a counted observation in cultivation, even where a door has
 *    fewer than its seven.
 *
 * On 0cf57ee5: 1 and 2 FAILED (any species drawn; no pool), 4 FAILED (an uncounted species among a door's tiles).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { slugify } from '$core/names';
import { browseTableOf, randomPool } from '$lib/browse/table';
import { startersOf } from '$dossier/starters';
import { _forgetIndex, type IndexEntry } from '$lib/server/dossiers';
import { resetRateLimits } from '$lib/server/sync';

const e = (k: number, name: string, o: Partial<IndexEntry> = {}): IndexEntry => ({ key: `k${k}`, gbif: 9000 + k, slug: slugify(name), name, family: 'Cactaceae', origin: ['Mexico Central'], photos: 3, open: 1, thumb: `t${k}`, climate: 'ok', changed: 20765, ...o }) as IndexEntry;
const INDEX: IndexEntry[] = [
  e(1, 'Mammillaria una', { grown: 40 }),
  e(2, 'Mammillaria altera'), // not counted in cultivation: drawn all the same
  e(3, 'Mammillaria sine', { grown: 90, photos: 0, thumb: undefined }),
  e(4, 'Mammillaria nullius', { grown: 90, climate: 'none' }),
  e(5, 'Mammillaria pendens', { climate: 'pending' })
];
const POOL = ['/species/mammillaria-altera', '/species/mammillaria-una'];
const kv = () => { const m = new Map<string, string>(); return { get: async (k: string) => m.get(k) ?? null, put: async (k: string, v: string) => void m.set(k, v) }; };
const platform = { env: { STORE: { get: async () => ({ text: async () => JSON.stringify(INDEX), json: async () => INDEX, etag: '"r351"' }), head: async () => ({ etag: '"r351"' }) }, RL: kv() } };
const ev = (path: string) => ({ params: {}, platform, fetch: (async () => new Response('', { status: 404 })) as unknown as typeof fetch, url: new URL(`https://cultifolio.com${path}`), setHeaders: () => {}, getClientAddress: () => '203.0.113.9', cookies: { get: () => undefined }, request: new Request(`https://cultifolio.com${path}`), locals: {} }) as never;

beforeEach(() => { _forgetIndex(); resetRateLimits(); vi.spyOn(console, 'warn').mockImplementation(() => {}); });

describe('r351c: the species at random, and the starter tiles', () => {
  it('1: every species with a photograph and a habitat climate is drawn, and no other', async () => {
    const { GET } = await import('../../src/routes/random/+server');
    const seen = new Set<string>();
    for (let k = 0; k < 120; k++) seen.add((await GET(ev('/random'))).headers.get('location')!);
    expect([...seen].sort()).toEqual(POOL);
  });
  it('2: /views counts the list /random draws from', async () => {
    const { load } = await import('../../src/routes/views/+page.server');
    const r = (await load(ev('/views'))) as { pool: number | null; total: number };
    expect(r.pool).toBe(randomPool(browseTableOf(INDEX))!.length);
    expect(r.pool).toBe(POOL.length);
    expect(r.total).toBe(5);
  });
  it('3: an index put back, with no such column: every species is drawn, /views gives the whole count, and the page words follow', async () => {
    const { ph: _ph, ...old } = browseTableOf(INDEX);
    expect(randomPool(old)).toBeNull();
    const load = await import('$lib/browse/load.server');
    const spy = vi.spyOn(load, 'browseOf').mockResolvedValue((await import('$lib/browse/engine')).prepared(old));
    try {
      const { GET } = await import('../../src/routes/random/+server');
      const seen = new Set<string>();
      for (let k = 0; k < 200; k++) seen.add((await GET(ev('/random'))).headers.get('location')!);
      expect([...seen].sort()).toEqual(INDEX.map((x) => `/species/${x.slug}`).sort());
      const r = (await (await import('../../src/routes/views/+page.server')).load(ev('/views'))) as { pool: number | null; total: number };
      expect(r.pool).toBeNull();
      expect(r.total).toBe(seen.size);
    } finally { spy.mockRestore(); }
  });
  it('4: no starter tile without a counted observation in cultivation', () => {
    expect(startersOf(INDEX).find((d) => d.label === 'Cacti')!.picks.map((p) => p.name)).toEqual(['Mammillaria nullius', 'Mammillaria una']);
  });
});
