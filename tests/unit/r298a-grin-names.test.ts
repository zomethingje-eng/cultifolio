/**
 * Round 298 (DATA-1, the reviewer's reply 11, part 7): GRIN Taxonomy's English common names in the search.
 *
 * 1. The reader takes the names of accepted names of species rank only, each with its language.
 * 2. A name enters an index entry only where the index does not hold it: case, hyphens, spacing, apostrophes and
 *    accents set aside; never the plant's own scientific or older name; never a second spelling of one GRIN gave;
 *    never what is no name. It is entered as GRIN writes it, after the names the entry held.
 * 3. A name on the excluded list, or waiting for the owner's answer, enters no entry, on any page it names, and is in
 *    no search file; each is counted apart in the step's line.
 * 4. The search finds a page by a name entered, typed GRIN's way or open; a name two species share lists both; the
 *    key files answer as the whole index does.
 * 5. The names file reads back as written, and a file that is not one is refused whole.
 * 6. The row for the species page: five English names, then how many more and how many in other languages; the one
 *    English name as the entry's second part where GRIN holds exactly one. The card is sound and not shown.
 * 8. /about/how, /about/data, the sources list, the footer and the NOTICE name GRIN's common names, the rule, the day
 *    the file was read and the two lists' counts; neither list is said to be all GRIN holds.
 * 7. The real builder's --index adds the names and says its line with the counts; with no names file, or one that is
 *    not a names file, it enters none and says so.
 *
 * Every name and species here is made up for the test or is a plant's ordinary name; no archive is read.
 */
import { LICENCE_ROWS } from '../../src/routes/about/data/licences';
import { describe, it, expect } from 'vitest';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { slugify } from '../../src/lib/core/names';
import { addGrinNames, excludedWords, grinAdds, grinExcluded, grinLine, grinNameOdd, grinNamesText, grinOut, grinReadWords, parseGrinNames, waitingWords, GRIN_EXCLUDED, GRIN_NAMES_FILE, GRIN_NAMES_ON_FILE, GRIN_NAMES_SHOWN, GRIN_VERSION, GRIN_WAITING } from '../../src/lib/dossier/grin-names';
import { SOURCES } from '../../src/routes/about/sources';
import { DATASET_SOURCES } from '../../src/routes/about/data/dataset';
import { grinNameRows, grinNamesOf, grinNamesForSearch, LIST_READERS, NAMES_LINE } from '../../scripts/lists/descriptions';
import { LIST_CARDS } from '../../src/lib/dossier/list-cards';
import { cardFaults, listRowHtml, listRows, LIST_BUDGET, LIST_SECTIONS_ALL } from '../../src/lib/dossier/lists';
import { nameKey, type IndexEntry } from '../../src/lib/dossier/index-entry';
import { prepare, search } from '../../src/lib/core/search';
import { buildSearchFiles, searchFromFiles, type SearchReader } from '../../src/lib/core/search-files';

const HEAD = ['ID', 'alternativeID', 'parentID', 'rank', 'scientificName', 'authorship', 'status'];
const USAGE = [HEAD,
  ['1', '', '', 'species', 'Hibiscus rosa-sinensis', 'L.', ''],
  ['2', '', '', 'species', 'Hibiscus chinensis', 'auct.', 'synonym'],
  ['3', '', '', 'genus', 'Hibiscus', 'L.', ''],
  ['4', '', '', 'subspecies', 'Hibiscus rosa-sinensis subsp. minor', '', ''],
  ['5', '', '', 'species', 'Lagerstroemia indica', 'L.', '']];
const VERN = [['taxonID', 'name', 'language'],
  ['1', 'China-rose', 'eng'], ['1', 'rose-of-China', 'eng'], ['1', 'Chinesischer Roseneibisch', 'deu'], ['1', ' ', 'eng'],
  ['2', 'a synonym\'s name', 'eng'], ['3', 'a genus\'s name', 'eng'], ['4', 'a subspecies\' name', 'eng'], ['9', 'no such taxon', 'eng'],
  ['5', 'crape-myrtle', 'eng'], ['5', 'crepe-myrtle', 'eng'], ['5', 'lilas des Indes', 'fra']];

