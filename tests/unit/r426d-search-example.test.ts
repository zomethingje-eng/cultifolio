/**
 * Round 426, the part on search and the example collection (an outside review). Proves:
 *
 * 1. One plural finds what its singular finds, in the singular's order, with a name that holds the plural itself among them,
 *    through the key files as through the whole index; a scientific name or a place typed whole is never read as a plural.
 * 2. "blueberries" is never said back as "blueberr".
 * 3. A genus is offered for the everyday word that ends most of its pages' headlines, and for no other word.
 * 4. "Dragon fruit": of one genus's species that hold a name, the one far more grown first, though its page shows six others.
 * 5. The example is kept dry where it says it is, whatever the day of the year it is opened; no note names a unit; "jade" is there.
 * 6. My plants' orders are named for what they do, and the example's import says where the plants go.
 *
 * On ba8b8312 (round 425) every test fails.
 */
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { _forgetIndex, type IndexEntry } from '$lib/server/dossiers';
import { buildProducts } from '$dossier/products';
import { manifestPath, productPath } from '$dossier/manifest';
import { prepare, search, shorterReadings, singulars } from '$core/search';
import { resetRateLimits } from '$lib/server/sync';
import { gbifPage } from '$core/page-id';
import { prepared } from '$lib/browse/engine';
import { browseTableOf } from '$lib/browse/table';
import { suggest, GENUS_WORD } from '$lib/browse/suggest';
import { sampleRecords } from '$lib/ui/grow/demo-seed';
import { GET as searchGet } from '../../src/routes/api/search/+server';
import { synthIndex, reseed } from './helpers/corpus-synth';

