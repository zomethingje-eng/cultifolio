/**
 * Round 430 (an outside review of 27 December 2026): what an import writes on plants the grower already has, and its Undo.
 *
 * 1. Undo blanks what a run filled on older plants before it asks whether a space it made is empty; a field changed
 *    since stays, and is named; the same sheet offers it again; encrypted or synced, the mark holds stamps and no value.
 * 2. A mark with fills is read, kept and joined: a run that only fills has one, over the import before; a stopped import
 *    and its finish are one; a mark kept before this round reads as it did.
 * 3. A later watering or repotting is offered, never an earlier or an equal one, never one taken off, never where the
 *    grower put the sheet's day right; written once, and Undo takes it back.
 * 4. The note gives each number apart, and an end with dates alone says so.
 *
 * On b2741a37: the file does not load (no `undoImported`, `laterOf` or `openParts`), so it FAILED whole. The Undo of then is
 * still what a mark without fills gets, and 1 holds what it did: the older plant keeps the space, and the space is kept as
 * "something else is in it". Read in that code: 2 a run that only fills left no mark; 3 the line was counted the same.
 */
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { wipeMeta } from './helpers/isolate';
import { laterOf, laterWords } from '../../src/lib/import/finish';
import { forgetImport, importedWords, joinImports, keepImport, markOpen, openParts, openWords, readImport, readOpen, stoppedMark, takenBackWords, undoAskWords, undoLabel, LAST_IMPORT, type ImportMark } from '../../src/lib/import/undo';
import { blankRow, type ImportRow } from '../../src/lib/import/plan';
import type { Accession } from '../../src/lib/db/types';

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });
const TODAY = '2026-12-27';
const pause = () => new Promise((ok) => setTimeout(ok, 160)); // no hand edits a plant in the moment its import writes it

async function boot() {
  vi.resetModules();
  const vault = await import('$lib/db/vault');
  const { collection } = await import('$lib/db/collection.svelte');
  const m = {
    vault, c: collection, plan: await import('$lib/import/plan'), commit: await import('$lib/import/commit'), csv: await import('$lib/import/csv'), rows: await import('$lib/import/rows'),
    fill: await import('$lib/import/fill'), update: await import('$lib/import/update'), set: await import('$lib/import/sheet-set')
  };
  await vault.wipeVault();
  await wipeMeta(vault);
  await vault.setMeta('device', 'aaaaaaaaaaaa');
  await collection.load();
  return m;
}
type B = Awaited<ReturnType<typeof boot>>;
const read = (b: B, text: string) => { const s = b.csv.parseCsv(text); return b.rows.rowsFromSheet(s, b.csv.guessMapping(s, true), true, TODAY, { dateOrder: null }).rows; };
/** The sheet as the page reads it: the lines to add, and those whose plants are here. */
function review(b: B, text: string) {
  const all = b.c.allAccessions(), here = new Map(all.filter((a) => a.importKey).map((a) => [a.importKey!, a]));
  const marked = b.plan.markSheet(read(b, text), { has: (k) => here.get(k), dropped: new Set(), held: () => [], plants: all });
  const live = marked.filter((r) => !r.done);
  const fill = marked.filter((r) => r.done).map((r) => ({ r, plants: b.fill.plantsOfDone(r, (k) => here.get(k), (id) => (b.c.exists('accession', id) ? b.c.accession(id) : undefined)) }));
  const u = b.update.planUpdate(marked, { plants: b.c.accessions, checks: new Map(), places: [], makes: () => true, placeName: String, own: [], today: TODAY, changedHere: b.set.changedHere, byKey: (k) => { const a = here.get(k); return a && b.c.accession(a.id); }, lines: (ids) => b.c.linesOf(ids) });
  return { live, fill, u, later: u.later.map((p) => ({ r: p.r, plants: [b.c.accession(p.id)!] })) };
}
const add = (b: B, rows: ImportRow[], opts = {}) => b.commit.commitImport(rows, new Map(), b.plan.planNumbers(rows, [], b.c.scheme, 2026, (no) => b.c.isNumberTaken(no)), { makePlaces: true, ...opts });
type Result = Awaited<ReturnType<typeof add>>;
const markOf = (r: Result): ImportMark => ({ at: new Date().toISOString(), plants: r.added.map((a) => a.id), places: r.placeIds, ...r.wrote });
const lines = (b: B) => b.c.accessions.flatMap((a) => b.c.events(a.id).filter((e) => e.t === 'water' || e.t === 'repot').map((e) => `${e.t} ${e.d}`)).sort();

