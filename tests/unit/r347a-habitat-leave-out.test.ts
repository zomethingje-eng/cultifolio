/**
 * The habitat words' count of D48 (scripts/lists/habitat-leave-out.ts): every wild record on a page counts, of any licence;
 * a record whose note hits a "leave out" term of word list 1.4 is taken, by the matcher's own rules (its field limits,
 * negation); a record on two pages counts on both and once in the totals; a record on no page, or not wild, is counted
 * apart and never on a page. The pass reads a records file's header for its columns, and --limit stops it.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { matcherOf } from '../../src/lib/dossier/habitat-words';
import { HABITAT_FIELDS, pageMap, pick, columnMap } from '../../src/lib/dossier/habitat-records';
import { countPass, countRecord, emptyCounts, mergeCounts, pageShares, summary, seeded, takenRow, tallyTaken, TAKEN_HEADER } from '../../scripts/lists/habitat-leave-out';

const DIR = 'scripts/lists/habitat-words/';
const M = matcherOf(readFileSync(`${DIR}habitat-words-v1.4.csv`, 'utf8'), readFileSync(`${DIR}habitat-words-v1.4.json`, 'utf8'), ['Copiapoa', 'Aster']);
const HEADER = ['extraColumn', ...HABITAT_FIELDS].join('\t');
const MAP = pageMap([{ page: 'copiapoa-cinerea', gbif: 101 }, { page: 'copiapoa-humilis', gbif: 102 }, { page: 'aster-alpinus', gbif: 103 },
  { page: 'copiapoa-cinerea-var', gbif: 999, keys: [{ key: 101 }] }]);
type Rec = Partial<Record<(typeof HABITAT_FIELDS)[number], string>>;
let id = 0;
const line = (r: Rec) => ['x', ...HABITAT_FIELDS.map((f) => r[f] ?? (f === 'gbifID' ? String(++id) : f === 'basisOfRecord' ? 'PRESERVED_SPECIMEN' : f === 'license' ? 'CC_BY_4_0' : ''))].join('\t');
const file = (recs: Rec[]) => Readable.from([Buffer.from([HEADER, ...recs.map(line)].join('\n') + '\n', 'utf8')]);
const run = (recs: Rec[], o = {}) => countPass(file(recs), MAP, new Map(), M, o);
const at = { decimalLatitude: '-26.1', decimalLongitude: '-70.6' };

describe('r347a 1: what is counted', () => {
  it('a wild record of any licence counts on its page; a note of "cultivated" takes it, under every licence', async () => {
    const c = await run([
      { speciesKey: '101', license: 'CC_BY_4_0', habitat: 'Coastal rocks', ...at },
      { speciesKey: '101', license: 'CC_BY_NC_4_0', habitat: 'cultivated in a pot', ...at },
      { speciesKey: '101', license: 'CC0_1_0', occurrenceRemarks: 'Cultivated.' },
      { speciesKey: '102', license: 'CC_BY_NC_4_0', fieldNotes: 'granite slope', ...at }
    ]);
    expect(c.records).toBe(4);
    expect([c.wild, c.withNote, c.out]).toEqual([4, 4, 2]);
    expect(c.open).toEqual({ wild: 2, withNote: 2, out: 1 }); // the CC BY and the CC0 record; the CC0 one is taken
    expect(c.pages.get('copiapoa-cinerea')).toEqual({ wild: 3, wildPoint: 2, out: 2, outPoint: 1, read: 3, outRead: 2 });
    expect(c.pages.get('copiapoa-humilis')).toEqual({ wild: 1, wildPoint: 1, out: 0, outPoint: 0, read: 1, outRead: 0 });
    expect(c.terms.get('cultivated')).toBe(2);
    // the row that took each: all "leave out" rows share the term, so the reading is row by row
    expect([...c.rows]).toEqual([['W1253 en cultivated', 2]]);
    expect(c.rowSamples.get('W1253 en cultivated')?.map((x) => x.note)).toEqual(['cultivated in a pot', 'Cultivated.']);
  });
  it('a record not wild, or on no page, is counted apart and on no page; a wild record with no note counts as wild alone', async () => {
    const c = await run([
      { speciesKey: '101', basisOfRecord: 'LIVING_SPECIMEN', habitat: 'cultivated' },
      { speciesKey: '101', establishmentMeans: 'INTRODUCED', habitat: 'cultivated' },
      { speciesKey: '555', habitat: 'cultivated' },
      { speciesKey: '101' }
    ]);
    expect([c.records, c.notWild, c.noPage, c.wild, c.withNote, c.out]).toEqual([4, 2, 1, 1, 0, 0]);
    expect([...c.pages.keys()].sort()).toEqual(['copiapoa-cinerea', 'copiapoa-cinerea-var']); // key 101 is read by both
  });
  it('a record read by two pages counts on both, and once in the totals', async () => {
    const c = await run([{ speciesKey: '101', habitat: 'cultivated' }]);
    expect([c.wild, c.out]).toEqual([1, 1]);
    expect(c.pages.get('copiapoa-cinerea')?.out).toBe(1);
    expect(c.pages.get('copiapoa-cinerea-var')?.out).toBe(1);
  });
});

describe('r347a 4: how the page reads a taken record', () => {
  it('a page counts what it reads apart: a record outside its range, or with no point, is taken from its wild records and not from those it reads', async () => {
    const verdictOf = (r: { decimalLatitude: string; countryCode: string }, page: string) => (r.decimalLatitude === '' ? 'no point' : r.countryCode === 'CL' ? 'in' : page === 'copiapoa-cinerea-var' ? 'not tested' : 'out') as never;
    const c = await run([
      { speciesKey: '101', habitat: 'cultivated', ...at, countryCode: 'CL' },
      { speciesKey: '101', habitat: 'garden', ...at, countryCode: 'ES' },
      { speciesKey: '101', habitat: 'cultivated' },
      { speciesKey: '101', habitat: 'sand', ...at, countryCode: 'CL' }
    ], { verdictOf });
    expect(c.pages.get('copiapoa-cinerea')).toEqual({ wild: 4, wildPoint: 3, out: 3, outPoint: 2, read: 2, outRead: 1 });
    expect(c.pages.get('copiapoa-cinerea-var')).toEqual({ wild: 4, wildPoint: 3, out: 3, outPoint: 2, read: 3, outRead: 2 });
    expect(c.rowVerdicts.get('W1253 en cultivated')).toEqual({ in: 1, 'not tested': 0, out: 0, 'no point': 1, institution: 0, 'default point': 0 });
    expect(c.rowVerdicts.get('W1259 en garden')).toEqual({ in: 0, 'not tested': 0, out: 1, 'no point': 0, institution: 0, 'default point': 0 });
    expect(pageShares(c.pages).map((p) => [p.page, p.shareRead])).toEqual([['copiapoa-cinerea-var', 2 / 3], ['copiapoa-cinerea', 0.5]]);
  });
});

describe('r347a 2: the list\'s own rules decide what is taken', () => {
  const taken = (r: Rec) => { const c = emptyCounts(); const cm = columnMap(HEADER); countRecord(c, pick(line({ speciesKey: '101', ...r }), cm), ['copiapoa-cinerea'], M, { keep: 5, draw: seeded(1) }); return c.out; };
  it('agrees with the matcher, note by note', () => {
    for (const note of ['cultivated', 'in cultivation', 'garden escape', 'not cultivated', 'Botanic Garden Road, rocky slope', 'greenhouse', 'rocky slope']) {
      const want = M.matchRecord([{ field: 'habitat', text: note }]).leftOut.size > 0 ? 1 : 0;
      expect(taken({ habitat: note }), note).toBe(want);
    }
  });
  it('a row limited to the habitat field takes nothing in another field ("garden", "nursery")', () => {
    expect(taken({ habitat: 'garden' })).toBe(1);
    expect(taken({ occurrenceRemarks: 'garden' })).toBe(0);
    expect(taken({ fieldNotes: 'nursery' })).toBe(0);
  });
});

describe('r347a 3: the shares, the summary, two passes as one, the sample', () => {
  it('a page losing a tenth is counted by both readings, wild and with coordinates', async () => {
    const recs: Rec[] = [...Array(9)].map(() => ({ speciesKey: '101', habitat: 'sand', ...at }));
    recs.push({ speciesKey: '101', habitat: 'cultivated' }); // 1 of 10 wild; 0 of 9 with coordinates
    recs.push(...[...Array(20)].map(() => ({ speciesKey: '103', habitat: 'meadow', ...at })), { speciesKey: '103', habitat: 'cultivated', ...at }); // 1 of 21
    const c = await run(recs);
    const s = pageShares(c.pages);
    expect(s.map((p) => [p.page, +p.share.toFixed(3), +p.sharePoint.toFixed(3)])).toEqual([
      ['copiapoa-cinerea', 0.1, 0], ['copiapoa-cinerea-var', 0.1, 0], ['aster-alpinus', 0.048, 0.048]]);
    expect(summary(c)).toEqual({ wild: 31, out: 2, pages: 3, pagesWithOut: 3, tenth: 2, tenthPoint: 0, tenthRead: 2, tenthRead10: 2 });
  });
  it('two passes add page by page', async () => {
    const a = await run([{ speciesKey: '101', habitat: 'cultivated', ...at }]);
    const b = await run([{ speciesKey: '101', habitat: 'sand' }, { speciesKey: '102', habitat: 'sand' }]);
    const c = mergeCounts(a, b);
    expect(c.pages.get('copiapoa-cinerea')).toEqual({ wild: 2, wildPoint: 1, out: 1, outPoint: 1, read: 2, outRead: 1 });
    expect([c.records, c.wild, c.out, c.terms.get('cultivated')]).toEqual([3, 3, 1, 1]);
  });
  it('the sample keeps at most its size, each a taken record, the same for the same seed', async () => {
    const recs = [...Array(50)].map((_, i) => ({ gbifID: `s${i}`, speciesKey: '102', habitat: i % 2 ? 'cultivated' : 'sand' }));
    const x = await run(recs, { keep: 5, seed: 7 }), y = await run(recs, { keep: 5, seed: 7 });
    expect(x.samples).toHaveLength(5);
    expect(x.samples.every((s) => s.term === 'cultivated' && s.note === 'cultivated')).toBe(true);
    expect(x.samples.map((s) => s.gbifID)).toEqual(y.samples.map((s) => s.gbifID));
    const z = await run(recs, { keep: 5, seed: 7 });
    expect(z.rows.get('W1253 en cultivated')).toBe(25);
    expect(z.rowSamples.get('W1253 en cultivated')).toHaveLength(25); // 50 a row: all 25 kept
    const many = await run([...Array(120)].map((_, i) => ({ gbifID: `m${i}`, speciesKey: '102', habitat: 'cultivated' })), { seed: 3 });
    expect(many.rowSamples.get('W1253 en cultivated')).toHaveLength(50);
  });
  it('the limit stops the read, and the header gives the columns wherever they stand', async () => {
    const c = await run([...Array(100)].map(() => ({ speciesKey: '101', habitat: 'sand' })), { limitBytes: 1 });
    expect(c.records).toBe(1);
  });
});

describe('r347a 5: the taken file, and the range test over it alone (the coordinator\'s (c))', () => {
  it('every taken record is written once, with its pages, its row and what the range test needs, and reads back the same', async () => {
    const lines: string[] = [];
    const c = await run([
      { gbifID: 't1', speciesKey: '101', habitat: 'cultivated in a pot', ...at, countryCode: 'CL', stateProvince: 'Atacama', coordinateUncertaintyInMeters: '30' },
      { gbifID: 't2', speciesKey: '102', habitat: 'sand' }
    ], { onTaken: (l: string) => lines.push(l) });
    expect(c.out).toBe(1);
    expect(lines).toHaveLength(1);
    const r = takenRow(lines[0]);
    expect(r).toEqual({ gbifID: 't1', pages: 'copiapoa-cinerea copiapoa-cinerea-var', row: 'W1253 en cultivated', term: 'cultivated', decimalLatitude: '-26.1', decimalLongitude: '-70.6',
      countryCode: 'CL', stateProvince: 'Atacama', coordinateUncertaintyInMeters: '30', license: 'CC_BY_4_0', field: 'habitat', note: 'cultivated in a pot' });
    expect(lines[0].split('\t')).toHaveLength(TAKEN_HEADER.length);
  });
  it('counts each record for each of its pages by how that page reads it, and shares on the dossier\'s own records read', () => {
    const row = (id: string, pages: string, rowName: string, lat: string) => takenRow([id, pages, rowName, 'cultivated', lat, '-70', '', '', '', 'CC_BY_4_0', 'habitat', 'x'].join('\t'));
    const verdict = (r: { decimalLatitude: string }, page: string) => (r.decimalLatitude === '' ? 'no point' : page === 'b' ? 'out' : 'in') as never;
    const reads = (p: string) => (p === 'a' ? 10 : p === 'b' ? 40 : null);
    const t = tallyTaken([row('1', 'a b', 'W1 en garden', '-26'), row('2', 'a', 'W1 en garden', ''), row('3', 'c', 'W2 en planted', '-26')], verdict, reads);
    expect(t.byRow.get('W1 en garden')).toEqual({ records: 2, in: 1, 'not tested': 0, out: 1, 'no point': 1, institution: 0, 'default point': 0 });
    expect(t.pages).toEqual([
      { page: 'a', taken: 2, takenRead: 1, reads: 10, share: 0.1 },
      { page: 'b', taken: 1, takenRead: 0, reads: 40, share: 0 },
      { page: 'c', taken: 1, takenRead: 1, reads: null, share: null }
    ]);
  });
});