reseed(426);
let n = 0;
const page = (name: string, family: string, common: string | null, o: Partial<IndexEntry> = {}): IndexEntry => {
  n++;
  return { key: gbifPage(9_426_000 + n), gbif: 9_426_000 + n, slug: name.toLowerCase().replace(/ /g, '-'), name, family, origin: ['Alps'], photos: 10, open: 3, climate: 'ok', ...(common ? { common } : {}), ...o } as IndexEntry;
};
const OWN: IndexEntry[] = [
  page('Rosa canina', 'Rosaceae', 'Dog rose', { grown: 900 }), page('Rosa rugosa', 'Rosaceae', 'Rugosa rose', { grown: 12000 }),
  page('Rosa gallica', 'Rosaceae', 'French rose', { grown: 300 }), page('Rosa moschata', 'Rosaceae', 'Musk rose', { grown: 100 }),
  page('Rosa arvensis', 'Rosaceae', 'Field rose', { grown: 60 }),
  page('Rosa mollis', 'Rosaceae', 'Soft downy-rose', { grown: 5, commons: ['Rose'] }),
  page('Echeveria multicaulis', 'Crassulaceae', 'Copper roses', { grown: 40 }),
  page('Fragaria vesca', 'Rosaceae', 'Wild strawberry', { grown: 700 }), page('Leucadendron modestum', 'Proteaceae', 'Rough-leaf strawberries'),
  page('Lilium candidum', 'Liliaceae', 'Madonna lily', { grown: 800 }), page('Anemone coronaria', 'Ranunculaceae', 'Lilies-of-the-field', { grown: 90 }),
  page('Iris germanica', 'Iridaceae', 'Bearded iris', { grown: 800 }), page('Corybas iridescens', 'Orchidaceae', null),
  page('Vaccinium corymbosum', 'Ericaceae', 'Highbush blueberry', { grown: 600 }),
  page('Echeveria elegans', 'Crassulaceae', 'Mexican snowball', { grown: 500 }), page('Clarkia unguiculata', 'Onagraceae', 'Elegan clarkia')
];
const IDX: IndexEntry[] = [...(synthIndex(300).idx as unknown as IndexEntry[]), ...OWN].sort((a, b) => a.name.localeCompare(b.name));
let built: ReturnType<typeof buildProducts>;
beforeAll(() => { built = buildProducts(IDX, JSON.stringify(IDX, null, 1), () => new Map(), '2026-12-27T00:00:00Z'); }, 240_000);
beforeEach(() => { _forgetIndex(); resetRateLimits(); vi.spyOn(console, 'warn').mockImplementation(() => {}); vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => vi.restoreAllMocks());

function platform(kind: 'files' | 'whole') {
  const m = new Map<string, string>();
  if (kind === 'whole') m.set('s/v3/index.json', JSON.stringify(IDX));
  else {
    m.set(manifestPath(), JSON.stringify(built.manifest));
    for (const [nm, body] of built.files) m.set(productPath(built.manifest.files[nm]), body);
    for (const [h, body] of built.stored) m.set(productPath(h), body);
  }
  const obj = (k: string) => ({ text: async () => m.get(k)!, json: async () => JSON.parse(m.get(k)!), etag: `"${k}:${m.get(k)!.length}"`, body: m.get(k)! });
  return { env: { STORE: { get: async (k: string) => (m.has(k) ? obj(k) : null), head: async (k: string) => (m.has(k) ? { etag: obj(k).etag } : null) } } } as unknown as App.Platform;
}
async function ask(kind: 'files' | 'whole', q: string) {
  resetRateLimits();
  _forgetIndex();
  const url = new URL(`https://cultifolio.com/api/search?q=${encodeURIComponent(q)}&n=100&shape=2`);
  const r = await searchGet({ params: {}, platform: platform(kind), fetch: (async () => new Response('', { status: 404 })) as unknown as typeof fetch, url, request: new Request(url), getClientAddress: () => '192.0.2.42', setHeaders: () => {} } as never);
  return ((await r.json()) as { hits: IndexEntry[] }).hits.map((h) => h.name);
}
const src = (p: string) => readFileSync(p, 'utf8');

describe('r426d: search', () => {
  it('1: a plural is its singular, in the singular\'s order, through the key files too', async () => {
    const p = prepare(IDX);
    for (const [many, one, own] of [['roses', 'rose', 'Echeveria multicaulis'], ['strawberries', 'strawberry', 'Leucadendron modestum'], ['lilies', 'lily', 'Anemone coronaria'], ['irises', 'iris', null], ['blueberries', 'blueberry', null]] as const) {
      const a = search(p, many).map((h) => h.name), b = search(p, one).map((h) => h.name);
      expect(a.filter((x) => b.includes(x)), many).toEqual(b);
      expect(a[0], many).toBe(b[0]);
      if (own) expect(a, many).toContain(own);
      expect(a, many).not.toContain('Corybas iridescens');
      expect(await ask('files', many), many).toEqual(await ask('whole', many));
      expect(await ask('files', many), many).toEqual(a);
    }
  });
  it('1b: a scientific name typed whole is no plural', () => {
    const hits = search(prepare(IDX), 'elegans').map((h) => h.name);
    expect(hits).toContain('Echeveria elegans');
    expect(hits).not.toContain('Clarkia unguiculata'); // "Elegan clarkia"
    expect(singulars('irises')).toEqual(['irise', 'iris']); // the first the reference holds is read
    expect(singulars('cactus')).toEqual([]);
  });
  it('2: a plural is shortened to a word, not to letters', () => {
    expect(shorterReadings('blueberries')[0]).toBe('blueberry');
  });
  it('3: a genus is offered for the word that ends most of its headlines', () => {
    const P = prepared(browseTableOf(IDX as never));
    const genera = (q: string) => suggest(P, q).filter((r) => r.kind === 'genus').map((r) => `${r.label} | ${r.sub}`);
    expect(genera('rose')[0]).toBe('Rosa | genus · Rosaceae · 6 species, 6 of them named “… rose”');
    expect(genera('roses')[0]).toBe('Rosa | genus · Rosaceae · 6 species, 6 of them named “… rose”');
    expect(genera('strawberry')).toEqual([]); // one species is no rule
    expect(genera('dog rose')).toEqual([]);
    expect([GENUS_WORD.least, GENUS_WORD.share, GENUS_WORD.ofWord, GENUS_WORD.rows]).toEqual([5, 0.5, 0.15, 3]); // as /about/how says them
  });
  it('4: of the species of one genus that hold a name, one far more grown goes first though its page shows six others', () => {
    const six = ['night-blooming cereus', 'strawberry-pear', 'belle-of-the-night', 'red pitaya', 'queen-of-the-night', 'moonlight cactus'];
    const p = prepare([
      page('Selenicereus costaricensis', 'Cactaceae', null, { grown: 100, commons: ['dragon fruit'] }),
      page('Selenicereus undatus', 'Cactaceae', 'Nightblooming Cactus', { grown: 5847, commons: six, spellings: ['dragon fruit'] }), // searched, not shown
    ]);
    expect(search(p, 'dragon fruit').map((h) => h.name)).toEqual(['Selenicereus undatus', 'Selenicereus costaricensis']);
  });
});

describe('r426d: the example collection', () => {
  it('5: kept dry where it says so, on every day it may be opened', () => {
    const from = Date.UTC(2026, 11, 27, 12);
    for (let d = 0; d < 366; d++) {
      const { recs, events } = sampleRecords({ mode: 'year' } as never, from + d * 86_400_000);
      const at = new Map(recs.filter((r) => r.kind === 'location').map((r) => [r.id, r.fields as { name: string; parentId?: string; dryMonths?: number[] }]));
      const dry = (id: string | null | undefined): number[] => { const l = id ? at.get(id) : undefined; return l ? l.dryMonths ?? dry(l.parentId) : []; };
      const plants = recs.filter((r) => r.kind === 'accession').map((r) => r.fields as { id: string; locationId: string });
      const kept = plants.filter((a) => dry(a.locationId).length);
      expect(new Set(kept.map((a) => at.get(a.locationId)!.name))).toEqual(new Set(['Bench 1']));
      for (const a of kept) for (const e of events) if (e.acc === a.id && e.t === 'water') expect(dry(a.locationId), `day ${d}, watered ${e.d}`).not.toContain(Number(e.d.slice(5, 7)));
      for (const a of plants) expect(events.filter((e) => e.acc === a.id && e.t === 'water').length, 'no plant loses its waterings').toBeLessThanOrEqual(4);
    }
  });
  it('5b: no note names a unit, and the Crassula ovata is known by its everyday name', () => {
    const { recs, events } = sampleRecords({ mode: 'year' } as never, Date.UTC(2026, 11, 27, 12));
    for (const e of events) expect(e.note ?? '').not.toMatch(/\d\s*(?:mm|cm|in)\b/);
    expect(recs.find((r) => r.kind === 'accession' && String(r.fields.taxonName).startsWith('Crassula ovata'))?.fields.knownAs).toBe('Jade plant');
  });
  it('6: the orders by their names, the import\'s warning, and a space between two sentences', () => {
    expect(src('src/routes/plants/+page.svelte')).toContain('<option value="number">Highest number</option>');
    expect(src('src/routes/about/formats/+page.svelte')).toContain("My plants' Highest number reads");
    const bar = src('src/lib/ui/grow/DemoBar.svelte');
    expect(bar).toContain('Plants imported here would go into the example, and be deleted with it when you leave.');
    expect(bar).toContain('{\' \'}<span class="demoown">Your own collection');
  });
});
