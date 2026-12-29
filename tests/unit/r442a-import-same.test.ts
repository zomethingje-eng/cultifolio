/**
 * Round 442, part A, 2 and 3 (the outside reviews of 29 December 2026): which lines of a sheet are asked about. Proves:
 *
 * 1. A line is compared with the plants typed in by hand too. It is never left out by itself there: it asks.
 * 2. A line with a number of its own is asked about only beside a hand-typed plant whose number the site gave.
 * 3. An imported plant's line is left out only where its date and its source are both given and both the same; one alone asks.
 * 4. Another date or another source is another plant, with no question. A plant already found by its number or its key is not offered twice.
 * 5. "Same plant" keeps the line's keys with the plant: the sheet read again finds it and does not ask.
 * 6. The words of what the two have in common; a site's number told from a grower's.
 * 7. What is kept of a review left open says what it is; too long a sheet is not kept.
 *
 * On 5c912c67: FAILED whole (`siteNumber`, `sharedWords` and `$lib/import/draft` did not exist). There 1 and 2 gave a new
 * plant with no word, and 3 left out a line that shared a source alone.
 */
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { inCommon, markSheet, sharedWords, siteNumber, undecided, type ImportRow } from '$lib/import/plan';
import { guessMapping, parseCsv } from '$lib/import/csv';
import { rowsFromSheet } from '$lib/import/rows';
import { DRAFT_MAX, draftSays, forgetDraft, keepDraft, readDraft, type ImportDraft } from '$lib/import/draft';

const read = (text: string) => { const s = parseCsv(text); return rowsFromSheet(s, guessMapping(s, true), true, '2026-12-29').rows; };
type Plant = { id: string; acc: string; taxonName: string; cultivar?: string | null; acquired?: string | null; sourceFrom?: string | null; importKey?: string | null; importKeySame?: string[] | null };
const typed = (n: number, more: Partial<Plant> = {}): Plant => ({ id: `p${n}`, acc: `2026-000${n}`, taxonName: 'Aloe vera', ...more });
const mark = (text: string, plants: Plant[]) => {
  const here = new Map(plants.flatMap((a) => [a.importKey, ...(a.importKeySame ?? [])].filter((k): k is string => !!k).map((k) => [k, a] as const)));
  return markSheet(read(text), { has: (k) => here.get(k) as never, dropped: new Set(), held: (no) => plants.filter((a) => a.acc === no) as never, plants, siteGiven: siteNumber({ mode: 'year', width: 4 }) });
};
const how = (rows: ImportRow[]) => rows.map((r) => (r.done ? 'done' : r.already ? 'already' : r.changed ? `left out as ${r.changedFrom}` : r.nameOnly ? `asked beside ${r.changedFrom}` : 'new'));

describe('r442a 1, 2: plants typed in by hand', () => {
  it('two typed in to try the site, then the sheet: both are asked about, a third of the name is new', () => {
    const got = mark('Name,Source\nAloe vera,Club\nAloe vera,Club\nAloe vera,Club\n', [typed(1), typed(2)]);
    expect(how(got)).toEqual(['asked beside 2026-0001', 'asked beside 2026-0002', 'new']);
    expect(got.map(undecided)).toEqual([true, true, false]);
    expect(got.map((r) => r.drop)).toEqual([true, true, false]);
  });
  it('the same date and source is a question too, and the closest line gets the plant', () => {
    expect(how(mark('Name,Acquired,Source\nAloe vera,,\nAloe vera,2024-05-01,Club\n', [typed(1, { acquired: '2024-05-01', sourceFrom: 'club' })]))).toEqual(['new', 'asked beside 2026-0001']);
  });
  it('the line lacks what the plant gives', () => {
    expect(how(mark('Name\nAloe vera\n', [typed(1, { acquired: '2024-05-01', sourceFrom: 'Club' })]))).toEqual(['asked beside 2026-0001']);
  });
  it("a line with the grower's number asks beside a number the site gave, not beside one the grower gave", () => {
    expect(how(mark('Number,Name\nC-12,Aloe vera\n', [typed(1)]))).toEqual(['asked beside 2026-0001']);
    expect(how(mark('Number,Name\nC-12,Aloe vera\n', [typed(1, { acc: 'C-11' })]))).toEqual(['new']);
    expect(how(mark('Number,Name\nC-12,Aloe vera\n', [typed(1, { importKey: 'iother#1' })]))).toEqual(['new']);
  });
  it('one found by its number is not offered to another line', () => {
    expect(how(mark('Number,Name\n2026-0001,Aloe vera\nC-12,Aloe vera\n', [typed(1)]))).toEqual(['already', 'new']);
  });
});