describe('r430a 1: Undo and the plants a run filled', () => {
  const SHEET = 'Name,Space,Notes\nAloe vera,Blue Bench,Control 27\nAloe vera,Blue Bench,Control 27\n';
  it('gives back exactly what was there, and the sheet offers it again', async () => {
    const b = await boot();
    await add(b, read(b, SHEET).slice(0, 1), { makePlaces: false });
    await pause();
    const old = b.c.accessions[0], before = [old.locationId ?? null, old.notes];
    expect(before).toEqual([null, 'Control 27\nSpace in the sheet: Blue Bench']);
    const one = review(b, SHEET);
    const r = await add(b, one.live, { fill: one.fill });
    expect([r.added.length, r.filled!.plants, r.placeIds.length]).toEqual([1, 1, 1]);
    expect(r.wrote!.fills!.map((x) => [x.id, Object.keys(x.f)])).toEqual([[old.id, ['locationId']]]);
    expect(JSON.stringify(r.wrote)).not.toContain(b.c.accession(old.id)!.locationId!); // a stamp, never the value
    const back = await b.update.undoImported(markOf(r));
    expect(back).toEqual({ plants: 1, places: 1, kept: [], filled: 1, dates: 0, left: [] });
    const now = b.c.accession(old.id)!;
    expect([now.locationId ?? null, now.notes, b.c.locations.length, b.c.accessions.length]).toEqual([...before, 0, 1]);
    const two = review(b, SHEET);
    expect(b.set.changedHere(now, 'locationId')).toBe(false);
    expect((await add(b, two.live, { fill: two.fill })).filled!.plants).toBe(1);
  });
  it('a mark without fills undoes as it did: the plants it made go, and the space the older one was given stays', async () => {
    const b = await boot();
    await add(b, read(b, SHEET).slice(0, 1), { makePlaces: false });
    await pause();
    const old = b.c.accessions[0].id, one = review(b, SHEET), r = await add(b, one.live, { fill: one.fill });
    const m = { at: new Date().toISOString(), plants: r.added.map((a) => a.id), places: r.placeIds };
    expect(await b.c.undoImport(m.plants, m.places)).toMatchObject({ plants: 1, places: 0, kept: ['Blue Bench'] });
    expect(b.c.accession(old)!.locationId).toBe(r.placeIds[0]);
    expect(await b.update.undoImported(m)).toMatchObject({ filled: 0, dates: 0, left: [] });
  });
  it('a field changed since stays with its space, and is named; done twice, it takes nothing more', async () => {
    const b = await boot();
    const S = (pot: string, from: string) => `Name,Notes,Pot,Space\nAloe vera,a,${pot},${from}\nAloe vera,b,${pot},${from}\n`;
    await add(b, read(b, S('', 'Shed')), { makePlaces: false });
    await pause();
    const [x, y] = b.c.accessions, one = review(b, S('8 cm', 'Shed'));
    const r = await add(b, one.live, { fill: one.fill });
    expect(r.added).toHaveLength(0);
    await pause();
    await b.c.put('accession', x.id, { medPot: '10 cm' });
    const sill = await b.c.addLocation({ name: 'Sill' });
    await b.c.put('accession', y.id, { locationId: sill.id });
    const m = markOf(r), back = await b.update.undoImported(m);
    expect([back.filled, back.places, back.kept]).toEqual([2, 1, []]);
    expect(back.left.sort()).toEqual([`the pot of ${x.acc}`, `the space of ${y.acc}`].sort());
    expect([b.c.accession(x.id)!.medPot, b.c.accession(x.id)!.locationId, b.c.accession(y.id)!.medPot, b.c.accession(y.id)!.locationId]).toEqual(['10 cm', null, null, sill.id]);
    expect(await b.update.undoImported(m)).toMatchObject({ plants: 0, filled: 0, dates: 0 });
  });
  it('nothing a plant took since the review is written over', async () => {
    const b = await boot();
    await add(b, read(b, 'Name,Notes,Pot\nAloe vera,a,\n'));
    const one = review(b, 'Name,Notes,Pot\nAloe vera,a,8 cm\n');
    await b.c.put('accession', b.c.accessions[0].id, { medPot: '11 cm' });
    const r = await add(b, one.live, { fill: one.fill });
    expect([r.filled, b.c.accessions[0].medPot]).toEqual([undefined, '11 cm']);
  });
});