describe('r298a 1: the reader', () => {
  const rows = grinNameRows(USAGE, VERN);
  it('accepted species only, each name with its language, an empty name left out', () => {
    expect(rows.map((r) => `${r.name} | ${r.author} | ${r.fact.replace('\u0001', ' > ')}`)).toEqual([
      'Hibiscus rosa-sinensis | L. | eng > China-rose', 'Hibiscus rosa-sinensis | L. | eng > rose-of-China', 'Hibiscus rosa-sinensis | L. | deu > Chinesischer Roseneibisch',
      'Lagerstroemia indica | L. | eng > crape-myrtle', 'Lagerstroemia indica | L. | eng > crepe-myrtle', 'Lagerstroemia indica | L. | fra > lilas des Indes']);
  });
  it('a page\'s English names in the file\'s order, the others counted', () => {
    expect(grinNamesOf(rows.filter((r) => r.name.startsWith('Hib')).map((r) => r.fact))).toEqual({ english: ['China-rose', 'rose-of-China'], other: 1 });
  });
  it('the reader for the search gives the English names alone, a tab between them, and is quiet where there is none', () => {
    expect(grinNamesForSearch.word(['eng\u0001China-rose', 'deu\u0001Roseneibisch', 'eng\u0001rose-of-China'])).toBe('China-rose\trose-of-China');
    expect(grinNamesForSearch.quiet!(['deu\u0001Roseneibisch'])).toBe(true);
    expect(grinNamesForSearch.quiet!(['eng\u0001China-rose'])).toBe(false);
  });
});

describe('r298a 2: only the names the index lacks', () => {
  const e = { name: 'Lagerstroemia indica', common: 'Crepe myrtle', commons: ['Queen\'s flower'], spellings: ['Crapemyrtle.'], syn: ['Lagerstroemia chinensis'], older: ['Murtughas indica'] };
  it('a name held in another case, with or without hyphens, spaces, apostrophes or accents is held', () => {
    for (const held of ['crepe-myrtle', 'CREPE MYRTLE', 'crepemyrtle', 'Queens flower', 'queen’s-flower', 'crape myrtle', 'Crêpe myrtle']) expect(grinAdds(e, [held]), held).toMatchObject({ add: [], held: 1 });
  });
  it('a new name enters as GRIN writes it, in GRIN\'s order', () => {
    expect(grinAdds(e, ['Indian-lilac', 'crepe-myrtle', 'pride-of-India']).add).toEqual(['Indian-lilac', 'pride-of-India']);
  });
  it('never the plant\'s own name or an older one, a second spelling, or what is no name', () => {
    const a = grinAdds(e, ['Lagerstroemia indica', 'lagerstroemia chinensis', 'Murtughas indica', 'Indian-lilac', 'Indian lilac', '', '   ', '1234', 'a <b>name</b>', 'x'.repeat(61), 'two\nlines']);
    expect(a).toEqual({ add: ['Indian-lilac'], rule: 0, held: 0, excluded: 0, waiting: 0, own: 3, twice: 1, odd: 6 });
    expect(grinNameOdd('rose-of-China')).toBe(false);
  });
  it('a hybrid\'s sign does not hide its own name', () => {
    expect(grinAdds({ name: 'Mentha × piperita' }, ['Mentha piperita', 'peppermint'])).toMatchObject({ add: ['peppermint'], own: 1 });
  });
});

const IDX: IndexEntry[] = [
  { key: 'k1', gbif: 1, slug: 'hibiscus-rosa-sinensis', name: 'Hibiscus rosa-sinensis', family: 'Malvaceae', common: 'Chinese hibiscus', commons: ['Shoeblackplant'], photos: 9, open: 0, climate: 'ok' },
  { key: 'k2', gbif: 2, slug: 'lagerstroemia-indica', name: 'Lagerstroemia indica', family: 'Lythraceae', photos: 5, open: 0, climate: 'ok' },
  { key: 'k3', gbif: 3, slug: 'melia-azedarach', name: 'Melia azedarach', family: 'Meliaceae', common: 'Chinaberry', photos: 7, open: 0, climate: 'ok' },
  { key: 'k4', gbif: 4, slug: 'copiapoa-cinerea', name: 'Copiapoa cinerea', family: 'Cactaceae', photos: 3, open: 0, climate: 'ok' }
] as IndexEntry[];
const FILE = grinNamesText({ version: 'a test version', day: '2026-12-17', sha256: 'a'.repeat(64), notes: ['made: for a test'] }, new Map([
  ['k2', ['crape-myrtle', 'Indian-lilac', 'a name kept out', 'a name that waits']],
  ['k1', ['China-rose', 'chinese hibiscus', 'rose-of-China', 'shoeblack-plant']],
  ['k3', ['Indian-lilac', 'pride-of-India', 'A Name Kept Out']],
  ['k99', ['a page that left']]
]));
const OUT = grinOut([{ name: 'A name kept out' }], [{ name: 'a name that waits' }]);

