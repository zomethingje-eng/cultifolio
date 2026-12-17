/**
 * Round 300 (DATA-1 part 6, item 2): the habitat words on wild records, code and unit tests only; nothing reaches a page.
 * Proves, on made-up rows and a zip made here (no archive is read):
 * 1. The reader takes a column map: a DWCA header and an SQL download's lowercase one give the same rows; a missing column
 *    stops it; locality is never read (a "Gypsum Mine" locality is no hit).
 * 2. Licence by record: CC0 and CC BY (GBIF's names or a URL) kept; NC, BY-SA, none left out. Wild as the build reads it:
 *    no living specimen, nothing introduced, naturalised, cultivated or managed.
 * 3. A record goes to its pages by the build's keys: a page's own key, another key a page reads, that key's exceptions
 *    (`readsUnderKey`), and the keys under another (`recordKeys`); one record on two pages gives a row on each.
 * 4. The withheld file takes every mapped record with dataGeneralizations or informationWithheld, whatever its licence
 *    or notes; the notes file only wild, open, noted ones.
 * 5. One collection counts once: one collector (names in any order), number and day across herbaria; another number or
 *    day is another collection; a record missing one is its own.
 * 6. The matcher: whole word, stem and phrase; a look-alike never counts ("sandstone" is no "sand"); a negating word
 *    within N words before, in its clause, skips the hit; beyond N or past a comma it counts; accents and case folded as the entry says.
 * 7. The page's states: under 3 notes nothing; 3 to 9 quotations only; 10 and over the line as part 6.2 writes it; at
 *    most two quotations, word for word, each linked to its record.
 * 8. The pass writes the same rows from a DWCA zip and an SQL zip, stops at a byte limit, and the pilot's sample is even
 *    by genus and term, the same each run for a seed, with the stand-in mark and the settings at the head of every output.
 * On 27396b7d (main) every test FAILED: none of the modules exists there (habitat-records.ts, habitat-words.ts,
 * scripts/lists/zip-member.ts, habitat-pass.ts, habitat-pilot.ts), and build.ts and bulk.ts export neither
 * `readsUnderKey` nor `recordKeys`.
 */
import { describe, it, expect } from 'vitest';
import { deflateRawSync } from 'node:zlib';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { columnMap, pick, isWild, isOpenRecord, pageMap, pagesOf, rowsOf, noteRow, collectionKey, collections, NOTES_HEADER, type HabitatField, type NoteRow } from '../../src/lib/dossier/habitat-records';
import { matchNote, pageHabitat, habitatLine, collectionHits, settingsLine, DEFAULT_SETTINGS, type WordList, type WordEntry } from '../../src/lib/dossier/habitat-words';
import { memberStream, zipEntries } from '../../scripts/lists/zip-member';
import { pass } from '../../scripts/lists/habitat-pass';
import { pilot, sampleHits, outputHead, type PilotHit } from '../../scripts/lists/habitat-pilot';

const DWCA = ['gbifID', 'license', 'locality', 'institutionCode', 'catalogNumber', 'basisOfRecord', 'recordNumber', 'recordedBy', 'establishmentMeans', 'degreeOfEstablishment', 'occurrenceRemarks', 'eventDate', 'habitat', 'fieldNotes', 'decimalLatitude', 'decimalLongitude', 'informationWithheld', 'dataGeneralizations', 'taxonKey', 'acceptedTaxonKey', 'speciesKey'];
type Rec = Partial<Record<HabitatField | 'locality', string>>;
const line = (cols: string[], r: Rec) => cols.map((c) => (r as Record<string, string>)[c] ?? '').join('\t');
const base: Rec = { gbifID: '1', license: 'CC_BY_4_0', basisOfRecord: 'PRESERVED_SPECIMEN', speciesKey: '100', taxonKey: '100', acceptedTaxonKey: '100', recordedBy: 'D.J. Pinkava', recordNumber: '123', eventDate: '1970-05-01', institutionCode: 'ASU', catalogNumber: 'A1', decimalLatitude: '31.1', decimalLongitude: '-104.2' };
const rec = (r: Rec) => pick(line(DWCA, { ...base, ...r }), columnMap(DWCA.join('\t')));

