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
 * 6. The matcher passes every one of the reviewer's 144 test notes (version 1, scripts/lists/habitat-words/), each its own
 *    test; a record counts once a term across fields and languages; "limestone and sand" is one hit for each; a generic
 *    term gives way to a named one of its group across the record's fields; a question mark and a clause's end are read.
 * 7. The page's words by reply 11, part 6: under 3 notes nothing, with the foot's reason; 3 to 9 quotations only; 10 and
 *    over the line with three terms at most, the commonest first, a term named only from three records; the credit and
 *    the index fact; at most two quotations, each the field whole, linked to its record.
 * 8. The pass writes the same rows from a DWCA zip and an SQL zip and stops at a byte limit; the 300 are 20 a genus, then
 *    60 from rows with no English, then the shortfall at random, the same for a seed; 100 skips across the reasons; the
 *    list's files agree with their version and its log; the pass names its source (the archive's day, the SQL
 *    download's key) and its .done line holds rows read, rows kept and each file's SHA-256; the reviewer's question on
 *    clauses rests on a note the matcher reads as the question says; each skip reason names its rule in the list.
 * On 27396b7d (main) every test FAILED: none of the modules exists there (habitat-records.ts, habitat-words.ts,
 * scripts/lists/zip-member.ts, habitat-pass.ts, habitat-pilot.ts), and build.ts and bulk.ts export neither
 * `readsUnderKey` nor `recordKeys`.
 */
import { describe, it, expect } from 'vitest';
import { deflateRawSync } from 'node:zlib';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { columnMap, pick, isWild, isOpenRecord, pageMap, pagesOf, rowsOf, noteRow, collectionKey, collections, NOTES_HEADER, WITHHELD_HEADER, type HabitatField, type NoteRow } from '../../src/lib/dossier/habitat-records';
import { matcherOf, parseCsv, pageHabitat, habitatLine, habitatFact, habitatFootReason, habitatCredit, habitatUnnamed, quotable, pickQuotations, namedTerms, type CollectionTerms, type WordSettings, type QuoteCandidate } from '../../src/lib/dossier/habitat-words';
import { memberStream, zipEntries, lines } from '../../scripts/lists/zip-member';
import { Readable } from 'node:stream';
import { pass, sourceOf, fileDigest, doneLine } from '../../scripts/lists/habitat-pass';
import { pilot, sampleHits, sampleSkips, outputHead, PILOT_GENERA, CLAUSE_QUESTION, RULE_IN_LIST, tenPages, TEN_PAGES_MARK, noteText, type PilotHit, type PilotSkip, type RangeVerdict } from '../../scripts/lists/habitat-pilot';

const DWCA = ['gbifID', 'license', 'locality', 'institutionCode', 'catalogNumber', 'basisOfRecord', 'recordNumber', 'recordedBy', 'establishmentMeans', 'degreeOfEstablishment', 'occurrenceRemarks', 'eventDate', 'habitat', 'fieldNotes', 'decimalLatitude', 'decimalLongitude', 'informationWithheld', 'dataGeneralizations', 'taxonKey', 'acceptedTaxonKey', 'speciesKey', 'datasetKey', 'countryCode', 'stateProvince', 'coordinateUncertaintyInMeters'];
type Rec = Partial<Record<HabitatField | 'locality', string>>;
const line = (cols: string[], r: Rec) => cols.map((c) => (r as Record<string, string>)[c] ?? '').join('\t');
const base: Rec = { gbifID: '1', license: 'CC_BY_4_0', basisOfRecord: 'PRESERVED_SPECIMEN', speciesKey: '100', taxonKey: '100', acceptedTaxonKey: '100', recordedBy: 'D.J. Pinkava', recordNumber: '123', eventDate: '1970-05-01', institutionCode: 'ASU', catalogNumber: 'A1', decimalLatitude: '31.1', decimalLongitude: '-104.2' };
const rec = (r: Rec) => pick(line(DWCA, { ...base, ...r }), columnMap(DWCA.join('\t')));

const DIR = 'scripts/lists/habitat-words/';
const M = matcherOf(readFileSync(`${DIR}habitat-words-v1.csv`, 'utf8'), readFileSync(`${DIR}habitat-words-v1.json`, 'utf8'));
/** Version 1.1, the reviewer's of reply 14; the plant's-name rule takes the tests' own ten genera (the settings' genera_for_tests). */
const M11 = matcherOf(readFileSync(`${DIR}habitat-words-v1.1.csv`, 'utf8'), readFileSync(`${DIR}habitat-words-v1.1.json`, 'utf8'));
/** Version 1.2, the reviewer's of reply 19: the list the build uses. */
const M12 = matcherOf(readFileSync(`${DIR}habitat-words-v1.2.csv`, 'utf8'), readFileSync(`${DIR}habitat-words-v1.2.json`, 'utf8'));
/** Version 1.3, the reviewer's of reply 21: 1.2's rows and the links rule. */
const M13 = matcherOf(readFileSync(`${DIR}habitat-words-v1.3.csv`, 'utf8'), readFileSync(`${DIR}habitat-words-v1.3.json`, 'utf8'));
/** Version 1.4, the reviewer's of reply 24: 1.2's rows, the links rule, and rule (e) giving way before a compass word. */
const M14 = matcherOf(readFileSync(`${DIR}habitat-words-v1.4.csv`, 'utf8'), readFileSync(`${DIR}habitat-words-v1.4.json`, 'utf8'));
/** Version 1.5, D150's rule applied by round 347's count: 38 of 1.4's "leave out" rows take "ignore". The list the build uses. */
const M15 = matcherOf(readFileSync(`${DIR}habitat-words-v1.5.csv`, 'utf8'), readFileSync(`${DIR}habitat-words-v1.5.json`, 'utf8'));
const terms = (note: string) => M.termsOf(note);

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