describe('r298a 3: the excluded names and the names that wait', () => {
  const g = parseGrinNames(FILE)!;
  const r = addGrinNames(IDX, g, OUT);
  const by = (k: string) => r.index.find((e) => e.key === k)!;
  it('enter no entry, on any page they name', () => {
    for (const e of r.index) for (const c of e.commons ?? []) expect(['anamekeptout', 'anamethatwaits']).not.toContain(nameKey(c));
    expect(by('k2').commons).toEqual(['crape-myrtle', 'Indian-lilac']);
    expect(by('k3').commons).toEqual(['Indian-lilac', 'pride-of-India']);
  });
  it('the counts say each apart, and add up to the names read', () => {
    const c = r.count;
    expect(c).toEqual({ read: 12, pagesRead: 4, entered: 6, pages: 3, rule: 0, held: 2, excluded: 2, waiting: 1, own: 0, twice: 0, odd: 0, noPage: 1 });
    expect(c.entered + c.rule + c.held + c.excluded + c.waiting + c.own + c.twice + c.odd + c.noPage).toBe(c.read);
    expect(grinLine(c, g)).toBe(`GRIN's common names (${GRIN_NAMES_FILE}: a test version, read 2026-12-17): 12 English names of 4 pages read; 6 entered on 3 pages; left out: 0 by the names rule, 2 the index already holds, 2 excluded, 1 waiting for the owner's answer, 0 the plant's own scientific name, 0 a second spelling, 0 no name, 1 of a page no longer in the index`);
  });
  it('the names the entry held stay first; an entry gains `commons` in its own place; one that gains none is the object it was', () => {
    expect(by('k1').commons).toEqual(['Shoeblackplant', 'China-rose', 'rose-of-China']);
    expect(by('k1').common).toBe('Chinese hibiscus');
    expect(Object.keys(by('k1'))).toEqual(Object.keys(IDX[0]));
    expect(Object.keys(by('k2'))).toEqual(['key', 'gbif', 'slug', 'name', 'family', 'commons', 'photos', 'open', 'climate']);
    expect(Object.keys(by('k3'))).toEqual(['key', 'gbif', 'slug', 'name', 'family', 'common', 'commons', 'photos', 'open', 'climate']);
    expect(by('k2').common).toBeUndefined();
    expect(by('k4')).toBe(IDX[3]);
    expect(IDX[0].commons).toEqual(['Shoeblackplant']);
  });
  it('the lists the site ships: every entry has a name, a reason and a day, and no name is on both', () => {
    for (const x of [...GRIN_EXCLUDED, ...GRIN_WAITING]) { expect(x.name.trim()).toBeTruthy(); expect(x.why.trim()).toBeTruthy(); expect(x.day).toMatch(/^\d{4}-\d{2}-\d{2}$/); expect(grinExcluded(x.name)).toBe(true); }
    const keys = [...GRIN_EXCLUDED, ...GRIN_WAITING].map((x) => nameKey(x.name));
    expect(new Set(keys).size).toBe(keys.length);
    expect(grinExcluded('rose-of-China')).toBe(false);
  });
  it('an excluded name is in no search file, whole or by a word of its own', () => {
    const stored: string[] = [];
    const b = buildSearchFiles(r.index, prepare(r.index), (s) => `h${s.length}-${stored.length}`, (_h, body) => stored.push(body));
    const all = [...stored, ...b.named.values()].join('\n').toLowerCase();
    expect(all).toContain('crape-myrtle');
    for (const w of ['a name kept out', 'kept', 'a name that waits', 'waits']) expect(all, w).not.toContain(w);
  });
});

