/**
 * Round 313 (the owner's D54; D57, D58): the fifteen area names as Kew's file writes them.
 *
 * 1. One source of the names: fixtures/kew-area-names.txt (Kew's file, read by scripts/dev/r313-area-names.ts) holds 368
 *    codes, one name each; the site's two tables hold its 368 names letter for letter, and Bouvet I., which has no row
 *    in Kew's file, under the scheme's 2001 table's name. 368 of Kew's, and Bouvet I.: never "369 agree".
 * 2. The builder's check: a row of Kew's file whose name is not the table's stops the load, and names each.
 * 3. The former names are read as their areas in every spot that reads a name (the index's origins, the front page's
 *    groups and boxes, the builder's reading of a locality, the species search's words, the collection lens), and none
 *    is a region's name now, an alias, or another area's.
 * 4. The ten 2001 names, in the 2001 table's spelling, and none on the other five.
 * 5. A page file's range named by code (the species page, the fill), and the fill: a second run changes nothing.
 * 6. The words: the range note and /about/how no longer call the names historical.
 *
 * FAILS on main (8171b33d): the tables hold the shapes table's names and nothing reads a former name.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import tdwg3 from '../../src/lib/dossier/tdwg3.json';
import levels from '../../src/lib/browse/tdwg-levels.json';
import { FORMER_NAMES, NAMES_2001, AREA_NAME_NOW, originNames, areaNameNow } from '$dossier/former-names';
import { kewAreaCheck, rangeNamedByCode, tdwgCode, tdwgLabel } from '$dossier/tdwg';
import { fillAreaNames } from '$dossier/area-names-fill';
import { regionOfOrigin, regionOf, regionFold, aliases, LEVEL3, name2001, formerSlugs, regionBySlug } from '$lib/browse/tdwg';
import { broadRegion, groupFor } from '$core/regions';
import { prepare } from '$core/search';
import { entryWords } from '$core/postings';
import { belongs } from '$lib/browse/lens';
import { UNITS_NOTE } from '$lib/ui/ref/range-words';

const kew = new Map(readFileSync('fixtures/kew-area-names.txt', 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split('\t') as [string, string]));
const table = new Map((tdwg3 as Array<[string, string]>).map((r) => [r[0], r[1]]));
const fold = regionFold;

describe('r313a 1: one source of the names', () => {
  it("the names file: Kew's 368 codes, one name each, headed by the file's release", () => {
    expect(kew.size).toBe(368);
    expect(new Set(kew.values()).size).toBe(368);
    expect(readFileSync('fixtures/kew-area-names.txt', 'utf8').split('\n')[0]).toMatch(/^# Kew's names .*version 16 .*extracted 4 June 2026/);
  });
  it("both tables hold Kew's 368 names letter for letter, and Bouvet I. the 2001 table's", () => {
    expect(table.size).toBe(369);
    for (const [c, n] of kew) expect([c, table.get(c)]).toEqual([c, n]);
    expect([...table.keys()].filter((c) => !kew.has(c))).toEqual(['BOU']);
    expect(table.get('BOU')).toBe('Bouvet I.');
    const l3 = new Map((levels.l3 as Array<[string, string, string]>).map((r) => [r[0], r[1]]));
    expect(l3).toEqual(table);
    expect(levels.source).toContain("Level-3 names as Kew's checklist writes them (fixtures/kew-area-names.txt: version 16");
  });
  it('the fifteen as the plan lists them, and Kew\'s name of each written once more for the search', () => {
    expect(Object.keys(AREA_NAME_NOW).sort()).toEqual(['CKI', 'CPI', 'CZE', 'GAM', 'KGZ', 'LEE', 'PAN', 'SUD', 'SUR', 'SWZ', 'TUE', 'TUR', 'YAK', 'YUG', 'ZAI']);
    for (const [c, n] of Object.entries(AREA_NAME_NOW)) expect([c, n]).toEqual([c, table.get(c)]);
    expect(table.get('TUR')).toBe('Türkiye');
    expect(table.get('YUG')).toBe('NW. Balkan Pen.');
    expect(table.get('ZAI')).toBe('DR Congo');
  });
});

describe("r313a 2: the builder stops on a name Kew changed", () => {
  it('a row whose name differs, or whose code the table lacks, is named; rows that agree pass', () => {
    const ok = kewAreaCheck();
    for (const [c, n] of kew) ok.add(c, n);
    expect(ok.problem()).toBeNull();
    const x = kewAreaCheck();
    x.add('TUR', 'Türkiye');
    x.add('TUR', 'Turkey'); // one message a code, the first difference
    x.add('NAM', 'Namibia');
    x.add('XYZ', 'Atlantis');
    x.add('YUG', 'Yugoslavia');
    const p = x.problem()!;
    expect(p).toContain('XYZ "Atlantis": no such code in the table');
    expect(p).toContain('YUG "Yugoslavia": the table says "NW. Balkan Pen."');
    expect(p).toContain('TUR "Turkey": the table says "Türkiye"');
    expect(p).toMatch(/names 3 areas otherwise/);
    expect(p).not.toContain('NAM "');
  });
});

describe('r313a 3: a former name is read as its area, and shown under its name now', () => {
  it('the rows: the fifteen names the site gave and the two 2001 spellings; no former name is a name now, an alias or another area\'s', () => {
    expect(FORMER_NAMES).toHaveLength(17);
    const now = new Set([...table.values()].map(fold));
    for (const [c, n] of FORMER_NAMES) {
      expect(table.has(c)).toBe(true);
      expect([c, n, now.has(fold(n)) && fold(n) !== fold(table.get(c)!)]).toEqual([c, n, false]);
    }
    // Panamá's former "Panama" folds to its name now; the other sixteen are names no region has.
    expect(FORMER_NAMES.filter(([, n]) => now.has(fold(n))).map(([c]) => c)).toEqual(['PAN']);
    const al = new Set(aliases().map((a) => fold(a.name)));
    for (const [, n] of FORMER_NAMES) expect([n, al.has(fold(n))]).toEqual([n, false]);
  });
  it('no alias is a level-3 region\'s own name (round 313\'s rule; none held it before): "Leeward Is." is LEE\'s alone now', () => {
    const own = new Set(LEVEL3.map((r) => fold(r.name)));
    expect(aliases().filter((a) => own.has(fold(a.name))).map((a) => a.name)).toEqual([]);
    expect(aliases().find((a) => a.name === 'Leeward Is.')).toBeUndefined();
    expect(aliases().find((a) => a.name === 'Central American Pacific Is.')).toBeUndefined();
  });
  it("the index's origins: each former name is its area, as its name now is", () => {
    for (const [c, n] of FORMER_NAMES) expect([n, regionOfOrigin(n)]).toEqual([n, c]);
    for (const [c, n] of Object.entries(AREA_NAME_NOW)) expect([n, regionOfOrigin(n)]).toEqual([n, c]);
    expect(regionOfOrigin('Mexico')).toBe('79'); // a wider region still read by its name
  });
  it("the front page's groups and boxes: a former name groups with its area", () => {
    for (const [c, n] of FORMER_NAMES) expect([n, broadRegion(n)]).toEqual([n, broadRegion(table.get(c)!)]);
    expect(groupFor(['Turkey', 'Yugoslavia'])).toBe(groupFor(['Türkiye', 'NW. Balkan Pen.']));
    expect(areaNameNow('Zaïre')).toBe('DR Congo');
    expect(areaNameNow('Namibia')).toBe('Namibia');
  });
  it("the builder's reading of a source's locality: a former name gives the same code as before", () => {
    for (const [c, n] of FORMER_NAMES) expect([n, tdwgCode(undefined, n)]).toEqual([n, c]);
    for (const [c, n] of Object.entries(AREA_NAME_NOW)) expect([n, tdwgCode(undefined, n)]).toEqual([n, c]);
    expect(tdwgCode('TDWG:TUR', 'Turkey')).toBe('TUR');
    expect(tdwgLabel('TUR')).toBe('Türkiye');
  });
  it('the species search: "turkey" finds a species native to Türkiye, and "türkiye" one an older index lists under Turkey', () => {
    const [now] = prepare([{ name: 'Quercus cerris', origin: ['Türkiye'] }]);
    const [old] = prepare([{ name: 'Quercus ithaburensis', origin: ['Turkey'] }]);
    expect(now.placeWords).toEqual(expect.arrayContaining(['turkiye', 'turkey']));
    expect(old.placeWords).toEqual(expect.arrayContaining(['turkey', 'turkiye']));
    expect(entryWords({ name: 'Uapaca guineensis', origin: ['DR Congo'] })).toEqual(expect.arrayContaining(['dr', 'congo', 'zaire']));
    expect(originNames(['Namibia'])).toEqual(['Namibia']);
    expect(originNames(['Gambia'])).toEqual(['Gambia', 'Gambia,  The', 'Gambia, The']);
  });
  it("the collection lens: a region's names now meet an entry under its former name", () => {
    expect(belongs({ slug: 'a', name: 'Quercus cerris', origin: ['Turkey'] }, { kind: 'region', native: ['Türkiye'] } as never)).toBe(true);
    expect(belongs({ slug: 'a', name: 'Quercus cerris', origin: ['Türkiye'] }, { kind: 'region', native: ['Turkey'] } as never)).toBe(true);
    expect(belongs({ slug: 'a', name: 'Quercus cerris', origin: ['Greece'] }, { kind: 'region', native: ['Türkiye'] } as never)).toBe(false);
  });
});

describe("r313a 4: the scheme's 2001 name, on ten regions", () => {
  it("ten, each in the 2001 table's own spelling; none on Cocos (Keeling) Is., Central American Pacific Is., Panamá, Suriname or Leeward Is.", () => {
    expect(NAMES_2001).toEqual({ CZE: 'Czechoslovakia', GAM: 'Gambia, The', KGZ: 'Kirgizistan', SUD: 'Sudan', SWZ: 'Swaziland', TUE: 'Turkey-in-Europe', TUR: 'Turkey', YAK: 'Yakutskiya', YUG: 'Yugoslavia', ZAI: 'Zaire' });
    for (const c of ['CKI', 'CPI', 'PAN', 'SUR', 'LEE', 'NAM']) expect([c, name2001(c)]).toEqual([c, undefined]);
    expect(name2001('ZAI')).toBe('Zaire');
  });
  it('fourteen addresses move, each by the address rule; /region/panama is Panamá\'s own', () => {
    expect(Object.fromEntries(formerSlugs().map(([s, r]) => [s, r.slug]))).toEqual({
      'cocos-keeling-i': 'cocos-keeling-is',
      'c-american-pacific-is': 'central-american-pacific-is',
      czechoslovakia: 'czechia-slovakia',
      'the-gambia': 'gambia',
      kirgizistan: 'kirgizstan',
      'leeward-is-ab-ant': 'leeward-is',
      sudan: 'sudan-south-sudan',
      surinam: 'suriname',
      swaziland: 'eswatini',
      'turkey-in-europe': 'turkiye-in-europe',
      turkey: 'turkiye',
      yakutskiya: 'yakutiya',
      yugoslavia: 'nw-balkan-pen',
      zaire: 'dr-congo'
    });
    expect(regionBySlug('panama')?.code).toBe('PAN');
    for (const [s] of formerSlugs()) expect([s, regionBySlug(s)]).toEqual([s, undefined]);
    expect(regionOf('GAM')?.label).toBe('Gambia');
  });
});

describe('r313a 5: a page file\'s range by code, and the fill', () => {
  const page = () => ({ key: 'k1', name: { scientific: 'Quercus cerris' }, distribution: { native: [{ code: 'TUR', name: 'Turkey', box: { s: 1, w: 2, n: 3, e: 4 } }, { code: 'GRC', name: 'Greece' }, { name: 'Mexico' }], introduced: [{ code: 'ZAI', name: 'Zaïre' }], extinct: [{ code: 'YUG', name: 'Yugoslavia' }] } });
  it('each area named by its code as the table names it; the box and code kept; the same object where nothing changes', () => {
    const d = page();
    const r = rangeNamedByCode(d.distribution);
    expect(r.native).toEqual([{ code: 'TUR', name: 'Türkiye', box: { s: 1, w: 2, n: 3, e: 4 } }, { code: 'GRC', name: 'Greece' }, { name: 'Mexico' }]);
    expect(r.introduced).toEqual([{ code: 'ZAI', name: 'DR Congo' }]);
    expect(r.extinct).toEqual([{ code: 'YUG', name: 'NW. Balkan Pen.' }]);
    expect(d.distribution.native[0].name).toBe('Turkey'); // the file's own object is not changed
    expect(rangeNamedByCode(r)).toBe(r);
  });
  it('the fill rewrites only the pages that hold a former name, says each, and a second run changes nothing; a dry run writes nothing', () => {
    const files = new Map<string, unknown>([['k1.json', page()], ['k2.json', { key: 'k2', distribution: { native: [{ code: 'NAM', name: 'Namibia' }], introduced: [] } }], ['k3.json', { key: 'k3' }]]);
    const writes: string[] = [];
    const store = { files: () => [...files.keys()], read: <T,>(f: string) => structuredClone(files.get(f)) as T, write: (f: string, d: unknown) => { writes.push(f); files.set(f, d); } };
    const dry = fillAreaNames(store, false);
    expect(dry).toMatchObject({ read: 3, pages: 1, areas: 3, noRange: 1 });
    expect(writes).toEqual([]);
    const c = fillAreaNames(store);
    expect(c).toMatchObject({ read: 3, pages: 1, areas: 3, noRange: 1 });
    expect(Object.fromEntries(c.byName)).toEqual({ 'Turkey → Türkiye': 1, 'Zaïre → DR Congo': 1, 'Yugoslavia → NW. Balkan Pen.': 1 });
    expect(writes).toEqual(['k1.json']);
    expect((files.get('k1.json') as ReturnType<typeof page>).distribution.native[0].name).toBe('Türkiye');
    expect(fillAreaNames(store)).toMatchObject({ pages: 0, areas: 0 });
    expect(writes).toEqual(['k1.json']);
  });
});

describe('r313a 6: the words', () => {
  it('the note beside a range names Kew\'s names, two areas that are not countries, and no historical name', () => {
    expect(UNITS_NOTE).toContain('as Kew\'s World Checklist records ranges and names them, some of them areas, not countries, such as NW. Balkan Pen. or Lebanon-Syria');
    expect(UNITS_NOTE).not.toMatch(/historical|Yugoslavia|Czechoslovakia/);
  });
  it("/about/how's #regions item says Kew's names, and that the fifteen's former names still find them", () => {
    const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8');
    const item = /<span id="regions">([\s\S]*?)<\/span>/.exec(how)![1];
    expect(item).toContain("under the names Kew's checklist gives them, some of them areas, not countries (NW. Balkan Pen., Lebanon-Syria)");
    expect(item).toContain('Fifteen had other names here before (Yugoslavia, Zaïre): typed in the search they still find the region, and their old addresses lead to it.');
    expect(item).not.toMatch(/historical|scheme's own names/);
  });
});
