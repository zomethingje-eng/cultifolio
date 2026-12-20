/**
 * Round 313 (D54, D57): the renamed regions on the server, over a corpus read through its files (r87c's harness), whose
 * index was made before the round, so it holds the former names ("Turkey", "Yugoslavia"), and one made after.
 *
 * 1. Each of the fourteen old addresses answers 301 to the region's own, its query kept; /region/panama answers 200.
 * 2. A region page counts the species an older index lists under its former name, and says its 2001 name.
 * 3. The search box: "Turkey" and "Yugoslavia" offer the region, shown under its name now.
 * 4. The sitemap names the new addresses and none of the old.
 *
 * FAILS on main (8171b33d): /region/turkiye is a 404, and so is /region/turkey once the table is renamed.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { _forgetIndex, type IndexEntry } from '$lib/server/dossiers';
import { buildProducts } from '$dossier/products';
import { manifestPath, productPath, type Manifest } from '$dossier/manifest';
import { md5 } from '$dossier/md5';
import { slugify } from '$core/names';
import { resetRateLimits } from '$lib/server/sync';
import { browseTableOf } from '$lib/browse/table';
import { formerSlugs } from '$lib/browse/tdwg';
import { load as regionLoad } from '../../src/routes/region/[slug]/+page.server';
import { GET as suggestGet } from '../../src/routes/api/suggest/+server';
import { GET as sitemapGet } from '../../src/routes/sitemap.xml/+server';
import { GET as sitemapPartGet } from '../../src/routes/sitemap-[n].xml/+server';

const e = (k: number, name: string, origin: string[]): IndexEntry => ({ key: `k${k}`, gbif: 9000 + k, slug: slugify(name), name, family: 'Fagaceae', origin, photos: 0, climate: 'ok' }) as IndexEntry;
// An index of before the round (former names) beside one of after (Kew's): the server reads either.
const OLD: IndexEntry[] = [e(1, 'Quercus cerris', ['Turkey', 'Yugoslavia']), e(2, 'Quercus ithaburensis', ['Turkey']), e(3, 'Uapaca guineensis', ['Zaïre']), e(4, 'Swietenia humilis', ['Panama']), e(5, 'Acacia senegal', ['Sudan'])];
const NEW: IndexEntry[] = [e(1, 'Quercus cerris', ['Türkiye', 'NW. Balkan Pen.']), e(2, 'Quercus ithaburensis', ['Türkiye']), e(3, 'Uapaca guineensis', ['DR Congo']), e(4, 'Swietenia humilis', ['Panamá']), e(5, 'Acacia senegal', ['Sudan-South Sudan'])];

function bucket(m: Map<string, string>) {
  const obj = (k: string) => ({ text: async () => m.get(k)!, json: async () => JSON.parse(m.get(k)!), etag: `"${k}:${m.get(k)!.length}"`, body: m.get(k)! });
  return { m, get: async (k: string) => (m.has(k) ? obj(k) : null), head: async (k: string) => (m.has(k) ? { etag: `"${k}:${m.get(k)!.length}"` } : null) };
}
function corpus(idx: IndexEntry[]) {
  const p = buildProducts(idx, JSON.stringify(idx), () => new Map(), '2026-12-20T00:00:00Z');
  const m = new Map<string, string>([...[...p.files].map(([n, body]) => [productPath(p.manifest.files[n]), body] as [string, string]), ...[...p.stored].map(([h, b]) => [productPath(h), b] as [string, string])]);
  const manifest: Manifest = { ...p.manifest, files: { ...p.manifest.files } };
  const body = JSON.stringify(browseTableOf(idx));
  manifest.files['browse.json'] = md5(body);
  m.set(productPath(md5(body)), body);
  m.set(manifestPath(), JSON.stringify(manifest));
  const kv = () => { const s = new Map<string, string>(); return { get: async (k: string) => s.get(k) ?? null, put: async (k: string, v: string) => void s.set(k, v) }; };
  return { env: { STORE: bucket(m), QUEUE: kv() } } as unknown as App.Platform;
}
const noStatic = (async () => new Response('', { status: 404 })) as unknown as typeof fetch;
const ev = (platform: App.Platform, path: string, params: Record<string, string> = {}) => ({ params, platform, fetch: noStatic, url: new URL(`https://cultifolio.com${path}`), setHeaders: () => {}, getClientAddress: () => '192.0.2.9', locals: {}, cookies: { get: () => undefined }, request: new Request(`https://cultifolio.com${path}`) }) as never;
const settle = async <T,>(p: Promise<T> | T) => { try { return { ok: await p }; } catch (x) { const y = x as { status?: number; body?: { message?: string }; location?: string }; return { status: y.status, message: y.body?.message, location: y.location }; } };

beforeEach(() => { _forgetIndex(); resetRateLimits(); vi.spyOn(console, 'warn').mockImplementation(() => {}); vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => vi.restoreAllMocks());

describe('r313b 1: the fourteen old addresses', () => {
  it('each answers 301 to the region\'s own address, its query kept, one by one', async () => {
    const platform = corpus(OLD);
    expect(formerSlugs()).toHaveLength(14);
    for (const [old, r] of formerSlugs()) {
      expect([old, await settle(regionLoad(ev(platform, `/region/${old}`, { slug: old })))]).toEqual([old, { status: 301, message: undefined, location: `/region/${r.slug}` }]);
      expect([old, await settle(regionLoad(ev(platform, `/region/${old}?view=list`, { slug: old })))]).toEqual([old, { status: 301, message: undefined, location: `/region/${r.slug}?view=list` }]);
    }
    // In capitals too, as a region's own address is read.
    expect(await settle(regionLoad(ev(platform, '/region/Turkey', { slug: 'Turkey' })))).toMatchObject({ status: 301, location: '/region/turkiye' });
  });
  it('/region/panama is Panamá\'s own address and answers 200', async () => {
    const platform = corpus(OLD);
    const r = (await settle(regionLoad(ev(platform, '/region/panama', { slug: 'panama' })))).ok as Record<string, any>;
    expect(r.region).toMatchObject({ code: 'PAN', label: 'Panamá', name2001: null });
    expect(r.figures.total).toBe(1);
  });
});

describe("r313b 2: a renamed region's page", () => {
  for (const [when, idx] of [['an index of before the round', OLD], ['an index of after', NEW]] as const) {
    it(`counts its species from ${when}, and says its 2001 name`, async () => {
      const platform = corpus(idx);
      const t = (await settle(regionLoad(ev(platform, '/region/turkiye', { slug: 'turkiye' })))).ok as Record<string, any>;
      expect(t.region).toMatchObject({ code: 'TUR', label: 'Türkiye', name: 'Türkiye', name2001: 'Turkey' });
      expect(t.figures.total).toBe(2);
      expect(t.view.items.map((x: { name: string }) => x.name).sort()).toEqual(['Quercus cerris', 'Quercus ithaburensis']);
      const z = (await settle(regionLoad(ev(platform, '/region/dr-congo', { slug: 'dr-congo' })))).ok as Record<string, any>;
      expect(z.region).toMatchObject({ code: 'ZAI', label: 'DR Congo', name2001: 'Zaire' });
      expect(z.figures.total).toBe(1);
      const y = (await settle(regionLoad(ev(platform, '/region/nw-balkan-pen', { slug: 'nw-balkan-pen' })))).ok as Record<string, any>;
      expect(y.region).toMatchObject({ code: 'YUG', label: 'NW. Balkan Pen.', name2001: 'Yugoslavia' });
      expect(y.figures.total).toBe(1);
    });
  }
});

describe('r313b 3: the search box', () => {
  it('"Turkey", "Yugoslavia" and "Zaire" offer the region, under its name now; "Sudan" the country and the region as one row', async () => {
    const platform = corpus(OLD);
    const rows = async (q: string) => ((await (await suggestGet(ev(platform, `/api/suggest?q=${encodeURIComponent(q)}`))).json()) as { rows: Array<{ kind: string; label: string; href?: string }> }).rows.filter((x) => x.kind === 'region' || x.kind === 'country');
    expect((await rows('Turkey')).map((x) => x.label)).toContain('Türkiye');
    expect((await rows('Yugoslavia')).map((x) => x.label)).toEqual(['NW. Balkan Pen.']);
    expect((await rows('Zaire')).map((x) => x.label)).toEqual(['DR Congo']);
    for (const q of ['Turkey', 'Yugoslavia', 'Zaire']) for (const x of await rows(q)) expect([q, x.label]).not.toEqual([q, expect.stringMatching(/Turkey|Yugoslavia|Zaire/)]);
    const sudan = (await rows('Sudan')).map((x) => `${x.kind} ${x.label}`);
    // The country Sudan's preset is the one region SUD, so the two are one row, the region's page (suggest.ts's twin rule).
    expect(sudan).toEqual(['region Sudan-South Sudan']);
  });
});

describe('r313b 4: the sitemap', () => {
  it('names the renamed regions by their new addresses and none of the old', async () => {
    const platform = corpus(OLD);
    const idx = await (await sitemapGet(ev(platform, '/sitemap.xml'))).text();
    const last = Math.max(...[...idx.matchAll(/<loc>[^<]*sitemap-[0-9a-f]+-(\d+)\.xml<\/loc>/g)].map((x) => Number(x[1])));
    const part = await (await sitemapPartGet(ev(platform, `/sitemap-${last}.xml`, { n: String(last) }))).text();
    for (const u of ['/region/turkiye', '/region/nw-balkan-pen', '/region/dr-congo', '/region/panama']) expect(part).toContain(`<loc>https://cultifolio.com${u}</loc>`);
    for (const [old] of formerSlugs()) expect([old, part.includes(`/region/${old}<`)]).toEqual([old, false]);
  });
});