describe('r298a 4: the search', () => {
  const g = parseGrinNames(FILE)!;
  const after = addGrinNames(IDX, g, OUT).index;
  const names = (q: string, idx = after) => search(prepare(idx), q).map((e) => e.name);
  it('finds a page by GRIN\'s name, typed GRIN\'s way or open, which the index alone did not', () => {
    for (const q of ['crape-myrtle', 'crape myrtle', 'Crape Myrtle', 'rose of china', 'rose-of-China']) {
      expect(names(q, IDX), q).toEqual([]);
      expect(names(q)[0], q).toBe(q.toLowerCase().startsWith('crape') ? 'Lagerstroemia indica' : 'Hibiscus rosa-sinensis');
    }
  });
  it('a name two species share lists both', () => {
    expect(names('Indian lilac').sort()).toEqual(['Lagerstroemia indica', 'Melia azedarach']);
  });
  it('the shown name is not changed, and a name the index held answers as it did', () => {
    expect(after.map((e) => e.common)).toEqual(IDX.map((e) => e.common));
    expect(names('chinese hibiscus')).toEqual(names('chinese hibiscus', IDX));
    expect(names('chinaberry')).toEqual(names('chinaberry', IDX));
  });
  it('the key files answer as the whole index does', async () => {
    const stored = new Map<string, string>();
    let n = 0;
    const hashes = new Map<string, string>();
    const b = buildSearchFiles(after, prepare(after), (s) => { let h = hashes.get(s); if (!h) hashes.set(s, (h = `h${n++}`)); return h; }, (h, body) => stored.set(h, body));
    const named = (x: string) => JSON.parse(b.named.get(x)!);
    const blocks = named('search/blocks.json');
    const r: SearchReader<IndexEntry> = {
      dirs: [...b.named.keys()].filter((k) => /^search\/\d+\.json$/.test(k)).length,
      dir: async (x) => named(`search/${x}.json`), node: async (h) => stored.get(h)!, answers: async (h) => JSON.parse(stored.get(h)!),
      genera: async () => new Set(named('search/genera.json')), tables: async () => named('search/tables.json'),
      photos: async (k) => JSON.parse(stored.get(blocks.photos[k])!), show: async (k) => JSON.parse(stored.get(blocks.show[k])!)
    };
    for (const q of ['crape myrtle', 'Indian-lilac', 'pride of india', 'rose of china', 'china rose', 'kept out']) {
      const f = await searchFromFiles(r, q, 100);
      if ('stop' in f || 'narrow' in f) throw new Error(`${q}: no answer`);
      expect(f.hits.map((e) => e.name), q).toEqual(names(q));
    }
  });
});

describe('r298a 5: the names file', () => {
  it('reads back as written, pages by key', () => {
    const g = parseGrinNames(FILE)!;
    expect(g).toMatchObject({ version: 'a test version', day: '2026-12-17', sha256: 'a'.repeat(64) });
    expect([...g.pages.keys()]).toEqual(['k1', 'k2', 'k3', 'k99']);
    expect(g.pages.get('k1')).toEqual(['China-rose', 'chinese hibiscus', 'rose-of-China', 'shoeblack-plant']);
    expect(grinNamesText({ version: g.version, day: g.day, sha256: g.sha256, notes: ['made: for a test'] }, g.pages)).toBe(FILE);
  });
  it('a file that is not one is refused whole: no day, a key that is none, a page twice, a page with no name', () => {
    expect(parseGrinNames('')).toBeNull();
    expect(parseGrinNames(FILE.replace('# day: 2026-12-17\n', ''))).toBeNull();
    expect(parseGrinNames(FILE.replace('k99\t', 'species-99\t'))).toBeNull();
    expect(parseGrinNames(FILE + 'k1\tanother\n')).toBeNull();
    expect(parseGrinNames(FILE + 'k5\n')).toBeNull();
    expect(parseGrinNames(FILE.replace(/a{64}/, 'not a hash'))).toBeNull();
  });
});