describe("r300a 4b: version 1.1's columns in the notes file; the withheld file as it was", () => {
  it('a notes row ends with the dataset, country, state and uncertainty; a withheld row keeps its four columns', () => {
    const r = rowsOf(rec({ habitat: 'On limestone', datasetKey: 'd-1', countryCode: 'MX', stateProvince: 'Coahuila', coordinateUncertaintyInMeters: '250', informationWithheld: 'location rounded' }), ['k1']);
    expect(NOTES_HEADER.slice(-4)).toEqual(['datasetKey', 'countryCode', 'stateProvince', 'coordinateUncertaintyInMeters']);
    expect(noteRow(r.notes[0])).toMatchObject({ datasetKey: 'd-1', countryCode: 'MX', stateProvince: 'Coahuila', coordinateUncertaintyInMeters: '250', link: 'https://www.gbif.org/occurrence/1' });
    expect(WITHHELD_HEADER).toEqual(['gbifID', 'page', 'field', 'value']);
    expect(r.withheld).toEqual(['1\tk1\tinformationWithheld\tlocation rounded']);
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

describe("r300a 6: the reviewer's 144 test notes, and counting by record", () => {
  const tests = parseCsv(readFileSync(`${DIR}habitat-words-v1-tests.csv`, 'utf8'));
  it('the test file holds 144 notes', () => expect(tests).toHaveLength(144));
  it.each(tests.map((t) => [t.id, t.note, t.terms] as const))('%s: %j gives %j', (_id, note, want) => {
    expect(terms(note)).toEqual(want.split('|').filter(Boolean).sort());
  });
  it('a record counts once a term, across its fields and languages; two terms in one note, one hit each', () => {
    const r = M.matchRecord([{ field: 'habitat', text: 'On limestone and sand' }, { field: 'occurrenceRemarks', text: 'sur calcaire' }]);
    expect([...r.terms.keys()].sort()).toEqual(['limestone', 'sand']);
    expect(r.terms.get('limestone')!.field).toBe('habitat');
  });
  it("a generic term gives way to a named one of its group in another field of the record", () => {
    expect([...M.matchRecord([{ field: 'habitat', text: 'rocky slope' }]).terms.keys()]).toEqual(['rock, kind not given']);
    expect([...M.matchRecord([{ field: 'habitat', text: 'rocky slope' }, { field: 'fieldNotes', text: 'granite' }]).terms.keys()]).toEqual(['granite']);
  });
  it('each skip is logged with its reason', () => {
    expect(M.matchField('not on limestone').skips.map((s) => [s.term, s.reason])).toEqual([['limestone', 'negated']]);
    expect(M.matchField('limestone?').skips.map((s) => s.reason)).toEqual(['question mark']);
  });
});

describe("r300a 6b: version 1.1's 193 test notes (reply 14), each by its field, and what 1.1 adds", () => {
  const tests = parseCsv(readFileSync(`${DIR}habitat-words-v1.1-tests.csv`, 'utf8'));
  it('the test file holds 193 notes, version 1\'s 144 among them', () => {
    expect(tests).toHaveLength(193);
    const v1 = new Set(parseCsv(readFileSync(`${DIR}habitat-words-v1-tests.csv`, 'utf8')).map((t) => t.note));
    expect(tests.filter((t) => v1.has(t.note)).length).toBeGreaterThanOrEqual(140);
  });
  it.each(tests.map((t) => [t.id, t.field, t.note, t.terms, t.left_out] as const))('%s (%s): %j gives %j, left out %j', (_id, field, note, want, left) => {
    const r = M11.matchRecord([{ field, text: note }]);
    expect([...r.terms.keys()].sort()).toEqual(want.split('|').filter(Boolean).sort());
    expect([...r.leftOut.keys()].sort()).toEqual(left.split('|').filter(Boolean).sort());
  });
  it('a record hitting "leave out" counts no term, whatever else it holds, across its fields; negation keeps it in', () => {
    const r = M11.matchRecord([{ field: 'habitat', text: 'On limestone ledges' }, { field: 'occurrenceRemarks', text: 'Cultivated' }]);
    expect([...r.terms.keys()]).toEqual([]);
    expect([...r.leftOut.keys()]).toEqual(['cultivated']);
    expect([...M11.matchRecord([{ field: 'habitat', text: 'No cultivada; sobre caliza' }]).leftOut.keys()]).toEqual([]);
  });
  it('a row with a field is tried in that field only: "garden" in the remarks is a herbarium\'s name', () => {
    expect([...M11.matchRecord([{ field: 'occurrenceRemarks', text: 'Missouri Botanical Garden' }]).leftOut.keys()]).toEqual([]);
    expect([...M11.matchRecord([{ field: 'habitat', text: 'garden' }]).leftOut.keys()]).toEqual(['cultivated']);
  });
  it('an accent may be missing from a note, never added; the plant\'s name and the form are skipped with their reasons', () => {
    expect(M11.termsOf('Blandingsløvskov med bøg langs sti')).toEqual([]);
    expect(M11.termsOf('suelo calcareo')).toEqual(M11.termsOf('suelo calcáreo'));
    expect(M11.matchField('Community dominated by Orontium aquaticum').skips.map((x) => x.reason)).toEqual(['plant name']);
    expect([...new Set(M11.matchField('Soil Texture: Sand Comments: None', 'occurrenceRemarks').hits.map((h) => h.term))]).toEqual(['sand']);
  });
  it('version 1 still passes its own 144 by the same code', () => {
    for (const t of parseCsv(readFileSync(`${DIR}habitat-words-v1-tests.csv`, 'utf8'))) expect(terms(t.note), t.id).toEqual(t.terms.split('|').filter(Boolean).sort());
  });
});

describe("r300a 6c: version 1.2's 203 test notes (reply 19), and what 1.2 adds", () => {
  const tests = parseCsv(readFileSync(`${DIR}habitat-words-v1.2-tests.csv`, 'utf8'));
  it('the test file holds 203 notes', () => expect(tests).toHaveLength(203));
  it.each(tests.map((t) => [t.id, t.field, t.note, t.terms, t.left_out] as const))('%s (%s): %j gives %j, left out %j', (_id, field, note, want, left) => {
    const r = M12.matchRecord([{ field, text: note }]);
    expect([...r.terms.keys()].sort()).toEqual(want.split('|').filter(Boolean).sort());
    expect([...r.leftOut.keys()].sort()).toEqual(left.split('|').filter(Boolean).sort());
  });
  it('rule (e): "Boulder, Colorado" is a place; a named rock before a comma is not; a "?" before a word skips it', () => {
    expect(M12.matchField('Herbarium of the University of Colorado; Boulder, Colorado').skips.map((x) => x.reason)).toContain('geographic name (e)');
    expect(M12.termsOf('(?sandstone)')).toEqual([]);
    expect(M12.termsOf('Greenriver Shale Formation')).toEqual(['shale']);
  });
  it('an "ignore" phrase takes its words and counts nothing', () => {
    expect(M12.termsOf('Brejo de Altitude')).toEqual([]);
  });
  it("the line in each term's in_line words; the index fact by the term", () => {
    expect(M12.inLine.get('rocky ground')).toBe('rocky ground');
    const line = habitatLine(73, [{ term: 'rocky ground', k: 20 }, { term: 'sand', k: 11 }, { term: 'road cut', k: 9 }], M12.inLine);
    expect(line).toBe(`Of 73 wild records with a habitat note, 20 mention rocky ground, 11 sand and 9 ${M12.inLine.get('road cut')}.`);
    expect(habitatLine(11, [{ term: 'epiphyte', k: 3 }], M12.inLine)).toBe(`Of 11 wild records with a habitat note, 3 mention ${M12.inLine.get('epiphyte')}.`);
  });
});

describe("r300a 6d: version 1.3's 205 test notes (reply 21): a web address takes no terms", () => {
  const tests = parseCsv(readFileSync(`${DIR}habitat-words-v1.3-tests.csv`, 'utf8'));
  it('the test file holds 205 notes; the rows are 1.2\'s byte for byte', () => {
    expect(tests).toHaveLength(205);
    // The repo keeps text files with LF line ends (.gitattributes), so the rows are compared line by line.
    const lf = (f: string) => readFileSync(`${DIR}${f}`, 'utf8').replace(/\r\n/g, '\n');
    expect(lf('habitat-words-v1.3.csv')).toBe(lf('habitat-words-v1.2.csv'));
  });
  it.each(tests.map((t) => [t.id, t.field, t.note, t.terms, t.left_out] as const))('%s (%s): %j gives %j, left out %j', (_id, field, note, want, left) => {
    const r = M13.matchRecord([{ field, text: note }]);
    expect([...r.terms.keys()].sort()).toEqual(want.split('|').filter(Boolean).sort());
    expect([...r.leftOut.keys()].sort()).toEqual(left.split('|').filter(Boolean).sort());
  });
  it("the second pilot's line 249, whole, counts nothing under 1.3 (1.2 counted a lithophyte from its link)", () => {
    const note = 'Penstemon rupicola rock penstemon, cliff beardtongue http://biology.burke.washington.edu/herbarium/imagecollection.php?Genus=Penstemon&Species=rupicola Rainier View Trail 1155, Pierce County, Washington, USA Elevation ~ 6000 feet (1830 m.) 22 July 2006 i072206 059';
    expect([...M13.matchRecord([{ field: 'occurrenceRemarks', text: note }]).terms.keys()]).toEqual([]);
    expect([...M12.matchRecord([{ field: 'occurrenceRemarks', text: note }]).terms.keys()]).toEqual(['lithophyte']);
  });
  it('the links rule is 1.3\'s: an address in upper case or from www. is dropped too', () => {
    expect(M13.termsOf('Granite slope WWW.EXAMPLE.ORG/sand')).toEqual(['granite']);
    expect(M13.termsOf('See HTTPS://example.org/clay')).toEqual([]);
  });
});

describe("r300a 6e: version 1.4's 209 test notes (reply 24): rule (e) gives way before a compass word", () => {
  const tests = parseCsv(readFileSync(`${DIR}habitat-words-v1.4-tests.csv`, 'utf8'));
  it("the test file holds 209 notes; the rows are 1.2's", () => {
    expect(tests).toHaveLength(209);
    const lf = (f: string) => readFileSync(`${DIR}${f}`, 'utf8').replace(/\r\n/g, '\n');
    expect(lf('habitat-words-v1.4.csv')).toBe(lf('habitat-words-v1.2.csv'));
  });
  it.each(tests.map((t) => [t.id, t.field, t.note, t.terms, t.left_out] as const))('%s (%s): %j gives %j, left out %j', (_id, field, note, want, left) => {
    const r = M14.matchRecord([{ field, text: note }]);
    expect([...r.terms.keys()].sort()).toEqual(want.split('|').filter(Boolean).sort());
    expect([...r.leftOut.keys()].sort()).toEqual(left.split('|').filter(Boolean).sort());
  });
  it("the two wrong skips of 1.2's pilot, whole as far as the sample shows them, now count; 1.3 skipped them", () => {
    const sandy = 'Sandy, E-facing hill, Bouteloua gracilis, Muhlenbergia torreyi, Opuntia phaeacantha, Gutierrezia sarothrae, Juniperus monosperma';
    const bogs = 'Bogs, SW of the river, have a good pool-system. Now surrounded by forestry.';
    expect(M14.termsOf(sandy)).toContain('sand');
    expect(M14.matchRecord([{ field: 'occurrenceRemarks', text: bogs }]).terms.has('bog or moor')).toBe(true);
    expect(M13.termsOf(sandy)).not.toContain('sand');
    expect(M14.matchField('Herbarium of the University of Colorado; Boulder, CO').skips.map((x) => x.reason)).toContain('geographic name (e)');
  });
});

describe("r300a 6f: version 1.5's 223 test notes (D150, round 347): 38 \"leave out\" rows count nothing and leave nothing out", () => {
  const tests = parseCsv(readFileSync(`${DIR}habitat-words-v1.5-tests.csv`, 'utf8'));
  const rows = (f: string) => parseCsv(readFileSync(`${DIR}${f}`, 'utf8'));
  it("the test file holds 223 notes, 1.4's 209 first; the rows are 1.4's but for 38 \"leave out\" rows now \"ignore\"", () => {
    expect(tests).toHaveLength(223);
    const r14 = rows('habitat-words-v1.4.csv'), r15 = rows('habitat-words-v1.5.csv');
    expect(r15.map((r) => r.id)).toEqual(r14.map((r) => r.id));
    const changed = r15.filter((r, i) => JSON.stringify(r) !== JSON.stringify(r14[i]));
    expect(changed).toHaveLength(38);
    for (const r of changed) {
      const was = r14.find((x) => x.id === r.id)!;
      expect([was.group, r.group, r.term]).toEqual(['leave out', 'ignore', '(kept by D150)']);
      expect({ ...r, group: was.group, term: was.term }).toEqual(was);
    }
    expect(r15.filter((r) => r.group === 'leave out')).toHaveLength(21);
  });
  it.each(tests.map((t) => [t.id, t.field, t.note, t.terms, t.left_out] as const))('%s (%s): %j gives %j, left out %j', (_id, field, note, want, left) => {
    const r = M15.matchRecord([{ field, text: note }]);
    expect([...r.terms.keys()].sort()).toEqual(want.split('|').filter(Boolean).sort());
    expect([...r.leftOut.keys()].sort()).toEqual(left.split('|').filter(Boolean).sort());
  });
  it("a kept word takes no words from another row: \"ex hort\" is still left out though \"hort\" is kept", () => {
    expect([...M15.matchRecord([{ field: 'habitat', text: 'Ex hort. Kew' }]).leftOut.keys()]).toEqual(['cultivated']);
    expect([...M15.matchRecord([{ field: 'habitat', text: 'Garden weed, on sandy soil' }]).terms.keys()]).toEqual(['sand']);
  });
});

describe("r300a 6g: version 1.6's 239 test notes (round 349, reply 64): phrases that keep a wild plant beside cultivation or planting", () => {
  const tests = parseCsv(readFileSync(`${DIR}habitat-words-v1.6-tests.csv`, 'utf8'));
  const rows = (f: string) => parseCsv(readFileSync(`${DIR}${f}`, 'utf8'));
  const M16 = matcherOf(readFileSync(`${DIR}habitat-words-v1.6.csv`, 'utf8'), readFileSync(`${DIR}habitat-words-v1.6.json`, 'utf8'));
  it("1.5's rows first and unchanged, then 54 consuming \"ignore\" phrases; the tests are 1.5's but T211, then 16 more", () => {
    const r15 = rows('habitat-words-v1.5.csv'), r16 = rows('habitat-words-v1.6.csv');
    expect(r16.slice(0, r15.length)).toEqual(r15);
    const added = r16.slice(r15.length);
    expect(added).toHaveLength(54);
    for (const r of added) expect([r.term, r.group, r.match, r.consumes]).toEqual(['(kept by reply 64)', 'ignore', 'phrase', 'yes']);
    expect(added.map((r) => r.pattern)).not.toContain('árboles plantados');
    expect(added.map((r) => r.pattern)).not.toContain('planted tree');
    const t15 = parseCsv(readFileSync(`${DIR}habitat-words-v1.5-tests.csv`, 'utf8'));
    expect(tests).toHaveLength(239);
    expect(tests.slice(0, 223).filter((t, i) => JSON.stringify(t) !== JSON.stringify(t15[i])).map((t) => [t.id, t.left_out])).toEqual([['T211', '']]);
  });
  it.each(tests.map((t) => [t.id, t.field, t.note, t.terms, t.left_out] as const))('%s (%s): %j gives %j, left out %j', (_id, field, note, want, left) => {
    const r = M16.matchRecord([{ field, text: note }]);
    expect([...r.terms.keys()].sort()).toEqual(want.split('|').filter(Boolean).sort());
    expect([...r.leftOut.keys()].sort()).toEqual(left.split('|').filter(Boolean).sort());
  });
  it("a city tree survey's \"Mezcla de Árboles Plantados\" still leaves: the planted trees themselves", () => {
    expect([...M16.matchRecord([{ field: 'habitat', text: 'Mezcla de Árboles Plantados (PMz)' }]).leftOut.keys()]).toEqual(['cultivated']);
  });
});

describe("r300a 6h: version 1.7's 253 test notes (round 349): \"planted\" read only before the plant itself", () => {
  const tests = parseCsv(readFileSync(`${DIR}habitat-words-v1.7-tests.csv`, 'utf8'));
  const rows = (f: string) => parseCsv(readFileSync(`${DIR}${f}`, 'utf8'));
  const M17 = matcherOf(readFileSync(`${DIR}habitat-words-v1.7.csv`, 'utf8'), readFileSync(`${DIR}habitat-words-v1.7.json`, 'utf8'));
  it("1.6's rows with an only_before column, set on W1258 alone; five more consuming phrases; 1.6's tests first, unchanged", () => {
    const r16 = rows('habitat-words-v1.6.csv'), r17 = rows('habitat-words-v1.7.csv');
    expect(r17.slice(0, r16.length).map(({ only_before: _o, ...r }) => r)).toEqual(r16);
    expect(r17.filter((r) => r.only_before).map((r) => r.id)).toEqual(['W1258']);
    expect(r17.find((r) => r.id === 'W1258')!.only_before.split('|')).toEqual(expect.arrayContaining(['in', 'by', 'as', 'tree', 'hedge']));
    expect(r17.find((r) => r.id === 'W1258')!.only_before.split('|')).not.toEqual(expect.arrayContaining(['with']));
    const added = r17.slice(r16.length);
    expect(added.map((r) => [r.pattern, r.group, r.consumes])).toEqual([['cultivated grounds', 'ignore', 'yes'], ['cultivated paddock', 'ignore', 'yes'], ['spread from cultivated', 'ignore', 'yes'], ['spread from a cultivated', 'ignore', 'yes'], ['rather than planted', 'ignore', 'yes']]);
    expect(tests).toHaveLength(253);
    expect(tests.slice(0, 239)).toEqual(parseCsv(readFileSync(`${DIR}habitat-words-v1.6-tests.csv`, 'utf8')));
  });
  it.each(tests.map((t) => [t.id, t.field, t.note, t.terms, t.left_out] as const))('%s (%s): %j gives %j, left out %j', (_id, field, note, want, left) => {
    const r = M17.matchRecord([{ field, text: note }]);
    expect([...r.terms.keys()].sort()).toEqual(want.split('|').filter(Boolean).sort());
    expect([...r.leftOut.keys()].sort()).toEqual(left.split('|').filter(Boolean).sort());
  });
  it('a skip by only_before says so, and a list without the column reads as before', () => {
    expect(M17.matchField('Edge of planted fields').skips.map((x) => [x.row.id, x.reason])).toEqual([['W1258', 'not only before']]);
    expect([...M15.matchRecord([{ field: 'habitat', text: 'Edge of planted fields' }]).leftOut.keys()]).toEqual(['cultivated']);
  });
});

describe("r300a 7: the page's words (reply 11, part 6; reply 14, part 4)", () => {
  const quote = (id: number, t: string, who = `Collector ${id}`, field = 'habitat', text = `Open slope with ${t} at note ${id}`): QuoteCandidate => ({ field, text, gbifID: String(id), link: `https://www.gbif.org/occurrence/${id}`, collector: who, terms: t ? [t] : [] });
  const col = (id: number, ts: string[], q = ts.map((t) => quote(id, t))): CollectionTerms => ({ gbifIDs: [String(id)], terms: new Map(ts.map((t) => [t, { hit: { term: t, row: M.rows[0], words: t }, field: 'habitat', text: `Open slope with ${t} at note ${id}`, gbifID: String(id), link: `https://www.gbif.org/occurrence/${id}` }])), quotes: q });
  const page = (sets: string[][]) => pageHabitat(sets.map((ts, i) => col(i + 1, ts)), '1.1', ['limestone', 'sand', 'clay', 'gravel or grit']);
  it('under 3 notes, nothing, and the foot says why', () => {
    expect(page([['limestone'], ['sand']])).toEqual({ state: 'nothing', n: 2, foot: 'habitat notes (2 on its open wild records; 3 are needed)' });
    expect(habitatFootReason(0)).toBe('habitat notes (none on its open wild records; 3 are needed)');
  });
  it('3 to 9, quotations only: at most two, the shortest first, from two collectors; with the credit', () => {
    const p = page([[], ['limestone'], ['sand'], ['limestone']]);
    expect(p).toEqual({ state: 'quotations', n: 4, credit: habitatCredit('1.1'), quotations: [{ words: 'Open slope with sand at note 3', field: 'habitat', link: 'https://www.gbif.org/occurrence/3', gbifID: '3' }, { words: 'Open slope with limestone at note 2', field: 'habitat', link: 'https://www.gbif.org/occurrence/2', gbifID: '2' }] });
    expect(habitatCredit('1.1')).toBe("Counted by a fixed word list, version 1.1. A note can mention more than one. Notes are in the collectors' words.");
  });
  it('10 and over: a term named from three records and a tenth of the notes, three at most; quotations hold a named term', () => {
    const p = page([...Array(7).fill(['limestone', 'sand']), ['clay'], ['clay'], ['clay'], ['gravel or grit'], ['gravel or grit'], []]);
    expect(p.state === 'line' && p.line).toBe('Of 13 wild records with a habitat note, 7 mention limestone, 7 sand and 3 clay.');
    expect(p.state === 'line' && p.fact).toBe('limestone in 7 of 13 notes');
    expect(p.state === 'line' && p.quotations.every((q) => /limestone|sand|clay/.test(q.words))).toBe(true);
    // 3 of 40 is under a tenth: no line; the quotations stand alone over "{n} notes read; …", the fact "{n} habitat notes".
    const q = page([['limestone'], ['limestone'], ['limestone'], ...Array(37).fill([])]);
    expect(q).toMatchObject({ state: 'unnamed', n: 40, fact: '40 habitat notes', credit: '40 notes read; no term of the word list is in a tenth of them.' });
    expect(habitatUnnamed(174)).toBe('174 notes read; no term of the word list is in a tenth of them.');
  });
  it('one or two terms named; a term under three records or under a tenth is not', () => {
    expect(habitatLine(12, [{ term: 'limestone', k: 5 }, { term: 'sand', k: 2 }])).toBe('Of 12 wild records with a habitat note, 5 mention limestone.');
    expect(habitatLine(12, [{ term: 'limestone', k: 5 }, { term: 'sand', k: 4 }])).toBe('Of 12 wild records with a habitat note, 5 mention limestone and 4 sand.');
    expect(habitatLine(12, [{ term: 'limestone', k: 2 }])).toBeNull();
    expect(namedTerms(174, [{ term: 'limestone', k: 5 }, { term: 'sand', k: 18 }].sort((a, b) => b.k - a.k))).toEqual([{ term: 'sand', k: 18 }]);
    expect(habitatLine(174, [{ term: 'limestone', k: 5 }, { term: 'sand', k: 5 }, { term: 'volcanic rock', k: 3 }])).toBeNull();
    expect(habitatFact(12, { term: 'sand', k: 2 })).toBe('12 habitat notes');
  });
  it('a quotation: 20 to 240 characters, no link, no markup, no line of a form', () => {
    expect(quotable('On limestone ledges')).toBe(false);
    expect(quotable('On limestone ledges, open')).toBe(true);
    expect(quotable('x'.repeat(241))).toBe(false);
    expect(quotable('On limestone, see https://example.org/x')).toBe(false);
    expect(quotable('<h3>On limestone ledges</h3>')).toBe(false);
    expect(quotable('Soil Texture: Sand Comments: None pH: 5')).toBe(false);
  });
  it('the habitat field before the other two, the shortest first, a second collector, never the same twice', () => {
    const cands = [quote(1, 'sand', 'A. Smith', 'occurrenceRemarks', 'Sand by the track, short'), quote(2, 'sand', 'A. Smith', 'habitat', 'Deep sand on a long dune slope'), quote(3, 'sand', 'a smith', 'habitat', 'Sand among the low dunes'), quote(4, 'sand', 'B. Jones', 'habitat', 'In sand at the foot of a long hill slope')];
    expect(pickQuotations(cands, ['sand']).map((q) => q.gbifID)).toEqual(['3', '4']);
    expect(pickQuotations(cands, ['clay'])).toEqual([]);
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
  const hit = (genus: string, i: number, lang = 'en'): PilotHit => ({ genus, page: `k${genus}`, gbifID: String(i), link: '', field: 'habitat', note: 'n', term: `t${i % 3}`, rowId: 'W0001', lang, words: '' });
  it('the 300: 20 a genus, then 60 from rows with no English, then the shortfall at random; the same for a seed', () => {
    const hits = PILOT_GENERA.flatMap((g, gi) => Array.from({ length: gi === 0 ? 5 : 40 }, (_, i) => hit(g, gi * 1000 + i, i % 2 === 0 ? 'es' : i % 4 === 1 ? 'en+es' : 'en')));
    const s = sampleHits(hits, PILOT_GENERA, 300);
    expect(s).toHaveLength(300);
    expect(new Set(s.map((h) => `${h.page}|${h.gbifID}|${h.term}`)).size).toBe(300);
    expect(s.slice(0, 5).every((h) => h.genus === PILOT_GENERA[0])).toBe(true);
    for (const g of PILOT_GENERA.slice(1)) expect(s.slice(0, 225).filter((h) => h.genus === g)).toHaveLength(20);
    expect(s.slice(225, 285).every((h) => !h.lang.split('+').includes('en'))).toBe(true);
    expect(sampleHits(hits, PILOT_GENERA, 300)).toEqual(s);
    expect(sampleHits(hits, PILOT_GENERA, 301)).not.toEqual(s);
  });
  it('100 skips across the reasons, round by round', () => {
    const sk = (reason: string, i: number): PilotSkip => ({ genus: 'Aloe', page: 'k1', gbifID: String(i), link: '', field: 'habitat', note: 'n', term: 't', rowId: 'W1', reason, words: '' });
    const skips = [...Array.from({ length: 200 }, (_, i) => sk('negated', i)), ...Array.from({ length: 5 }, (_, i) => sk('organism name', 500 + i)), ...Array.from({ length: 50 }, (_, i) => sk('geographic name (c)', 900 + i))];
    const s = sampleSkips(skips, 100, 1);
    expect(s).toHaveLength(100);
    expect(s.filter((x) => x.reason === 'organism name')).toHaveLength(5);
    expect(s.filter((x) => x.reason === 'geographic name (c)').length).toBeGreaterThanOrEqual(47);
  });
  it('the pilot: a collection read as one record, its hits, skips and unmatched notes; every output opens with the version', () => {
    expect(outputHead(M, 300)[0]).toMatch(/^# word list version 1 \(scripts\/lists\/habitat-words\/, 1247 rows\); seed 300; the 300: 20 from each genus/);
    const rows = [1, 2, 3, 4].map((i) => noteRow(rowsOf(rec({ gbifID: String(i), recordNumber: i === 4 ? '3' : String(i), institutionCode: i === 4 ? 'MO' : 'ASU', habitat: i === 3 ? 'Meadow' : i === 4 ? 'on granite' : i === 2 ? 'not on limestone' : 'On limestone' }), ['k1']).notes[0]));
    const p = pilot(rows, new Map([['k1', 'Aloe vera']]), M, 300);
    expect(p.hits.map((h) => [h.gbifID, h.term])).toEqual([['1', 'limestone'], ['4', 'granite']]);
    expect(p.skips.map((s) => [s.gbifID, s.reason])).toEqual([['2', 'negated']]);
    expect(p.unmatched.map((u) => u.gbifID)).toEqual(['2', '3']);
    expect(p.genera[PILOT_GENERA.indexOf('Aloe')]).toEqual({ genus: 'Aloe', pages: 1, withNotes: 1, records: 4, inRange: 0, outside: 0, noPoint: 0, institution: 0, defaultPoint: 0, untested: 4, repeats: 0, leftOut: 0, collections: 3, withHit: 2, nothing: 0, quotations: 1, unnamed: 0, line: 0 });
    expect(p.byRow.size).toBe(1247);
  });
  it("version 1.1's pilot: the range test, one count for a dataset's repeated text, a cultivated record left out", () => {
    const mk = (i: number, o: Partial<Rec>) => noteRow(rowsOf(rec({ gbifID: String(i), recordNumber: String(i), habitat: 'On limestone ledges', ...o }), ['k1']).notes[0]);
    const rows = [
      mk(1, { datasetKey: 'd1', habitat: 'Zonas arenosas naturales' }), mk(2, { datasetKey: 'd1', habitat: 'Zonas  arenosas naturales' }), mk(3, { datasetKey: 'd2', habitat: 'Zonas arenosas naturales' }),
      mk(4, { decimalLatitude: '50', habitat: 'On granite' }), mk(5, { decimalLatitude: '', decimalLongitude: '', habitat: 'On granite' }), mk(6, { habitat: 'Cultivated, on limestone' }),
      mk(7, { decimalLatitude: '51', habitat: 'On basalt' })
    ];
    expect(noteText(rows[0])).toBe(noteText(rows[1]));
    const verdict = (r: NoteRow): RangeVerdict => (r.decimalLatitude === '' ? 'no point' : r.decimalLatitude === '50' ? 'out' : r.decimalLatitude === '51' ? 'institution' : 'in');
    const p = pilot(rows, new Map([['k1', 'Aloe vera']]), M11, 301, verdict);
    expect(p.genera[PILOT_GENERA.indexOf('Aloe')]).toMatchObject({ records: 7, inRange: 4, outside: 1, noPoint: 1, institution: 1, defaultPoint: 0, repeats: 1, leftOut: 1, collections: 2 });
    expect(p.hits.map((h) => [h.gbifID, h.term])).toEqual([['1', 'sand'], ['3', 'sand']]);
    expect(p.leftOut.map((h) => [h.gbifID, h.term])).toEqual([['6', 'cultivated']]);
    expect(p.datasetTexts.map((d) => [d.dataset, d.records])).toEqual([['d1', 2]]);
  });
  it("the list's files agree with their version and its log", () => {
    const settings = JSON.parse(readFileSync(`${DIR}habitat-words-v1.json`, 'utf8')) as WordSettings;
    const log = JSON.parse(readFileSync(`${DIR}log.json`, 'utf8')) as Array<{ version: string; date: string; files: string[] }>;
    expect(settings.version).toBe('1');
    expect(log.find((l) => l.version === settings.version)).toMatchObject({ date: settings.date, files: ['habitat-words-v1.csv', 'habitat-words-v1.json', 'habitat-words-v1-tests.csv'] });
    expect(M.rows).toHaveLength(1247);
    const known = new Set(settings.terms.map((t) => t.term));
    expect(M.rows.filter((r) => !known.has(r.term))).toEqual([]);
    expect(new Set(M.rows.map((r) => r.id)).size).toBe(1247);
    const s11 = JSON.parse(readFileSync(`${DIR}habitat-words-v1.1.json`, 'utf8')) as WordSettings;
    expect(s11.version).toBe('1.1');
    expect(log.find((l) => l.version === '1.1')).toMatchObject({ date: s11.date, files: ['habitat-words-v1.1.csv', 'habitat-words-v1.1.json', 'habitat-words-v1.1-tests.csv'] });
    expect(M11.rows).toHaveLength(1307);
    const known11 = new Set(s11.terms.map((t) => t.term));
    expect(M11.rows.filter((r) => !known11.has(r.term))).toEqual([]);
    expect(M11.rows.filter((r) => r.group === 'leave out').map((r) => r.term)).toEqual(Array(59).fill('cultivated'));
    const s12 = JSON.parse(readFileSync(`${DIR}habitat-words-v1.2.json`, 'utf8')) as WordSettings;
    expect(s12.version).toBe('1.2');
    expect(log.find((l) => l.version === '1.2')).toMatchObject({ date: s12.date, files: ['habitat-words-v1.2.csv', 'habitat-words-v1.2.json', 'habitat-words-v1.2-tests.csv'] });
    expect(M12.rows).toHaveLength(1311);
    expect(M12.rows.filter((r) => !new Set(s12.terms.map((t) => t.term)).has(r.term))).toEqual([]);
    expect(s12.terms.every((t) => t.in_line)).toBe(true);
    const s13 = JSON.parse(readFileSync(`${DIR}habitat-words-v1.3.json`, 'utf8')) as WordSettings;
    expect(s13.version).toBe('1.3');
    expect(s13.links).toMatch(/web address/);
    const s14 = JSON.parse(readFileSync(`${DIR}habitat-words-v1.4.json`, 'utf8')) as WordSettings;
    expect(s14.version).toBe('1.4');
    expect(s14.place_names.compass).toHaveLength(16);
    expect(log.find((l) => l.version === '1.4')).toMatchObject({ date: s14.date, files: ['habitat-words-v1.4.csv', 'habitat-words-v1.4.json', 'habitat-words-v1.4-tests.csv'] });
    expect(log.find((l) => l.version === '1.3')).toMatchObject({ date: s13.date, files: ['habitat-words-v1.3.csv', 'habitat-words-v1.3.json', 'habitat-words-v1.3-tests.csv'] });
  });
  it("the pass's source: the archive's day and key from its download.json, else the key from the zip's name", () => {
    const dj = JSON.stringify({ key: '0038605-260928105237408', doi: '10.15468/dl.x', created: '2026-10-21T10:00:00.000+00:00' });
    expect(sourceOf('bulk/occurrence.zip', (p) => (p === 'bulk/download.json' ? dj : null))).toEqual({ key: '0038605-260928105237408', day: '2026-10-21', doi: '10.15468/dl.x', words: 'GBIF download 0038605-260928105237408 of 2026-10-21, doi:10.15468/dl.x' });
    expect(sourceOf('bulk/data1-counts/gbif-0006111-261214114630708/0006111-261214114630708.zip', () => null)).toEqual({ key: '0006111-261214114630708', day: undefined, doi: undefined, words: 'GBIF download 0006111-261214114630708' });
  });
  it('the .done line: rows read, rows kept and each file\'s SHA-256', async () => {
    const f = join(mkdtempSync(join(tmpdir(), 'r300a-')), 'notes-x.tsv');
    writeFileSync(f, 'abc');
    const d = await fileDigest(f);
    expect(d).toEqual({ sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', bytes: 3 });
    expect(doneLine({ lines: 5, bytes: 9, records: 4, notes: 2, withheld: 1, kept: 2, why: { 'no page': 1, 'not wild': 1, 'not CC0 or CC BY': 0, 'no note': 0 } }, { 'notes-x.tsv': d })).toBe(`done: 4 rows read, 2 records kept (2 note rows, 1 withheld rows); notes-x.tsv sha256 ${d.sha256} 3 B`);
  });
  it("the reviewer's question on clauses: its made-up note is read as the question says", () => {
    const note = CLAUSE_QUESTION.find((l) => l.startsWith('> '))!.slice(2);
    expect(terms(note)).toEqual(['saline or alkali ground']);
    expect(M.matchField('brak water').skips.map((x) => [x.row.id, x.reason])).toEqual([['W0716', 'not before']]);
    expect(RULE_IN_LIST['geographic name (c)']).toBe('place_names, rule (c)');
  });
  it("ten pages for the owner: five lines, three quotations only, two foot reasons, marked before the hand check", () => {
    const hab = (state: string, i: number) => state === 'nothing' ? { state: 'nothing' as const, n: 2, foot: habitatFootReason(2) } : state === 'quotations' ? { state: 'quotations' as const, n: 4, credit: habitatCredit('1'), quotations: [{ words: `q${i}`, field: 'habitat', link: `https://www.gbif.org/occurrence/${i}`, gbifID: String(i) }] } : { state: 'line' as const, n: 12, line: `Of 12 wild records with a habitat note, 5 mention limestone.`, fact: 'limestone in 5 of 12 notes', counts: [], quotations: [], credit: habitatCredit('1') };
    const rows = ['line', 'quotations', 'nothing'].flatMap((st) => Array.from({ length: 7 }, (_, i) => ({ genus: 'Aloe', page: `k${st}${i}`, name: `Aloe ${st}${i}`, records: 1, inRange: 1, repeats: 0, leftOut: 0, collections: 1, withHit: 1, habitat: hab(st, i) })));
    const md = tenPages(rows, 300);
    expect(md[0]).toBe(`# Ten pages' habitat notes (${TEN_PAGES_MARK})`);
    expect(TEN_PAGES_MARK).toBe("word list version 1, before the reviewer's hand check");
    const heads = md.filter((l) => l.startsWith('## '));
    expect(heads.map((h) => /Aloe (line|quotations|nothing)/.exec(h)![1])).toEqual(['line', 'line', 'line', 'line', 'line', 'quotations', 'quotations', 'quotations', 'nothing', 'nothing']);
    expect(md).toContain('Not shown. The section\'s foot: "habitat notes (2 on its open wild records; 3 are needed)"');
  });
  it('the reader decodes as a stream: a letter split across two chunks comes out whole', async () => {
    const all = Buffer.from('Géographie\tcalcário\nLöss 𝓧 end\n', 'utf8');
    for (let cut = 1; cut < all.length; cut++) {
      const got: string[] = [];
      for await (const l of lines(Readable.from([all.subarray(0, cut), all.subarray(cut)]))) got.push(l);
      expect(got, `cut at ${cut}`).toEqual(['Géographie\tcalcário', 'Löss 𝓧 end']);
    }
  });
});