describe('r430a 2: the mark', () => {
  let kept: Map<string, string>;
  beforeEach(() => {
    kept = new Map();
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v), removeItem: (k: string) => kept.delete(k) });
    vi.stubGlobal('navigator', { locks: { query: async () => ({ held: [] }) } });
  });
  afterEach(() => vi.unstubAllGlobals());
  const at = new Date().toISOString();
  const F = (id: string, t = '1') => ({ id, f: { medPot: t } });

  it('a run that only fills has a mark, and the import before is offered again after it', () => {
    const big: ImportMark = { at, plants: ['a', 'b'], places: [] };
    keepImport(big);
    keepImport({ at, plants: [], places: [], fills: [F('a')] });
    keepImport({ at, plants: [], places: [], fills: [F('b')] });
    const m = readImport(Date.now(), () => true)!;
    expect([m.fills, m.under]).toEqual([[F('b')], big]);
    expect(importedWords(m, () => true, '1999-01-01')).toBe('Filled 1 plant you had from a sheet yesterday.');
    expect(undoLabel(m, () => true)).toBe('Undo what it wrote');
    expect(undoAskWords(m)).toBe('Take back what it filled or dated on plants you had, where you have not changed it since?');
    expect(readImport(Date.now(), () => false)).toBeNull();
    forgetImport();
    expect(readImport(Date.now(), () => true)).toEqual(big);
    forgetImport();
    expect(kept.has(LAST_IMPORT)).toBe(false);
  });
  it('a mark kept before this round reads as it did, and one of a shape not known is not read', () => {
    const m: ImportMark = { at, plants: ['a'], places: ['s'] };
    kept.set(LAST_IMPORT, JSON.stringify(m));
    expect(readImport(Date.now(), () => true)).toEqual(m);
    expect(importedWords(m, () => true, '1999-01-01')).toBe('Imported 1 plant and 1 space yesterday.');
    expect(undoAskWords(m)).toBe('Remove the plants it added, and the spaces it made if nothing else is in them?');
    kept.set(LAST_IMPORT, JSON.stringify({ ...m, fills: [{ id: 'a' }] }));
    expect(readImport(Date.now(), () => true)).toBeNull();
  });
  it('two parts are one: the fills of both, none of a plant either made', () => {
    const j = joinImports({ at, plants: ['a'], places: [], fills: [F('x', '1'), F('b')] }, { at, plants: ['b'], places: [], fills: [F('x', '2'), F('a')], lines: [{ id: 'e', acc: 'x', t: '3' }, { id: 'g', acc: 'a', t: '4' }] });
    expect([j.fills, j.lines]).toEqual([[F('x', '2')], [{ id: 'e', acc: 'x', t: '3' }]]);
    const open = { at, name: 'p.csv', done: 0, total: 2, keys: ['k'], places: ['s'], fills: [F('x')] };
    expect(stoppedMark(open, [], null)).toEqual({ at, plants: [], places: ['s'], fills: [F('x')] });
    expect(stoppedMark(open, ['a'], { at, plants: ['a'], places: [], fills: [F('y')] }).fills).toEqual([F('y'), F('x')]);
  });
  it('a page closed after the plants were filled leaves an Undo that knows it', async () => {
    markOpen({ at: new Date(Date.now() - 60_000).toISOString(), name: 'p.csv', done: 1, total: 2, keys: ['k1', 'k2'], places: ['s'], fills: [F('x')] });
    await readOpen(() => ({ all: 2, plants: ['a', 'b'], at: Date.now() - 30_000 }));
    expect(readImport(Date.now(), () => true)).toMatchObject({ plants: ['a', 'b'], places: ['s'], fills: [F('x')] });
  });
  it('4. the note gives each number apart, and reads as it did', () => {
    const m = { at, name: 'p.csv', done: 2, total: 2 }, missing = { watered: ['C-3', 'C-4'], repotted: [], mothers: [] };
    const open = { ...m, keys: ['a', 'b'], after: { watered: [0, 1], repotted: [], mothers: [] } };
    expect(openParts(open, missing).filter((_, i) => i % 2)).toEqual(['C-3', 'C-4']);
    expect(openWords(open, missing)).toContain('the last watering of 2 plants (C-3, C-4).');
    expect(takenBackWords({ filled: 6, dates: 1, left: ['the pot of A1'] })).toBe('What it filled on 6 plants you had is blank again. The date it recorded on plants you had is taken off. Changed since, so left as it is: the pot of A1.');
    expect(takenBackWords({})).toBe('');
  });
});

