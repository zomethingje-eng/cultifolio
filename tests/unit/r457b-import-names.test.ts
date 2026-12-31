/**
 * Round 457, part B, 1 and 2 (an outside review of 31 December 2026): a sheet's line under another name, and a line left out. Proves:
 *
 * 1. A line under the name a plant was received under is compared with that plant: left out where the date and the source
 *    are both the same, asked about where not.
 * 2. A line whose name the reference has under another name is asked about beside the plant of that name, once the
 *    reference has answered, and always as a question. An answer stands when the sheet is read again; a plant one line is
 *    beside is not put beside another; "cf." stays "cf.".
 * 3. A name put right is compared under the new name.
 * 4. The words, where the names differ.
 * 5. A line left out by hand is out again in a later opening with its day, until taken in and added; one the import left
 *    out by itself, or answered as a plant here, is not kept.
 *
 * On 8e20cde1: FAILED whole (`compareAgain` and `$lib/import/left` did not exist). There 1 gave a new plant with no word.
 */
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { compareAgain, decide, keptChoices, markSheet, sharedWords, siteNumber, undecided, useSpecies, type ImportRow } from '$lib/import/plan';
import { chosenAgain, lineChoices } from '$lib/import/choices';
import { keepLeft, leftAfter, readLeft } from '$lib/import/left';
import { guessMapping, parseCsv } from '$lib/import/csv';
import { rowsFromSheet } from '$lib/import/rows';

const read = (text: string) => { const s = parseCsv(text); return rowsFromSheet(s, guessMapping(s, true), true, '2026-12-31').rows; };
type Plant = { id: string; acc: string; taxonName: string; nameAsReceived?: string | null; acquired?: string | null; sourceFrom?: string | null; importKey?: string | null };
const typed = (n: number, more: Partial<Plant> = {}): Plant => ({ id: `p${n}`, acc: `2026-000${n}`, taxonName: 'Cattleya coccinea', ...more });
const here = (plants: Plant[], left: Record<string, string> = {}) => ({ has: (k: string) => plants.find((a) => a.importKey === k) as never, dropped: new Set<string>(), held: (no: string) => plants.filter((a) => a.acc === no) as never, plants, siteGiven: siteNumber({ mode: 'year', width: 4 }), left });
const how = (rows: ImportRow[]) => rows.map((r) => (r.leftOn ? `left ${r.leftOn}` : r.changed ? `left out as ${r.changedFrom}` : r.nameOnly ? `asked beside ${r.changedFrom}` : 'new'));
const OLD: Record<string, string> = { 'Sophronitis coccinea': 'Cattleya coccinea', 'Sophronitis cernua': 'Cattleya cernua' };
const also = (r: ImportRow) => { const p = r.name.replace('cf. ', ''); return OLD[p] ? useSpecies(r.name, OLD[p]) : null; };
const both = (text: string, plants: Plant[]) => { const rows = read(text), h = here(plants), marked = markSheet(rows, h); return { marked, again: compareAgain(rows, marked, h) }; };

describe('r457b 1: the name a plant was received under', () => {
  const P = (more: Partial<Plant>) => [typed(1, { nameAsReceived: 'Sophronitis coccinea', importKey: 'iolder#1', ...more })];
  it('is the line itself with the same date and source, and a question with less', () => {
    expect(how(markSheet(read('Name,Acquired,Source\nSophronitis coccinea,2024-05-01,Club\n'), here(P({ acquired: '2024-05-01', sourceFrom: 'Club' }))))).toEqual(['left out as 2026-0001']);
    const [r] = markSheet(read('Name,Source,Notes\nSophronitis coccinea,Club,x\n'), here(P({ sourceFrom: 'Club' })));
    expect([r.nameOnly, r.drop, r.via, r.hereName]).toEqual([true, true, 'received', 'Cattleya coccinea']);
    expect(how(markSheet(read('Name,Source\nSophronitis coccinea,Uhlig\n'), here(P({ sourceFrom: 'Club' }))))).toEqual(['new']);
  });
  it('a plant filed under the line\'s own name comes first', () => {
    expect(how(markSheet(read('Name\nSophronitis coccinea\n'), here([typed(1, { nameAsReceived: 'Sophronitis coccinea' }), typed(2, { taxonName: 'Sophronitis coccinea' })])))).toEqual(['asked beside 2026-0002']);
  });
});