describe('r298a 6: the row for the species page', () => {
  const reader = LIST_READERS.find((r) => r.id === 'grin-names')!;
  const card = LIST_CARDS.find((c) => c.id === 'grin-names')!;
  const eng = (...xs: string[]) => xs.map((x) => `eng\u0001${x}`);
  it('five English names, then how many more, then how many in other languages', () => {
    expect(GRIN_NAMES_SHOWN).toBe(5);
    expect(NAMES_LINE.show).toBe(GRIN_NAMES_SHOWN);
    expect(reader.word([...eng('China-rose', 'Chinese hibiscus', 'Hawaiian hibiscus', 'rose-of-China', 'shoeblackplant', 'hibiscus', 'tropical hibiscus'), 'deu\u0001a', 'fra\u0001b'])).toEqual(['China-rose, Chinese hibiscus, Hawaiian hibiscus, rose-of-China, shoeblackplant and 2 more in English; 2 in other languages', '']);
    expect(reader.word(eng('a', 'b'))).toEqual(['a, b', '']);
    expect(reader.word(['deu\u0001a', 'fra\u0001b', 'spa\u0001c'])).toEqual(['3 in other languages', '']);
  });
  it('the one English name is the entry\'s second part only where GRIN holds exactly one', () => {
    expect(reader.word([...eng('crape-myrtle'), 'fra\u0001lilas des Indes'])).toEqual(['crape-myrtle; 1 in other languages', 'crape-myrtle']);
    expect(reader.word(eng('crape-myrtle', 'crape-myrtle'))).toEqual(['crape-myrtle', 'crape-myrtle']);
  });
  it('a page whose every name is kept out or no name is held with nothing shown', () => {
    expect(reader.quiet!(eng('  ', '1234'))).toBe(true);
    expect(reader.quiet!(eng('crape-myrtle'))).toBe(false);
    for (const x of [...GRIN_EXCLUDED, ...GRIN_WAITING]) expect(reader.quiet!(eng(x.name)), x.name).toBe(true);
  });
  it('the row at its longest is within the reviewer\'s budget of 600 bytes', () => {
    const long = (i: number) => `${'a-name-of-sixty-characters-'.padEnd(57, 'x')}${String(i).padStart(3, '0')}`;
    expect(long(7).length).toBe(60);
    const [line] = reader.word([...eng(...Array.from({ length: 104 }, (_, i) => long(i))), ...Array.from({ length: 99 }, (_, i) => `deu\u0001n${i}`)]) as string[];
    // Four of sixty characters are the 240 the row holds; the fifth is counted with the rest.
    expect(line.endsWith(`${long(3)} and 100 more in English; 99 in other languages`)).toBe(true);
    expect((reader.word(eng('x'.repeat(60), 'y'.repeat(60), 'short', 'names', 'here', 'six')) as string[])[0]).toBe(`${'x'.repeat(60)}, ${'y'.repeat(60)}, short, names, here and 1 more in English`);
    const shown = { ...card, shown: true };
    const rows = listRows({ cards: [shown], now: { v: 1, set: 'open', read: '2026-12-17-0badf00d', day: '2026-12-17', shards: 4, sources: [{ id: shown.id, version: shown.version }] }, entries: { 'grin-names': `${line}\n` } }, LIST_SECTIONS_ALL);
    expect(rows.map((r) => r.id)).toEqual(['grin-names']);
    const html = listRowHtml(rows[0], { lifeform: null, wildPhoto: false });
    expect(html.startsWith('<p id="ls-grin-names" class="ls-n" data-ls="taken"><b>Common names in GRIN</b> ')).toBe(true);
    expect(Buffer.byteLength(html, 'utf8')).toBeLessThanOrEqual(LIST_BUDGET.row);
  });
  it('the card: sound, in "Names & registers", the row drawing the first part, and not shown', () => {
    expect(cardFaults(card, LIST_SECTIONS_ALL)).toEqual([]);
    expect(card.shown).toBe(false);
    expect(card.section).toBe('names');
    expect(card.rows).toEqual([{ section: 'names', order: 10, label: 'Common names in GRIN', parts: [0], credit: '{GRIN Taxonomy}, version of 13 December 2026' }]);
    const uses = LIST_CARDS.find((c) => c.id === 'grin-uses')!;
    expect(card.files).toEqual(uses.files);
    expect(card.licence).toBe(uses.licence);
    expect(card.version).toBe(uses.version);
  });
});