describe('r430a 3: a later watering or repotting', () => {
  it('later alone, or where there is none; not one taken off, nor where the day was put right', () => {
    const r = { ...blankRow('r', 2, 'Aloe vera'), watered: '2026-09-10', repotted: '2026-03-04', pot: '8 cm' } as ImportRow, a = { id: 'p' } as Accession, sheet = 'as given in the imported sheet';
    const of = (l: Parameters<typeof laterOf>[2]) => { const x = laterOf(r, a, l); return [x.lines.map((y) => `${y.line.t} ${y.line.d} after ${y.held}`), x.corrected]; };
    const potted = { t: 'repot', d: '2026-03-04' };
    expect(of([])).toEqual([['water 2026-09-10 after null', 'repot 2026-03-04 after null'], false]);
    expect(of([potted, { t: 'water', d: '2026-09-01' }])).toEqual([['water 2026-09-10 after 2026-09-01'], false]);
    for (const d of ['2026-09-10', '2026-09-11']) expect(of([potted, { t: 'water', d }])).toEqual([[], false]);
    expect(of([potted, { t: 'water', d: '2026-09-10', note: sheet, gone: true }])).toEqual([[], false]);
    expect(of([potted, { t: 'water', d: '2026-09-08', note: sheet, moved: true }])).toEqual([[], true]);
    expect(laterWords([laterOf(r, a, []), laterOf(r, a, [potted])])).toBe('a later watering for 2 plants and a later repotting for 1 plant');
  });
  it('found by number and by line, of every plant of a line, written once, and undone', async () => {
    const b = await boot();
    const S = (d: string) => `Number,Name,Notes,Qty,Last watered\nA1,Aloe vera,n,1,${d}\n,Aloe vera,three,3,${d}\n`;
    await add(b, read(b, S('')));
    expect(lines(b)).toEqual([]);
    await b.c.addEventsIds([{ acc: b.c.accessions.find((a) => a.acc === 'A1')!.id, d: '2026-09-02', t: 'water' }]);
    const one = review(b, S('2026-09-01'));
    expect([one.u.later.length, one.u.later.every((p) => p.no !== 'A1'), one.u.same]).toEqual([3, true, 1]);
    const two = review(b, S('2026-09-05'));
    expect([two.u.later.length, two.u.same]).toEqual([4, 0]);
    const r = await add(b, two.live, { later: two.later });
    expect(r.later).toEqual({ lines: 4, plants: 4 });
    expect(r.wrote!.lines).toHaveLength(4);
    expect(lines(b)).toEqual(['water 2026-09-02', ...Array(4).fill('water 2026-09-05')]);
    // Pressed again from the same review, another tab's say: nothing is written twice.
    expect((await add(b, two.live, { later: two.later })).later).toBeUndefined();
    expect(review(b, S('2026-09-05')).u.later).toEqual([]);
    await pause();
    const mine = r.wrote!.lines![0];
    await b.c.put('event', mine.id, { d: '2026-09-06' });
    const back = await b.update.undoImported(markOf(r));
    expect([back.dates, back.left]).toEqual([3, [`the watering of ${b.c.accession(mine.acc)!.acc}`]]);
    expect(lines(b)).toEqual(['water 2026-09-02', 'water 2026-09-06']);
    expect(review(b, S('2026-09-05')).u.later).toHaveLength(3); // what an Undo took off may be asked for again
    expect(review(b, S('2026-09-07')).u.corrected).toEqual([b.c.accession(mine.acc)!.acc]);
  });
});