const E = (term: string, x: Partial<WordEntry> = {}): WordEntry => ({ term, lang: 'en', group: 'rock', shown: term, match: 'word', ...x });
const LIST: WordList = {
  version: 'test list', standin: "stand-in, not the reviewer's",
  entries: [E('limestone', { match: 'stem' }), E('sand', { group: 'soil material', match: 'stem', not: ['sandstone', 'sandstones'] }), E('sandstone', { match: 'stem' }), E('under shrubs', { group: 'microsite', match: 'phrase' }), E('caliza', { lang: 'es', shown: 'limestone' }), E('Kalk', { lang: 'de', shown: 'limestone', fold: { case: false } }), E('gypsum')],
  negation: [{ word: 'not', lang: 'en' }, { word: 'no', lang: 'en' }]
};
const terms = (note: string, s = DEFAULT_SETTINGS) => matchNote(note, LIST, s).map((h) => h.entry.term);

describe('r300a 1: the column map; locality never read', () => {
  it('a DWCA header and an SQL one (lowercase, another order) give the same fields', () => {
    const sqlCols = [...DWCA].reverse().map((c) => c.toLowerCase());
    const r: Rec = { ...base, habitat: 'On limestone', occurrenceRemarks: 'r', fieldNotes: 'f' };
    expect(pick(line(sqlCols, Object.fromEntries(Object.entries(r).map(([k, v]) => [k.toLowerCase(), v])) as Rec), columnMap(sqlCols.join('\t')))).toEqual(pick(line(DWCA, r), columnMap(DWCA.join('\t'))));
  });
  it('a file missing a field stops the reader, naming it', () => {
    expect(() => columnMap(DWCA.filter((c) => c !== 'fieldNotes').join('\t'))).toThrow(/fieldNotes/);
  });
  it('a "Gypsum Mine" locality is in no row and no hit', () => {
    const r = rec({ locality: 'Gypsum Mine, 3 km N', habitat: 'Open slope' });
    expect(Object.values(r).join(' ')).not.toMatch(/Gypsum/);
    const rows = rowsOf(r, ['k1']).notes;
    expect(rows.join(' ')).not.toMatch(/Gypsum/);
    expect(terms(rows.map(noteRow).map((x) => x.habitat).join(' '))).toEqual([]);
  });
});

describe('r300a 2: licence by record; wild as the build reads it', () => {
  it('CC0 and CC BY kept in either spelling; NC, BY-SA and none left out', () => {
    for (const l of ['CC0_1_0', 'CC_BY_4_0', 'http://creativecommons.org/licenses/by/4.0/legalcode', 'http://creativecommons.org/publicdomain/zero/1.0/legalcode']) expect(isOpenRecord(l), l).toBe(true);
    for (const l of ['CC_BY_NC_4_0', 'http://creativecommons.org/licenses/by-nc/4.0/', 'CC_BY_SA_4_0', '']) expect(isOpenRecord(l), l).toBe(false);
    expect(rowsOf(rec({ license: 'CC_BY_NC_4_0', habitat: 'limestone' }), ['k1']).why).toBe('not CC0 or CC BY');
  });
  it('living specimens and introduced, naturalised, cultivated or managed ones are not wild', () => {
    expect(isWild(rec({}))).toBe(true);
    expect(isWild(rec({ basisOfRecord: 'LIVING_SPECIMEN' }))).toBe(false);
    expect(isWild(rec({ establishmentMeans: 'INTRODUCED' }))).toBe(false);
    expect(isWild(rec({ degreeOfEstablishment: 'managed' }))).toBe(false);
    expect(isWild(rec({ establishmentMeans: 'NATIVE' }))).toBe(true);
  });
});

describe("r300a 3: a record's pages, by the build's keys", () => {
  const map = pageMap([
    { page: 'k1', gbif: 100 },
    { page: 'k2', gbif: 200, keys: [{ key: 300, left: { keys: [301] } }] },
    { page: 'k3', gbif: 100 },
    { page: 'k4', gbif: 400 }
  ]);
  it("the page's own key, every record; two pages on one key, a row on each", () => {
    expect(pagesOf(rec({}), map)).toEqual(['k1', 'k3']);
    expect(rowsOf(rec({ habitat: 'x' }), pagesOf(rec({}), map)).notes.map((l) => noteRow(l).page)).toEqual(['k1', 'k3']);
  });
  it("another key a page reads, without its exceptions, and only with a taxon key named there", () => {
    expect(pagesOf(rec({ speciesKey: '300', taxonKey: '300', acceptedTaxonKey: '300' }), map)).toEqual(['k2']);
    expect(pagesOf(rec({ speciesKey: '300', taxonKey: '301', acceptedTaxonKey: '300' }), map)).toEqual([]);
    expect(pagesOf(rec({ speciesKey: '300', taxonKey: '', acceptedTaxonKey: '' }), map)).toEqual([]);
  });
  it('a key under another (recordKeys): a record of the taxon reaches the page that reads the other key', () => {
    expect(pagesOf(rec({ speciesKey: '', taxonKey: '999', acceptedTaxonKey: '999' }), map, new Map([[999, [400]]]))).toEqual(['k4']);
    expect(pagesOf(rec({ speciesKey: '', taxonKey: '999', acceptedTaxonKey: '999' }), map)).toEqual([]);
  });
});

