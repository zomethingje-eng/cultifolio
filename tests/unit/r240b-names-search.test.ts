/**
 * Round 240 (docs/REVIEW-ROUND-240.md; the second review's 87): two rules the list of the 1,000 most grown species found.
 *
 * 1. A name in another script heads no page. Round 176 let a name a source marks preferred, in any language, head the
 *    page where the Wikipedia lead uses it (Peyote). Camellia sasanqua was headed "サザンカ", GreenList's preferred
 *    Japanese name, which the lead quotes in brackets. Only a name in the Latin script is taken now; Peyote still is.
 * 2. "turks cap" finds Malvaviscus arboreus through the key files, as the whole index's search does. Each plural in a
 *    phrase was read under its singular's start; "turk" and "cap" were both too common to read (more than `SEARCH_CAP`
 *    entries), and the live search answered nothing. Where every start is too common, a plural is read as typed.
 *
 * On efc2527: Camellia sasanqua is headed "サザンカ", and the key files answer "turks cap" narrow, with no hits: FAILED.
 */
import { describe, it, expect } from 'vitest';
import { englishNames } from '$dossier/index-entry';
import { prepare, search } from '$core/search';
import { buildSearchFiles, searchFromFiles, SEARCH_CAP, type SearchReader } from '$core/search-files';

describe('r240b 1: a preferred name in the lead is taken in the Latin script only', () => {
  it('Camellia sasanqua is headed by its English name, not "サザンカ"', () => {
    const vernacular = [
      { name: 'サザンカ', lang: 'jpn', source: 'GreenList ver. 2.02rc', preferred: true },
      { name: 'Sasanqua Camellia', lang: 'eng', source: 'TAXREF' },
      { name: 'Sasanqua camellia', lang: 'eng', source: 'Integrated Taxonomic Information System (ITIS)' },
      { name: 'sasanqua camellia', lang: 'eng', source: 'GRIN Taxonomy' }
    ];
    const wiki = { title: 'Camellia sasanqua', text: 'Camellia sasanqua, with common name Sasanqua camellia or Christmas camellia (茶梅, サザンカ), is an evergreen shrub.' };
    expect(englishNames(vernacular, { genus: 'Camellia sasanqua', wiki }).common).toBe('Sasanqua camellia');
  });
  it('a preferred name in the Latin script still heads the page (Peyote)', () => {
    const vernacular = [{ name: 'Peyote', lang: 'spa', preferred: true }, { name: 'Indian-dope', lang: 'eng' }, { name: 'peyote', lang: 'eng' }];
    const wiki = { title: 'Lophophora williamsii', text: 'Lophophora williamsii, or peyote, is a small, spineless cactus.' };
    expect(englishNames(vernacular, { genus: 'Lophophora williamsii', wiki }).common).toBe('Peyote');
  });
});

describe('r240b 2: a phrase of two common starts', () => {
  // More than SEARCH_CAP entries begin "turk" and more than SEARCH_CAP begin "cap", so both starts are too common to read.
  const n = SEARCH_CAP + 50;
  const idx = [
    { key: 'g1', slug: 'malvaviscus-arboreus', name: 'Malvaviscus arboreus', common: "Turk's-cap", commons: ['Wax mallow'], photos: 80, grown: 5000 },
    ...Array.from({ length: n }, (_, i) => ({ key: `g${i + 10}`, slug: `turkia-turkestanica-${i}`, name: `Turkia turkestanica${i}`, photos: 1 })),
    ...Array.from({ length: n }, (_, i) => ({ key: `g${i + 10 + n}`, slug: `capia-capensis-${i}`, name: `Capia capensis${i}`, photos: 1 }))
  ];
  const stored = new Map<string, string>();
  let k = 0;
  const hashes = new Map<string, string>();
  const b = buildSearchFiles(idx as never[], prepare(idx as never[]), (s) => { let h = hashes.get(s); if (!h) hashes.set(s, (h = `h${k++}`)); return h; }, (h, body) => stored.set(h, body));
  const named = (x: string) => JSON.parse(b.named.get(x)!);
  const blocks = named('search/blocks.json');
  const r: SearchReader<{ slug: string }> = {
    dirs: [...b.named.keys()].filter((x) => /^search\/\d+\.json$/.test(x)).length,
    dir: async (x) => named(`search/${x}.json`), node: async (h) => stored.get(h)!, answers: async (h) => JSON.parse(stored.get(h)!),
    genera: async () => new Set(named('search/genera.json')), tables: async () => named('search/tables.json'),
    photos: async (x) => JSON.parse(stored.get(blocks.photos[x])!), show: async (x) => JSON.parse(stored.get(blocks.show[x])!),
    ...(blocks.grown ? { grown: async (x: number) => JSON.parse(stored.get(blocks.grown[x])!) } : {})
  };
  for (const q of ['turks cap', "Turk's-cap", "turk's cap"]) {
    it(`"${q}" finds Malvaviscus arboreus first, as the whole index does`, async () => {
      expect(search(prepare(idx as never[]), q, 6).map((h) => (h as { slug: string }).slug)[0]).toBe('malvaviscus-arboreus');
      const f = (await searchFromFiles(r, q, 6)) as { hits?: Array<{ slug: string }>; narrow?: boolean };
      expect(f.narrow).toBeFalsy();
      expect(f.hits?.[0]?.slug).toBe('malvaviscus-arboreus');
    });
  }
});
