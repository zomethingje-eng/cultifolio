/**
 * Round 396 (the outside reviews of 24 December 2026: C 10, A 13, B 16). The search and the names people type:
 *
 * 1. an everyday name typed closed up, or in parts where the name is one word, is that name ("snakeplant", "fox glove"),
 *    and the species most recorded in cultivation under it comes first;
 * 2. a similar spelling is ordered as the name meant is: "spidr plant" is the spider plant, and never a species another
 *    source also calls so;
 * 3. a page headed "Common lilac" is the lilac; "Japanese tree lilac" is not;
 * 4. the key files answer as the whole index does, with no key of their own for it, and "peace lilly" is not said as "Peuce lilly".
 * 5. /species/snake-plant is not found as the everyday name of a species here, and says which; a name no species has is not.
 * On af98cffc FAILED by the same queries over the live corpus: Nassauvia serpens, Chlorophytum krookianum and Melia
 * azedarach first, Dalea leporina for "fox glove", and "Peuce lilly" said (docs/REVIEW-ROUND-396.md holds the table).
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { prepare, search, closedName, holdsTheName } from '$core/search';
import { _forgetIndex, type IndexEntry } from '$lib/server/dossiers';
import { buildProducts } from '$dossier/products';
import { manifestPath, productPath } from '$dossier/manifest';
import { resetRateLimits } from '$lib/server/sync';
import { gbifPage } from '$core/page-id';
import { load as speciesLoad } from '../../src/routes/species/[slug]/+page.server';
import { GET as searchGet } from '../../src/routes/api/search/+server';
import { synthIndex, reseed } from './helpers/corpus-synth';

reseed(396);
let n = 0;
const sp = (name: string, family: string, grown: number, common?: string, ...commons: string[]): IndexEntry => {
  n++;
  return { key: gbifPage(9_100_000 + n), gbif: 9_100_000 + n, slug: name.toLowerCase().replace(/[^a-z]+/g, '-'), name, family, origin: ['Mexico Central'], photos: 10, open: 3, climate: 'ok', grown, ...(common ? { common } : {}), ...(commons.length ? { commons } : {}) } as IndexEntry;
};
const OWN: IndexEntry[] = [
  sp('Dracaena trifasciata', 'Asparagaceae', 28506, 'Snake plant', "Mother-in-law's-tongue"),
  sp('Nassauvia serpens', 'Asteraceae', 1, 'Snakeplant'),
  sp('Chlorophytum comosum', 'Asparagaceae', 17428, 'Spider plant', 'Ribbon plant'),
  sp('Chlorophytum krookianum', 'Asparagaceae', 8, 'Giant Chlorophytum', 'Spider plant'),
  sp('Cleome houtteana', 'Cleomaceae', 5328, 'Pink queen', 'Spiderplant'),
  sp('Spathiphyllum wallisii', 'Araceae', 14115, 'Peace lily'),
  sp('Peucedanum officinale', 'Apiaceae', 90, "Hog's fennel"),
  sp('Peuce lanceolata', 'Pinaceae', 3),
  sp('Digitalis purpurea', 'Plantaginaceae', 6406, 'Common Foxglove', 'Foxglove'),
  sp('Dalea leporina', 'Fabaceae', 11, 'Foxtail dalea'),
  sp('Syringa vulgaris', 'Oleaceae', 31762, 'Common Lilac'),
  sp('Syringa reticulata', 'Oleaceae', 40000, 'Japanese tree lilac'),
  sp('Melia azedarach', 'Meliaceae', 11272, 'Lilac', 'Chinaberry'),
  sp('Schlumbergera truncata', 'Cactaceae', 6802, 'False Christmas cactus', 'Thanksgiving cactus'),
  sp('Cylindropuntia leptocaulis', 'Cactaceae', 383, 'Tasajillo', 'Christmas cactus'),
  sp('Pachira aquatica', 'Malvaceae', 4098, 'Guiana-chestnut', 'Malabar chestnut', 'Money tree'),
  sp('Pachira glabra', 'Malvaceae', 1453, 'French-peanut', 'Moneytree'),
  sp('Kalanchoe pinnata', 'Crassulaceae', 2768, 'Cathedral bells', 'Air plant'),
  sp('Tillandsia stricta', 'Bromeliaceae', 106, 'Upright airplant'),
  sp('Tillandsia fasciculata', 'Bromeliaceae', 172, 'Giant Airplant'),
  sp('Tillandsia imperialis', 'Bromeliaceae', 69, 'Imperial airplant'),
  sp('Hypericum perforatum', 'Hypericaceae', 627, "Common St. John's wort"),
  sp('Mammillaria elongata', 'Cactaceae', 900, 'Ladyfinger cactus')
];
const P = prepare(OWN);
const first = (q: string) => search(P, q)[0]?.name;

describe('r396a 1: a name closed up, or spaced otherwise', () => {
  it('finds the species most grown under it', () => {
    for (const q of ['snakeplant', 'Snake plant', 'snake-plant']) expect(first(q), q).toBe('Dracaena trifasciata');
    expect(first('spiderplant')).toBe('Chlorophytum comosum');
    expect(first('fox glove')).toBe('Digitalis purpurea');
    expect(first('peacelily')).toBe('Spathiphyllum wallisii');
    expect(first('stjohnswort')).toBe('Hypericum perforatum');
    for (const q of ['christmas cactus', 'christmascactus']) expect(first(q), q).toBe('Schlumbergera truncata');
  });
  it('a name spelt as typed comes before the same name spaced otherwise, where its species is grown as much', () => {
    expect(first('money tree')).toBe('Pachira aquatica');
  });
  it('is not taken from a genus whose headlines end with the word typed: "airplant" is a Tillandsia', () => {
    expect(first('airplant')).toMatch(/^Tillandsia /);
    expect(first('air plant')).toBe('Kalanchoe pinnata');
  });
  it('is the whole name and the whole query, never a part, and never of a few letters', () => {
    expect(closedName(['snake', 'plant'], ['snakeplant'])).toBe(true);
    expect(closedName(['snakeplant'], ['snake', 'plant'])).toBe(true);
    expect(closedName(['snake', 'plant'], ['snakepl'])).toBe(false);
    expect(closedName(['sea', 'ox'], ['seaox'])).toBe(false);
    expect(search(P, 'snakep').map((h) => h.name)).not.toContain('Dracaena trifasciata');
  });
});

describe('r396a 2: a similar spelling, in the order of the name meant', () => {
  it('spidr plant, peace lilly, mamillaria elongata', () => {
    expect(first('spidr plant')).toBe('Chlorophytum comosum');
    expect(first('peace lilly')).toBe('Spathiphyllum wallisii');
    expect(first('mamillaria elongata')).toBe('Mammillaria elongata');
  });
});

describe('r396a 3: a page headed "Common" and the name', () => {
  it('lilac is Syringa vulgaris, though Melia azedarach is headed so and S. reticulata is grown more', () => {
    expect(first('lilac')).toBe('Syringa vulgaris');
    expect(holdsTheName('lilac', OWN.find((x) => x.name === 'Syringa vulgaris')!)).toBe(true);
    expect(holdsTheName('lilac', OWN.find((x) => x.name === 'Syringa reticulata')!)).toBe(false);
  });
});

describe('r396a 4: from the key files', () => {
  const IDX: IndexEntry[] = [...(synthIndex(600).idx as unknown as IndexEntry[]), ...OWN];
  let built: ReturnType<typeof buildProducts>;
  beforeAll(() => { built = buildProducts(IDX, JSON.stringify(IDX, null, 1), () => new Map(), '2026-12-24T00:00:00Z'); }, 240_000);
  const platform = (files: boolean) => {
    const m = new Map<string, string>();
    if (!files) m.set('s/v3/index.json', JSON.stringify(IDX));
    else {
      m.set(manifestPath(), JSON.stringify(built.manifest));
      for (const [f, body] of built.files) m.set(productPath(built.manifest.files[f]), body);
      for (const [h, body] of built.stored) m.set(productPath(h), body);
    }
    const obj = (k: string) => ({ text: async () => m.get(k)!, json: async () => JSON.parse(m.get(k)!), etag: `"${k}"`, body: m.get(k)! });
    return { env: { STORE: { get: async (k: string) => (m.has(k) ? obj(k) : null), head: async (k: string) => (m.has(k) ? { etag: `"${k}"` } : null) } } } as unknown as App.Platform;
  };
  const ask = async (files: boolean, q: string) => {
    resetRateLimits(); _forgetIndex();
    const url = new URL(`https://cultifolio.com/api/search?q=${encodeURIComponent(q)}&n=6&shape=2`);
    const r = await searchGet({ params: {}, platform: platform(files), fetch: (async () => new Response('', { status: 404 })) as never, url, request: new Request(url), getClientAddress: () => '192.0.2.96', setHeaders: () => {} } as never);
    return (await r.json()) as { hits: IndexEntry[]; relaxed?: { query: string }; near?: boolean };
  };
  it('the first answer is the whole index\'s, for each kind of name', async () => {
    for (const q of ['snakeplant', 'spiderplant', 'fox glove', 'peacelily', 'christmascactus', 'stjohnswort', 'airplant', 'money tree', 'spidr plant', 'lilac', 'mamillaria', 'Dracaena trifasciata']) {
      const [a, b] = [await ask(true, q), await ask(false, q)];
      expect(a.hits[0]?.name, q).toBe(b.hits[0]?.name);
      expect(a.hits[0]?.name, q).toBe(first(q));
    }
  }, 240_000);
  it('an address that is an everyday name names its species', async () => {
    const at = async (slug: string) => {
      resetRateLimits(); _forgetIndex();
      const url = new URL(`https://cultifolio.com/species/${slug}`);
      const ev = { params: { slug }, platform: platform(true), fetch: (async () => new Response('', { status: 404 })) as never, setHeaders: () => {}, cookies: { get: () => undefined }, request: new Request(url), url, getClientAddress: () => '192.0.2.96', locals: {} } as never;
      return (await Promise.resolve().then(() => speciesLoad(ev)).then(() => null, (e: { status: number; body: { species?: { everyday?: string; suggest?: Array<{ name: string }> } } }) => e))!;
    };
    const a = await at('snake-plant');
    expect(a.status).toBe(404);
    expect(a.body.species?.everyday?.toLowerCase()).toBe('snake plant');
    expect(a.body.species?.suggest?.[0].name).toBe('Dracaena trifasciata');
    expect((await at('mammillaria-nosuch')).body.species?.everyday).toBeUndefined();
  }, 60_000);
  it('"peace lilly" is an everyday name a letter out, and no misspelt genus', async () => {
    const a = await ask(true, 'peace lilly');
    expect(a.hits[0].name).toBe('Spathiphyllum wallisii');
    expect(a.near).toBe(true);
    expect(a.relaxed).toBeUndefined();
  });
});