describe('r300a 4: the two files', () => {
  it('a mapped record with a generalisation or withheld field is in the withheld file whatever else', () => {
    const r = rowsOf(rec({ license: 'CC_BY_NC_4_0', dataGeneralizations: 'Coordinates rounded to 0.1', informationWithheld: 'location' }), ['k1', 'k2']);
    expect(r.notes).toEqual([]);
    expect(r.withheld).toEqual(['1\tk1\tdataGeneralizations\tCoordinates rounded to 0.1', '1\tk2\tdataGeneralizations\tCoordinates rounded to 0.1', '1\tk1\tinformationWithheld\tlocation', '1\tk2\tinformationWithheld\tlocation']);
  });
  it('no page: no row in either; no note: why says so', () => {
    expect(rowsOf(rec({ informationWithheld: 'x' }), [])).toEqual({ notes: [], withheld: [], why: 'no page' });
    expect(rowsOf(rec({}), ['k1']).why).toBe('no note');
  });
  it('a kept row holds the three fields as written, the collection fields and the link', () => {
    const [l] = rowsOf(rec({ habitat: 'On limestone ledges', occurrenceRemarks: 'Flowers pink', fieldNotes: 'Abundant' }), ['k1']).notes;
    expect(noteRow(l)).toMatchObject({ gbifID: '1', page: 'k1', license: 'CC_BY_4_0', habitat: 'On limestone ledges', occurrenceRemarks: 'Flowers pink', fieldNotes: 'Abundant', recordedBy: 'D.J. Pinkava', recordNumber: '123', eventDate: '1970-05-01', institutionCode: 'ASU', link: 'https://www.gbif.org/occurrence/1' });
    expect(l.split('\t')).toHaveLength(NOTES_HEADER.length);
  });
});

describe('r300a 5: one collection counts once', () => {
  const nr = (x: Partial<NoteRow>): NoteRow => noteRow(rowsOf(rec({ habitat: 'h', ...x } as Rec), ['k1']).notes[0]);
  it('one collector, number and day at two herbaria is one; names in another order and case too', () => {
    const a = nr({ gbifID: '5', recordedBy: 'Pinkava, D. J.', institutionCode: 'ASU', eventDate: '1970-05-01T00:00:00' }), b = nr({ gbifID: '3', recordedBy: 'D.J. PINKAVA', institutionCode: 'MO' });
    expect(collectionKey(a)).toBe(collectionKey(b));
    expect(collections([a, b]).map((g) => g.map((r) => r.gbifID))).toEqual([['3', '5']]);
  });
  it('another number or day is another collection; a record missing one is its own', () => {
    expect(collections([nr({ gbifID: '1' }), nr({ gbifID: '2', recordNumber: '124' }), nr({ gbifID: '3', eventDate: '1970-05-02' })])).toHaveLength(3);
    expect(collections([nr({ gbifID: '1', recordNumber: '' }), nr({ gbifID: '2', recordNumber: '' })])).toHaveLength(2);
  });
});

describe('r300a 6: the matcher', () => {
  it('whole word, stem, phrase', () => {
    expect(terms('On gypsum hills')).toEqual(['gypsum']);
    expect(terms('gypsumlike crust')).toEqual([]);
    expect(terms('Limestones and sandy flats')).toEqual(['limestone', 'sand']);
    expect(terms('growing under shrubs')).toEqual(['under shrubs']);
    expect(terms('under some shrubs')).toEqual([]);
  });
  it('a look-alike never counts: sandstone is sandstone, not sand', () => {
    expect(terms('sandstone ledges')).toEqual(['sandstone']);
  });
  it('a negating word within N words before skips the hit; beyond N it counts; N is a setting', () => {
    expect(terms('not on limestone')).toEqual([]);
    expect(terms('no sand here, on limestone')).toEqual(['limestone']);
    expect(terms('no sand here on limestone')).toEqual([]);
    expect(terms('not seen in the dry season on limestone')).toEqual(['limestone']);
    expect(terms('not seen in the dry season on limestone', { ...DEFAULT_SETTINGS, window: 7 })).toEqual([]);
  });
  it('accents and case folded as the entry says', () => {
    expect(terms('Sobre CALIZA')).toEqual(['caliza']);
    expect(terms('Sobre cáliza')).toEqual(['caliza']);
    expect(terms('auf Kalk')).toEqual(['Kalk']);
    expect(terms('auf kalk')).toEqual([]);
  });
});

