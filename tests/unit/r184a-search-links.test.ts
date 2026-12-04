/**
 * Round 184 (docs/REVIEW-ROUND-184.md; the review hand-off's round 68, its search, links and offline half).
 *
 * - 68.2: a place spelt as typed comes before a genus that only begins with its letters, and no genus is guessed for it
 *   ("Tibet" opened Tibetiodes, "California" Salicornia, "Tasmania" Tasmannia: Enter takes the first row).
 * - 68.27: a genus spelt as typed is the only taxon read, so "aloe madagascar" has its row (Aloe and Aloestrela, and
 *   Euphorbia and Euphorbiaceae, made it two and the row was dropped).
 * - 68.28: everyday names, USA, US, UK, Britain, Canaries; "usa" no longer begins "Usak".
 * - 68.38: a genus with a country and with a region of the same name and count is one row.
 * - 68.2, the species group: a place spelt as typed is not retried as a genus a letter or two off ("Atacama" answered
 *   "Showing results for Atalaya").
 * - 68.9: a cultivar typed without quotes is answered as "monstera albo" is, the genus held and no species guessed
 *   ("echeveria perle von nurnberg" answered Echeveria perezcalixii by a similar spelling); a one-word slip in an epithet
 *   keeps its similar spellings.
 *
 * On ac7a199: FAILED ("atacama" answered Atalaya; "echeveria perle von nurnberg" answered Echeveria perezcalixii; "tibet" put Tibetiodes first; "aloe madagascar" gave no row; "usa" gave Usak and "uk" nothing; two
 * "Conophytum native to Namibia" rows).
 */
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { _forgetIndex } from '$lib/server/dossiers';
import { buildProducts } from '$dossier/products';
import { manifestPath, productPath } from '$dossier/manifest';
import { resetRateLimits } from '$lib/server/sync';
import { GET } from '../../src/routes/api/search/+server';
import { prepared } from '$lib/browse/engine';
import { browseTableOf } from '$lib/browse/table';
import { suggest, EVERYDAY } from '$lib/browse/suggest';

type E = { key: string; gbif?: number; slug: string; name: string; family?: string; origin: string[]; climate: string };
const e = (key: string, name: string, origin: string[], family = 'Aizoaceae'): E => ({ key, slug: name.toLowerCase().replace(/ /g, '-'), name, family, origin, climate: 'ok', gbif: Number(key.slice(1)) });
const INDEX: E[] = [
  e('k1', 'Tibetiodes a', ['Tibet'], 'Asteraceae'), e('k2', 'Tibetiodes b', ['Tibet'], 'Asteraceae'),
  e('k3', 'Rheum tibeticum', ['Tibet'], 'Polygonaceae'),
  e('k4', 'Salicornia a', ['California'], 'Amaranthaceae'), e('k5', 'Salicornia b', ['California'], 'Amaranthaceae'),
  e('k6', 'Dudleya a', ['California'], 'Crassulaceae'),
  e('k7', 'Aloe a', ['Madagascar'], 'Asphodelaceae'), e('k8', 'Aloe b', ['Madagascar'], 'Asphodelaceae'), e('k9', 'Aloe c', ['Cape Provinces'], 'Asphodelaceae'),
  e('k10', 'Aloestrela a', ['Madagascar'], 'Asphodelaceae'), e('k11', 'Aloestrela b', ['Madagascar'], 'Asphodelaceae'),
  e('k12', 'Euphorbia a', ['Madagascar'], 'Euphorbiaceae'), e('k13', 'Euphorbia b', ['Madagascar'], 'Euphorbiaceae'),
  e('k14', 'Conophytum a', ['Namibia'], 'Aizoaceae'), e('k15', 'Conophytum b', ['Namibia'], 'Aizoaceae'),
  e('k16', 'Taxus a', ['Great Britain'], 'Taxaceae'), e('k17', 'Echium a', ['Canary Is.'], 'Boraginaceae'),
  e('k18', 'Echium b', ['Canary Is.'], 'Boraginaceae'), e('k19', 'Usakia a', ['Turkey'], 'Apiaceae')
];
const P = prepared(browseTableOf(INDEX as never));
const s = (q: string) => suggest(P, q);

describe('68.2: a place spelt as typed comes first', () => {
  it('"tibet": the place, then the genus that only begins so; "california": no guessed genus', () => {
    const t = s('tibet');
    expect(t[0].kind).toMatch(/region|country/);
    expect(t[0].label).toMatch(/Tibet/);
    const g = t.findIndex((x) => x.label === 'Tibetiodes');
    if (g >= 0) expect(g).toBeGreaterThan(0);
    const c = s('california');
    expect(c[0].label).toMatch(/California/);
    expect(c.map((x) => x.label)).not.toContain('Salicornia');
  });
  it('a genus spelt as typed stays first', () => {
    expect(s('aloe')[0]).toMatchObject({ kind: 'genus', label: 'Aloe' });
  });
});