describe('r457b 2, 3: the reference\'s name for the line', () => {
  it('asks, with the same date and source too, and one plant answers one line', () => {
    const { marked, again } = both('Name,Acquired,Source\nSophronitis coccinea,2024-05-01,Club\nSophronitis coccinea,2024-05-01,Club\nSophronitis cernua,,\n', [typed(1, { acquired: '2024-05-01', sourceFrom: 'Club', importKey: 'iolder#1' })]);
    expect(how(marked)).toEqual(['new', 'new', 'new']);
    const got = again(marked, also);
    expect(how(got)).toEqual(['asked beside 2026-0001', 'new', 'new']);
    expect([got[0].via, got[0].drop, undecided(got[0])]).toEqual(['reference', true, true]);
    expect(how(again(got, also))).toEqual(['asked beside 2026-0001', 'new', 'new']);
  });
  it('an answer stands, asked again or read again, and a line dropped or taken in by hand is not asked about', () => {
    const { marked, again } = both('Name\nSophronitis coccinea\n', [typed(1)]);
    const asked = again(marked, also), told = decide(asked, new Set([asked[0].key]), 'new');
    expect(again(told, also)[0]).toBe(told[0]);
    expect(keptChoices(marked[0], told[0])).toMatchObject({ nameOnly: true, decided: 'new', drop: false, hereId: 'p1' });
    expect(undecided(again([keptChoices(marked[0], asked[0])], also)[0])).toBe(true);
    // Kept in a review taken up another day: the reference's answer does not ask it afresh.
    expect(again(chosenAgain(marked, lineChoices(told)), also)[0].nameOnly).toBeUndefined();
    expect(how(again([{ ...marked[0], drop: true }], also))).toEqual(['new']);
  });
  it('a qualified name is not the plain one', () => {
    const { marked, again } = both('Name\nSophronitis cf. coccinea\n', [typed(1)]);
    expect(how(again(marked, also))).toEqual(['new']);
  });
  it('a name put right is compared as it stands', () => {
    const { marked, again } = both('Name\nCatleya cocinea\n', [typed(1)]);
    expect(how(again(marked, () => null))).toEqual(['new']);
    expect(how(again([{ ...marked[0], name: 'Cattleya coccinea' }], () => null))).toEqual(['asked beside 2026-0001']);
  });
});

it('r457b 4: the words say what puts the two together', () => {
  expect(sharedWords({ date: false, source: true }, 'received')).toBe('The plant here came under the name on this line. Same source; no date to compare.');
  expect(sharedWords({ date: false, source: false }, 'reference')).toBe('The reference has the name on this line as the name of the plant here. No date or source in common.');
  expect(sharedWords({ date: true, source: true })).toBe('Same name, date and source as a plant no import made.');
});

describe('r457b 5: a line left out', () => {
  it('is out again with its day, and let go once taken in and added', async () => {
    const S = 'Name\nAloe vera\nHoya carnosa\n', rows = read(S).map((r, i) => ({ ...r, drop: i === 0 }));
    await keepLeft(rows, '2026-12-03');
    const left = await readLeft();
    const [a, b] = markSheet(read(S), here([typed(1, { taxonName: 'Aloe vera' })], left));
    expect([a.leftOn, a.drop, a.nameOnly, b.leftOn, b.drop]).toEqual(['2026-12-03', true, undefined, undefined, false]);
    await keepLeft([a, b], '2026-12-31');
    expect(Object.values(await readLeft())).toEqual(['2026-12-03']); // the day it was first left out
    await keepLeft([{ ...a, drop: false }], '2026-12-31');
    expect(await readLeft()).toEqual({});
  });
  it('is the grower\'s own leaving out, not the import\'s', () => {
    const [r] = read('Name\nAloe vera\n').map((x) => ({ ...x, drop: true }));
    expect(Object.keys(leftAfter({}, [{ ...r, already: true }, { ...r, changed: true }, { ...r, nameOnly: true, decided: 'same' }, { ...r, done: true }], '2026-12-31'))).toEqual([]);
  });
});