describe("r300a 7: the page's states and line", () => {
  const nr = (id: number, habitat: string): NoteRow => noteRow(rowsOf(rec({ gbifID: String(id), recordNumber: String(id), habitat }), ['k1']).notes[0]);
  const page = (notes: string[]) => pageHabitat(collectionHits(collections(notes.map((h, i) => nr(i + 1, h))), LIST), LIST);
  it('under 3 notes, nothing', () => {
    expect(page(['On limestone', 'On sand'])).toEqual({ state: 'nothing', n: 2 });
  });
  it('3 to 9, quotations only: at most two, word for word, each linked', () => {
    const p = page(['Rocky slope', 'Crevices of limestone, with Agave', 'Deep sand', 'On limestone']);
    expect(p).toEqual({ state: 'quotations', n: 4, quotations: [{ words: 'Crevices of limestone, with Agave', link: 'https://www.gbif.org/occurrence/2', gbifID: '2' }, { words: 'Deep sand', link: 'https://www.gbif.org/occurrence/3', gbifID: '3' }] });
  });
  it('10 and over, the line as part 6.2 writes it', () => {
    const p = page([...Array(7).fill('On limestone'), ...Array(3).fill('sandy wash'), 'grassland', 'meadow']);
    expect(p.state).toBe('line');
    expect(p.state === 'line' && p.line).toBe('Of 12 wild records with a habitat note, 7 mention limestone and 3 sand.');
    expect(p.state === 'line' && p.quotations).toHaveLength(2);
  });
  it('one collection mentioning a term reads "mentions"; a language twice is still one collection', () => {
    expect(habitatLine(11, [{ shown: 'limestone', k: 1 }])).toBe('Of 11 wild records with a habitat note, 1 mentions limestone.');
    const p = page([...Array(9).fill('meadow'), 'On limestone (caliza)']);
    expect(p.state === 'line' && p.line).toBe('Of 10 wild records with a habitat note, 1 mentions limestone.');
  });
});

/** A zip of one deflated member, made here: the reader's own format, small. */
function zipOf(name: string, text: string): string {
  const data = deflateRawSync(Buffer.from(text, 'utf8')), nb = Buffer.from(name);
  const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(8, 8); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(Buffer.byteLength(text), 22); local.writeUInt16LE(nb.length, 26);
  const cd = Buffer.alloc(46); cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(8, 10); cd.writeUInt32LE(data.length, 20); cd.writeUInt32LE(Buffer.byteLength(text), 24); cd.writeUInt16LE(nb.length, 28); cd.writeUInt32LE(0, 42);
  const cdAt = 30 + nb.length + data.length, cdLen = 46 + nb.length;
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(cdLen, 12); end.writeUInt32LE(cdAt, 16);
  const p = join(mkdtempSync(join(tmpdir(), 'r300a-')), 'x.zip');
  writeFileSync(p, Buffer.concat([local, nb, data, cd, nb, end]));
  return p;
}
const sink = () => { const a: string[] = []; return { a, write: (l: string) => void a.push(l) }; };