describe('r442a 3, 4: plants an import made', () => {
  const made = (more: Partial<Plant>) => [typed(1, { importKey: 'iolder#1', ...more })];
  it('left out with both the same, asked with one', () => {
    expect(how(mark('Name,Acquired,Source\nAloe vera,2024-05-01,Club\n', made({ acquired: '2024-05-01', sourceFrom: 'Club' })))).toEqual(['left out as 2026-0001']);
    expect(how(mark('Name,Source,Notes\nAloe vera,Club,second seedling\n', made({ sourceFrom: 'Club' })))).toEqual(['asked beside 2026-0001']);
    expect(how(mark('Name,Acquired,Notes\nAloe vera,2024-05-01,x\n', made({ acquired: '2024-05-01' })))).toEqual(['asked beside 2026-0001']);
  });
  it('another date or another source is another plant', () => {
    expect(how(mark('Name,Acquired,Source\nAloe vera,2024-06-01,Club\n', made({ acquired: '2024-05-01', sourceFrom: 'Club' })))).toEqual(['new']);
    expect(how(mark('Name,Source\nAloe vera,Uhlig\n', [typed(1, { sourceFrom: 'Club' })]))).toEqual(['new']);
  });
});

describe('r442a 5: "Same plant" is remembered', () => {
  it('the sheet read again finds the plant, and asks of nothing', () => {
    const S = 'Name,Source,Notes\nAloe vera,Club,one\nLithops lesliei,Club,two\n';
    const keys = read(S)[0].importKeys!;
    expect(how(mark(S, [typed(1)]))).toEqual(['asked beside 2026-0001', 'new']);
    expect(how(mark(S, [typed(1, { importKeySame: keys })]))).toEqual(['done', 'new']);
  });
  it('a line of three plants said to be one is that one, and its plant explains no other line', () => {
    const S = 'Name,Quantity\nAloe vera,3\n', keys = read(S)[0].importKeys!;
    expect(keys).toHaveLength(3);
    expect(how(mark(S + 'Aloe vera,1\n', [typed(1, { importKeySame: keys })]))).toEqual(['done', 'new']);
  });
});

describe('r442a 6: the words', () => {
  it('says what the two share, and what there is not to compare', () => {
    const r = { acquired: '2024-05-01', source: 'Club' };
    expect([{ acquired: '2024-05-01', sourceFrom: ' club' }, { acquired: null, sourceFrom: 'Club' }, { acquired: '2024-05-01' }, {}].map((a) => sharedWords(inCommon(r, a)))).toEqual([
      'Same name, date and source as a plant no import made.', 'Same name and source; no date to compare.', 'Same name and date; no source to compare.', 'Same name only: no date or source in common.']);
    expect(inCommon({ acquired: null, source: '' }, { acquired: null, sourceFrom: null })).toEqual({ date: false, source: false });
  });
  it("a site's number, by the collection's scheme", () => {
    expect(['2026-0001', '2024-12345', 'C-12', '26-0001', '2026-1'].map(siteNumber({ mode: 'year', width: 4 }))).toEqual([true, true, false, false, false]);
    expect(['K+K-001', 'KK-001', '2026-0001'].map(siteNumber({ mode: 'prefix', prefix: 'K+K', width: 3 }))).toEqual([true, false, false]);
  });
});

describe('r442a 7: what is kept of a review left open', () => {
  const D = (more: Partial<ImportDraft> = {}): ImportDraft => ({ at: '2026-12-29T10:00:00.000Z', name: 'plants.csv', open: 3, text: null, cells: [['Name'], ['Aloe vera']], readAs: null, dropped: [], choices: { at: '', sheet: 's', left: [], kept: [], names: {}, lastWatered: '', makePlaces: true, skipPlaces: [], paths: null, read: null, common: null }, ...more });
  it('is read as it was kept, and gone once let go', async () => {
    expect(await readDraft()).toBeNull();
    expect(await keepDraft(D())).toBe(true);
    expect(await readDraft()).toEqual(D());
    await forgetDraft();
    expect(await readDraft()).toBeNull();
    expect(await keepDraft(D({ cells: null, text: 'x'.repeat(DRAFT_MAX + 1) }))).toBe(false);
  });
  it('says how many lines wait, and that it is on this device', () => {
    expect([3, 1, 0].map((open) => draftSays(D({ open }), '2026-12-29'))).toEqual([
      'plants.csv, checked 2026-12-29, has 3 lines you have not answered yet. It is kept on this device only.',
      'plants.csv, checked 2026-12-29, has one line you have not answered yet. It is kept on this device only.',
      'plants.csv, checked 2026-12-29, is answered and not added yet. It is kept on this device only.']);
  });
});