/** A project folder as the builder is run in: the Welwitschia fixture as these pages, and a names file of the test's own. */
function folder(pages: Array<{ id: string; name: string; vernacular?: Array<{ name: string; lang: string; source: string }> }>, names: string | null) {
  const dir = mkdtempSync(join(tmpdir(), 'r298a-'));
  const v3 = join(dir, 'static/s/v3');
  mkdirSync(v3, { recursive: true });
  mkdirSync(join(dir, 'scripts'), { recursive: true });
  if (names != null) writeFileSync(join(dir, GRIN_NAMES_FILE), names);
  for (const p of pages) {
    const d = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k339841.json', 'utf8'));
    d.key = p.id;
    d.slug = slugify(p.name);
    d.name.scientific = p.name;
    d.name.genus = p.name.split(' ')[0];
    d.name.synonyms = [];
    d.name.vernacular = p.vernacular ?? [];
    delete d.name.kew;
    d.ids = {};
    writeFileSync(join(v3, `${p.id}.json`), JSON.stringify(d));
  }
  writeFileSync(join(dir, 'fake.mjs'), "globalThis.fetch = async () => { throw new TypeError('fetch failed'); };\n");
  return { dir, v3 };
}
const root = resolve('.');
const build = (dir: string, ...more: string[]) => spawnSync(process.execPath, ['--import', pathToFileURL(join(dir, 'fake.mjs')).href, '--import', pathToFileURL(join(root, 'node_modules/tsx/dist/loader.mjs')).href, join(root, 'scripts/build-dossiers.ts'), ...more], { cwd: dir, encoding: 'utf8', env: { ...process.env, TSX_TSCONFIG_PATH: join(root, 'tsconfig.json') } });
const PAGES = [
  { id: 'k501', name: 'Lagerstroemia indica', vernacular: [{ name: 'Crepe myrtle', lang: 'eng', source: 'a test' }] },
  { id: 'k502', name: 'Melia azedarach' }
];
const NAMES = grinNamesText({ version: 'a test version', day: '2026-12-17', sha256: 'b'.repeat(64) }, new Map([['k501', ['crepe-myrtle', 'Indian-lilac']], ['k502', ['Indian-lilac', 'Melia azedarach']], ['k777', ['a page that left']]]));

describe('r298a 7: the index step, on the real builder', () => {
  it('--index adds the names the index lacks, says its line with the counts, and the search finds both pages', () => {
    const { dir, v3 } = folder(PAGES, NAMES);
    const r = build(dir, '--index');
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain(`GRIN's common names (${GRIN_NAMES_FILE}: a test version, read 2026-12-17): 5 English names of 3 pages read; 2 entered on 2 pages; left out: 0 by the names rule, 1 the index already holds, 0 excluded, 0 waiting for the owner's answer, 1 the plant's own scientific name, 0 a second spelling, 0 no name, 1 of a page no longer in the index`);
    const idx = JSON.parse(readFileSync(join(v3, 'index.json'), 'utf8')) as IndexEntry[];
    const lag = idx.find((e) => e.key === 'k501')!, mel = idx.find((e) => e.key === 'k502')!;
    expect(lag.common).toBe('Crepe myrtle');
    expect(lag.commons).toEqual(['Indian-lilac']);
    expect(mel.common).toBeUndefined();
    expect(mel.commons).toEqual(['Indian-lilac']);
    expect(search(prepare(idx), 'indian lilac').map((e) => e.name).sort()).toEqual(['Lagerstroemia indica', 'Melia azedarach']);
  }, 120_000);
  it('with no names file, or one that is not a names file, no name is entered and the step says so', () => {
    for (const [names, says] of [[null, `no ${GRIN_NAMES_FILE}, so none is entered`], ['k501\tIndian-lilac\n', `${GRIN_NAMES_FILE} is not a names file as scripts/grin-names.ts writes it, so none is entered`]] as const) {
      const { dir, v3 } = folder(PAGES, names);
      const r = build(dir, '--index');
      expect(r.status, r.stderr).toBe(0);
      expect(r.stdout).toContain(`GRIN's common names: ${says}`);
      const idx = JSON.parse(readFileSync(join(v3, 'index.json'), 'utf8')) as IndexEntry[];
      expect(idx.find((e) => e.key === 'k501')!.commons).toBeUndefined();
      expect(idx.find((e) => e.key === 'k502')!.commons).toBeUndefined();
    }
  }, 120_000);
  it('the names file is at the top of scripts/, where the index\'s stamp reads the builder\'s lists by content', () => {
    expect(GRIN_NAMES_FILE).toMatch(/^scripts\/[a-z-]+\.txt$/);
  });
});