describe('r300a 8: the pass and the pilot', () => {
  const recs: Rec[] = [
    { ...base, gbifID: '1', habitat: 'On limestone' },
    { ...base, gbifID: '2', habitat: 'Sandy flats', license: 'CC_BY_NC_4_0', informationWithheld: 'Coordinates withheld' },
    { ...base, gbifID: '3', speciesKey: '7', taxonKey: '7', acceptedTaxonKey: '7', habitat: 'Not mapped' },
    { ...base, gbifID: '4', occurrenceRemarks: 'Crevices', basisOfRecord: 'LIVING_SPECIMEN' }
  ];
  const map = pageMap([{ page: 'k1', gbif: 100 }]);
  it('a DWCA zip and an SQL zip give the same rows; counts say why each was left', async () => {
    const sqlCols = DWCA.map((c) => c.toLowerCase()).reverse();
    const dwca = zipOf('occurrence.txt', [DWCA.join('\t'), ...recs.map((r) => line(DWCA, r))].join('\n') + '\n');
    const sql = zipOf('0006111.csv', [sqlCols.join('\t'), ...recs.map((r) => line(sqlCols, Object.fromEntries(Object.entries(r).map(([k, v]) => [k.toLowerCase(), v])) as Rec))].join('\n'));
    expect(zipEntries(dwca).map((e) => e.name)).toEqual(['occurrence.txt']);
    const run = async (zip: string, member: string | ((n: string) => boolean)) => { const n = sink(), w = sink(); const c = await pass(memberStream(zip, member).stream, map, new Map(), { notes: n, withheld: w, stamp: 's' }); return { n: n.a, w: w.a, c }; };
    const a = await run(dwca, 'occurrence.txt'), b = await run(sql, (n) => n.endsWith('.csv'));
    expect(b.n).toEqual(a.n);
    expect(b.w).toEqual(a.w);
    expect(a.n.slice(2).map((l) => noteRow(l).gbifID)).toEqual(['1']);
    expect(a.w.slice(2)).toEqual(['2\tk1\tinformationWithheld\tCoordinates withheld']);
    expect(a.c).toMatchObject({ records: 4, kept: 1, why: { 'no page': 1, 'not wild': 1, 'not CC0 or CC BY': 1, 'no note': 0 } });
  });
  it('a byte limit stops the pass early', async () => {
    const many = zipOf('occurrence.txt', [DWCA.join('\t'), ...Array.from({ length: 5000 }, (_, i) => line(DWCA, { ...base, gbifID: String(i + 1), habitat: 'On limestone' }))].join('\n'));
    const n = sink();
    const c = await pass(memberStream(many, 'occurrence.txt').stream, map, new Map(), { notes: n, withheld: sink(), stamp: 's' }, { limitBytes: 1000 });
    expect(c.records).toBeLessThan(5000);
    expect(c.records).toBeGreaterThan(0);
  });
  it("the sample: even by genus and term, the same for a seed, n at most; random is a setting", () => {
    const hits: PilotHit[] = [];
    for (const genus of ['Aloe', 'Agave']) for (const shown of ['limestone', 'sand']) for (let i = 0; i < (genus === 'Aloe' && shown === 'sand' ? 50 : 5); i++) hits.push({ genus, page: 'k', gbifID: `${genus}${shown}${i}`, link: '', term: shown, shown, lang: 'en', group: 'rock', matched: shown, note: shown });
    const s = sampleHits(hits, { n: 16, how: 'even', seed: 300 });
    expect(s).toHaveLength(16);
    const cell = (g: string, t: string) => s.filter((h) => h.genus === g && h.shown === t).length;
    expect([cell('Agave', 'limestone'), cell('Agave', 'sand'), cell('Aloe', 'limestone'), cell('Aloe', 'sand')]).toEqual([4, 4, 4, 4]);
    expect(sampleHits(hits, { n: 16, how: 'even', seed: 300 })).toEqual(s);
    expect(sampleHits(hits, { n: 16, how: 'even', seed: 301 })).not.toEqual(s);
    expect(sampleHits(hits, { n: 300, how: 'random', seed: 1 })).toHaveLength(hits.length);
  });
  it('every output opens with the stand-in mark and the settings; unmatched notes are kept apart', () => {
    const head = outputHead(LIST, { window: 4, twoLanguages: 'term' }, { n: 300, how: 'even', seed: 300 });
    expect(head[0]).toMatch(/^# STAND-IN, NOT THE REVIEWER'S/);
    expect(head[1]).toBe("# settings: word list test list (stand-in, not the reviewer's); negation window 4 words; a note in two languages counts once a term; sample 300 hits, evenly by genus and term, seed 300");
    expect(settingsLine(LIST, { window: 2, twoLanguages: 'language' })).toMatch(/window 2 words; .* once a language$/);
    const rows = [1, 2, 3].map((i) => noteRow(rowsOf(rec({ gbifID: String(i), recordNumber: String(i), habitat: i === 3 ? 'Meadow' : 'On limestone' }), ['k1']).notes[0]));
    const p = pilot(rows, new Map([['k1', 'Aloe vera']]), LIST, DEFAULT_SETTINGS, { n: 300, how: 'even', seed: 300 });
    expect(p.hits.map((h) => h.gbifID)).toEqual(['1', '2']);
    expect(p.unmatched.map(([note, u]) => [note, u.n])).toEqual([['Meadow', 1]]);
    expect(p.genera).toEqual([{ genus: 'Aloe', pages: 1, withNotes: 1, records: 3, collections: 3, withHit: 2, nothing: 0, quotations: 1, line: 0 }]);
  });
  it("the stand-in list's file is marked so, and every entry is of a group and a match the code knows", () => {
    const list = JSON.parse(readFileSync('scripts/lists/habitat-words-standin.json', 'utf8')) as WordList;
    expect(list.standin).toBe("stand-in, not the reviewer's");
    for (const e of list.entries) { expect(['rock', 'soil material', 'microsite', 'growth form']).toContain(e.group); expect(['word', 'stem', 'phrase']).toContain(e.match); }
  });
});
