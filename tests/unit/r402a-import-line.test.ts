/**
 * Round 402 (Design's reply 21, the reviewer's reply 105): what the import says of the lines whose number a plant here holds,
 * where the box under it offers to update that plant. It said "skipped", and the box then offered an update.
 *
 * 1 to 5   the line's words by case: a plant the grower has, that differs, that is the same, that the sheet names twice;
 *          a number another plant holds, counted apart; what neither is known of stays as it was said;
 * 6        a genus's quotation does not end on "including these", which announced a list it does not hold, and one that does
 *          is read once more.
 *
 * On 4bdf79f7, read from its code and not run there: each fails (`alreadySaid` did not exist; Drymaria's quotation kept the sentence).
 */
import 'fake-indexeddb/auto';
import { wipeMeta } from './helpers/isolate';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { NameCheck } from '$lib/import/check';
vi.setConfig({ testTimeout: 120_000, hookTimeout: 60_000 });

const TODAY = '2026-12-25';
async function boot() {
  vi.resetModules();
  const vault = await import('$lib/db/vault');
  const { collection } = await import('$lib/db/collection.svelte');
  const plan = await import('$lib/import/plan');
  const commit = await import('$lib/import/commit');
  const csv = await import('$lib/import/csv');
  const rows = await import('$lib/import/rows');
  const update = await import('$lib/import/update');
  await collection.load();
  return { vault, c: collection, plan, commit, csv, rows, update };
}
type B = Awaited<ReturnType<typeof boot>>;
let b: B;
beforeEach(async () => {
  b = await boot();
  await b.vault.wipeVault();
  await wipeMeta(b.vault);
  await b.vault.setMeta('device', 'aaaaaaaaaaaa');
  b = await boot();
});

const read = (text: string) => {
  const s = b.csv.parseCsv(text);
  const m = b.csv.guessMapping(s, true);
  const own = b.csv.ownColumns(s, true, b.c.ownFields, m);
  return b.rows.rowsFromSheet(s, m, true, TODAY, { dateOrder: null, own, extra: b.csv.unmappedColumns(s, m, true).extra.filter((x) => !own.some((o) => o.i === x.i)) }).rows;
};
/** The sheet's first import, as the page makes it. */
async function bring(text: string) {
  const rows = read(text);
  const r = await b.commit.commitImport(rows, new Map(), b.plan.planNumbers(rows, [], b.c.scheme, 2026, (n) => b.c.isNumberTaken(n)), { makePlaces: true });
  expect(r.failed).toBeNull();
  return r;
}
const nodes = () => b.c.locations.map((l) => ({ id: l.id, name: l.name, parentId: b.c.locationPath(l.id).at(-2)?.id ?? null }));
/** What the corrected sheet would change, as the page works it out. */
const plan = (text: string, more: Partial<Parameters<B['update']['planUpdate']>[1]> = {}) => b.update.planUpdate(read(text), {
  plants: b.c.accessions, removed: b.c.noLongerHeld().removed.map((a) => a.acc!), checks: new Map(), places: nodes(), makes: () => true, placeName: (id) => b.c.locationName(id), own: b.c.ownFields, today: TODAY, ...more
});
const plant = (no: string) => b.c.accessions.find((a) => a.acc === no)! as unknown as Record<string, unknown> & { id: string };

/** The lines as the review marks them, and what the page says of them. */
const said = (text: string, checks: Array<[string, NameCheck]> = [], kept: number[] = []) => {
  const rows = b.plan.markAlreadyImported(read(text), (n) => b.c.accessions.filter((a) => a.acc === n)).filter((r) => r.already).map((r) => (kept.includes(r.line) ? { ...r, drop: false } : r));
  const x = b.update.alreadySaid(rows, plan(text, { checks: new Map(checks), adding: new Set(rows.filter((r) => !r.drop).map((r) => r.key)) }));
  return [x.words.join(' '), x.rest.map((r) => r.line)];
};
const missing: NameCheck = { s: 'missing' };

describe('the line above the box', () => {
  beforeEach(() => bring('number,species,from\nA1,Aloe vera,Mesa\nA2,Lithops lesliei,Mesa\nA3,Copiapoa cinerea,Mesa\n'));
  it('1. a plant the grower has, that differs from the sheet', () => {
    expect(said('number,species,from\nA1,Aloe vera,Uhlig\n')).toEqual(['One line is for a plant you already have, so it is not added again. What differs is below.', []]);
    expect(said('number,species,from\nA1,Aloe vera,Uhlig\nA2,Lithops lesliei,Mesa\n')[0]).toBe('2 lines are for plants you already have, so they are not added again. What differs is below.');
  });
  it('2. all the same, a blank cell being no difference', () => {
    expect(said('number,species,from\nA1,Aloe vera,\nA2,Lithops lesliei,Mesa\n')[0]).toBe('2 lines are for plants you already have, so they are not added again. Nothing the sheet gives differs.');
  });
  it('3. a number the sheet gives twice, under the plant\'s own name', () => {
    expect(said('number,species,from\nA1,Aloe vera,Uhlig\nA1,Aloe vera,Mesa\n')[0]).toBe('2 lines are for plants you already have, so they are not added again. The box says why nothing is updated.');
  });
  it('4. a number another plant holds is counted apart', () => {
    const one = 'One line gives a number that another plant here holds, so it is not added. The box says which.';
    expect(said('number,species,from\nA3,Copiapoa gigantea,Uhlig\n', [['Copiapoa gigantea', missing]])).toEqual([one, []]);
    expect(said('number,species,from\nA1,Aloe vera,Uhlig\nA3,Copiapoa gigantea,Uhlig\n', [['Copiapoa gigantea', missing]])[0]).toBe(`One line is for a plant you already have, so it is not added again. What differs is below. ${one}`);
    expect(said("number,species,from\nA1,Aloe arborescens,\nA2,Lithops lesliei 'Albinica',\nA3,Copiapoa gigantea,\n", [['Copiapoa gigantea', missing], ['Aloe arborescens', missing]])[0]).toContain('2 lines give numbers that other plants here hold, so they are not added. The box says which.');
  });
  it('5. what the reference has not said, and a line being added, are said as before', () => {
    expect(said('number,species,from\nA3,Copiapoa gigantea,Uhlig\n')).toEqual(['', [2]]);
    expect(said('number,species,from\nA3,Copiapoa gigantea,Uhlig\n', [['Copiapoa gigantea', { s: 'unchecked' }]])).toEqual(['', [2]]);
    expect(said('number,species,from\nA1,Aloe vera,Uhlig\nA2,Lithops lesliei,Uhlig\n', [], [2])).toEqual(['One line is for a plant you already have, so it is not added again. What differs is below.', [2]]);
  });
});

it('6. a quotation does not end on "including these"', async () => {
  const { sentenceCut } = await import('$core/text');
  const { genusPassedBy } = await import('$dossier/genus-fill');
  const was = 'Drymaria is a genus of plants in the family Caryophyllaceae. It contains many species including these from northeastern Mexico.', now = 'Drymaria is a genus of plants in the family Caryophyllaceae.';
  expect(sentenceCut(`${was.slice(0, -1)}:`)).toEqual({ text: now, cut: true });
  const rec = (text: string) => JSON.stringify({ genus: 'Drymaria', slug: 'drymaria', status: 'ok', summary: { text }, at: '2026-12-25T12:31:44.168Z' });
  const known = { family: 'Caryophyllaceae', epithets: new Set(['villosa']) };
  expect(genusPassedBy(rec(was), false, known)).toBe(false);
  expect(genusPassedBy(rec(now), false, known)).toBe(true);
});