describe('68.27: a genus spelt as typed with a place', () => {
  it('"aloe madagascar", "madagascar aloe" and "euphorbia madagascar" each have their row', () => {
    expect(s('aloe madagascar')[0]).toMatchObject({ kind: 'combined', label: 'Aloe native to Madagascar', n: 2 });
    expect(s('madagascar aloe')[0]).toMatchObject({ kind: 'combined', label: 'Aloe native to Madagascar' });
    expect(s('euphorbia madagascar')[0]).toMatchObject({ kind: 'combined', label: 'Euphorbia native to Madagascar' });
  });
});

describe('68.28: everyday names', () => {
  it('USA and US open the United States, UK and Britain the United Kingdom, Canaries the Canary Islands; "usa" is never Usak', () => {
    expect(EVERYDAY.usa.country).toBe('US');
    expect(s('usa').map((x) => x.label).join(' ')).not.toMatch(/Usak/);
    expect(s('usa')[0]?.label ?? '').toMatch(/United States|California/);
    expect(s('us')[0]?.label ?? '').toMatch(/United States|California/);
    expect(s('uk')[0]?.label ?? '').toMatch(/United Kingdom|Great Britain/);
    expect(s('britain')[0]?.label ?? '').toMatch(/United Kingdom|Great Britain/);
    expect(s('canaries')[0]?.label ?? '').toMatch(/Canar/);
  });
});

describe('68.38: one row where a country and a region give the same', () => {
  it('"conophytum namibia" is one row', () => {
    const rows = s('conophytum namibia').filter((x) => x.kind === 'combined');
    expect(new Set(rows.map((x) => x.label)).size).toBe(rows.length);
    expect(rows.filter((x) => x.n === 2 && /Namibia/.test(x.label))).toHaveLength(1);
  });
});

let k = 8_400_000;
const X = (name: string, origin: string[]) => ({ key: k++, slug: name.toLowerCase().replace(/[^a-z]+/g, '-'), name, origin, open: 1, photos: 1, climate: 'ok' });
const IDX = [
  X('Atalaya hemiglauca', ['Queensland']), X('Atalaya salicifolia', ['Queensland']), X('Copiapoa cinerea', ['Chile North']),
  X('Echeveria elegans', ['Mexico Central']), X('Echeveria perezcalixii', ['Mexico Central']), X('Echeveria lilacina', ['Mexico Central']),
  X('Lithops lesliei', ['Northern Provinces'])
].sort((a, b) => a.name.localeCompare(b.name));
let platform: App.Platform;
const kv = () => { const m = new Map<string, string>(); return { get: async (x: string) => m.get(x) ?? null, put: async (x: string, v: string) => void m.set(x, v) }; };
const obj = (body: string, etag: string) => ({ text: async () => body, json: async () => JSON.parse(body), etag });
const store = (blobs: Map<string, string>) => ({ get: async (x: string) => (blobs.has(x) ? obj(blobs.get(x)!, `"${x}"`) : null), head: async (x: string) => (blobs.has(x) ? { etag: `"${x}"` } : null) });
beforeAll(() => {
  _forgetIndex();
  const { manifest, files, stored } = buildProducts(IDX as never, JSON.stringify(IDX), () => new Map());
  const blobs = new Map<string, string>([[manifestPath(), JSON.stringify(manifest)]]);
  for (const [name, body] of files) blobs.set(productPath(manifest.files[name]), body);
  for (const [h, body] of stored) blobs.set(productPath(h), body);
  platform = { env: { QUEUE: kv(), STORE: store(blobs) } } as unknown as App.Platform;
}, 60_000);
beforeEach(() => { resetRateLimits(); _forgetIndex(); });
const noStatic = (async () => new Response('', { status: 404 })) as typeof fetch;
async function ask(raw: string) {
  const r = await GET({ url: new URL(`http://x/api/search?n=6&shape=2&q=${encodeURIComponent(raw)}`), platform, fetch: noStatic, getClientAddress: () => '1.2.3.4' } as never);
  const body = (await r.json()) as { hits: Array<{ name: string }>; relaxed?: { query: string }; held?: { genus: string } };
  return { names: body.hits.map((x) => x.name), relaxed: body.relaxed?.query ?? null, held: body.held?.genus ?? null };
}

describe('the species group', () => {
  it('68.2: "atacama" is a place, never read as Atalaya', async () => {
    const a = await ask('atacama');
    expect(a.relaxed ?? '').not.toMatch(/Atalaya/i);
    expect(a.names.join(' ')).not.toMatch(/Atalaya/);
  });
  it('68.9: "echeveria perle von nurnberg" holds the genus and guesses no species', async () => {
    const e = await ask('echeveria perle von nurnberg');
    expect(e.names).toEqual([]);
    expect(e.held).toBe('Echeveria');
  });
  it('68.9: a one-word slip in an epithet keeps its similar spelling', async () => {
    expect((await ask('lithops lesleii')).names).toContain('Lithops lesliei');
  });
});