describe('r298a 8: the pages say so (rule 5)', () => {
  const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8');
  const data = readFileSync('src/routes/about/data/+page.svelte', 'utf8');
  const LIC = 'CC0 1.0</a> by GBIF\'s record of the dataset, with GRIN\'s permission of 15 January 2024';
  it('/about/how: GRIN Taxonomy is a row of the sources, with whose statement its licence is, and the rule is written', () => {
    expect(how).toContain('<tr><th scope="row">GRIN Taxonomy</th>');
    expect(how.split('<tr><th scope="row">GRIN Taxonomy</th>')[1].split('</tr>')[0]).toContain(LIC);
    expect(how).toContain('<li id="grin-names">The search also reads the English common names GRIN Taxonomy gives a species, where the reference did not already hold the name.');
    expect(how).toContain('It is never shown as the page\'s name, and the species page does not list it.');
    expect(how).toContain('a name that fits two species is not taken');
    expect(how).toContain('href="/about/data#grin-names"');
  });
  it('/about/data: its row of the licences, and the paragraph the rule points at', () => {
    // Round 333: the table's rows are licences.ts's, drawn by the page.
    const row = LICENCE_ROWS.find((r) => r.id === 'grin-names-row')!;
    expect(row.from).toBe(`GRIN Taxonomy, USDA Agricultural Research Service, as GBIF hosts it, ${GRIN_VERSION}`);
    expect(row.licence).toEqual([['CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'], LIC.slice('CC0 1.0</a>'.length)]);
    expect(data).toContain('{#each data.licences as r (r.from)}<tr id={r.id}>');
    expect(data).toContain('<p id="grin-names">');
    expect(data).toContain('Neither list says that GRIN holds no other name a reader would object to');
    expect(data).toContain('a word not on that list was not looked for');
    // Round 308: the names rule holds for GRIN's names as for every source's, and the lists are said where they hold a name.
    expect(data).toContain('The <a href="#names-rule">names rule</a> above holds for them as for every source.');
    expect(DATASET_SOURCES.find((s) => s.name.startsWith('GRIN Taxonomy'))?.license).toBe('https://creativecommons.org/publicdomain/zero/1.0/');
  });
  it('the two lists\' counts, each in a sentence that is true of the list whatever it holds', () => {
    expect(excludedWords(0)).toBe('No name of GRIN\'s has been excluded by the site\'s owner.');
    expect(excludedWords(1)).toBe('One name of GRIN\'s is kept out of the search: the site\'s owner has excluded it.');
    expect(excludedWords(12)).toBe('12 names of GRIN\'s are kept out of the search: the site\'s owner has excluded them.');
    expect(waitingWords(0)).toBe('None is waiting for his answer.');
    expect(waitingWords(1)).toBe('One more is kept out until he has ruled on it.');
    expect(waitingWords(7)).toBe('7 more are kept out until he has ruled on them.');
  });
  it('the day the file was read, with that day\'s counts; nothing before the file is made', () => {
    expect(grinReadWords({ version: null, day: null, names: 0, pages: 0, indexPages: 0 })).toBe('');
    expect(grinReadWords({ version: 'version of 13 December 2026', day: '2026-12-17', names: 30456, pages: 16190, indexPages: 72372 })).toBe('GRIN\'s file, version of 13 December 2026, was read on 17 December 2026: it gave 30,456 English names for 16,190 of the 72,372 pages the reference had that day. A page added since has none of GRIN\'s names until the file is read again.');
  });
  it('one version on the card and the pages; /about/data\'s rows, the sources list and the NOTICE name GRIN', () => {
    expect(LIST_CARDS.find((c) => c.id === 'grin-names')!.version).toBe(GRIN_VERSION);
    expect(SOURCES).toContain('GRIN Taxonomy');
    expect(LICENCE_ROWS.some((r) => r.from.startsWith('GRIN Taxonomy'))).toBe(true); // round 333: the footer counts the rows
    expect(readFileSync('NOTICE', 'utf8')).toMatch(/GRIN Taxonomy, USDA Agricultural Research Service, as GBIF hosts it,[\s\S]*scripts\/grin-names\.txt[\s\S]*CC0 1\.0 by GBIF's record of the dataset/);
  });
  it('the names file, once made, is the one the day file describes', () => {
    const on = JSON.parse(readFileSync(GRIN_NAMES_ON_FILE, 'utf8'));
    if (!existsSync(GRIN_NAMES_FILE)) { expect(on.day).toBeNull(); return; }
    const g = parseGrinNames(readFileSync(GRIN_NAMES_FILE, 'utf8'))!;
    expect(g).not.toBeNull();
    expect(on).toMatchObject({ version: g.version, day: g.day, pages: g.pages.size, names: [...g.pages.values()].reduce((a, b) => a + b.length, 0) });
    expect(g.version).toBe(GRIN_VERSION);
    expect(g.sha256).toBe(LIST_CARDS.find((c) => c.id === 'grin-names')!.files[0].sha256);
  });
});
