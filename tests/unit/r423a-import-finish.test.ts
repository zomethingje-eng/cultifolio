/**
 * Round 423 (the fourth outside reviews of 26 December 2026): an import whose page was closed, finished from its sheet.
 *
 * 1. The plants already in get the dated lines and the mother plants their lines give and they lack, once.
 * 2. What was chosen in the review is kept, sealed with the collection, and made again for that sheet alone.
 * 3. Undo covers the spaces of a press that added no plant, and leaves a space the grower changed.
 * 4. The note stands until what the sheet gives is written.
 *
 * On 9b774beb the file does not load (no such code). By that code: 1 the dated lines and the mothers were written for new
 * plants alone; 2 the choices were in the page only; 3 a changed space was removed, and the first press's spaces were in
 * no mark; 4 the note was gone from the second page on. The page itself: tests/e2e/r423b-import-finish.spec.ts.
 */
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { wipeMeta } from './helpers/isolate';
import { landedOf, owedTo } from '../../src/lib/import/finish';
import { chosenAgain, lineChoices, sameLines, sheetCode } from '../../src/lib/import/choices';
import { keepImport, keptWords, markOpen, openDone, openWords, missingAfter, readImport, readOpen, stoppedMark, OPEN_IMPORT } from '../../src/lib/import/undo';
import { blankRow, type ImportRow } from '../../src/lib/import/plan';
import type { Accession } from '../../src/lib/db/types';

vi.mock('$app/environment', () => ({ browser: true, dev: false, building: false, version: 'test' }));
vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

async function boot() {
  vi.resetModules();
  const vault = await import('$lib/db/vault');
  const { collection } = await import('$lib/db/collection.svelte');
  const plan = await import('$lib/import/plan');
  const commit = await import('$lib/import/commit');
  const csv = await import('$lib/import/csv');
  const rows = await import('$lib/import/rows');
  const fill = await import('$lib/import/fill');
  const choices = await import('$lib/import/choices');
  const seal = await import('$lib/db/seal');
  await vault.wipeVault();
  await wipeMeta(vault);
  await vault.setMeta('device', 'aaaaaaaaaaaa');
  await collection.load();
  return { vault, c: collection, plan, commit, csv, rows, fill, choices, seal };
}
type B = Awaited<ReturnType<typeof boot>>;
const SHEET = 'number,species,last watered,last repotted,taken from\nA1,Copiapoa cinerea,2026-09-01,2026-03-04,\nA2,Copiapoa cinerea,2026-09-02,,A1\nA3,Copiapoa cinerea,2026-09-03,,A1\n';
const read = (b: B, text: string) => { const s = b.csv.parseCsv(text); const h = b.csv.detectHeader(s); return b.rows.rowsFromSheet(s, b.csv.guessMapping(s, h), h, '2026-10-05', { dateOrder: null }).rows; };
const add = (b: B, rows: ImportRow[], opts = {}) => b.commit.commitImport(rows, new Map(), b.plan.planNumbers(rows, [], b.c.scheme, 2026, (no) => b.c.isNumberTaken(no)), { makePlaces: true, ...opts });
/** The same sheet opened again, as the page reads it. */
function again(b: B, text: string, keys: string[]) {
  const all = b.c.allAccessions(), here = new Map(all.filter((a) => a.importKey).map((a) => [a.importKey!, a]));
  const marked = b.plan.markSheet(read(b, text), { has: (k) => here.get(k), dropped: new Set(), held: () => [], plants: all });
  const finish = landedOf(marked.filter((r) => r.done), new Set(keys), (r) => b.fill.plantsOfDone(r, (k) => here.get(k), (id) => (b.c.exists('accession', id) ? b.c.accession(id) : undefined)));
  return { live: marked.filter((r) => !r.done), finish };
}
const byNo = (b: B, no: string) => b.c.accessions.find((a) => a.acc === no)!;
const lines = (b: B) => b.c.accessions.flatMap((a) => b.c.events(a.id).map((e) => `${a.acc} ${e.t} ${e.d}`)).sort();

describe('r423a 1: what the plants already in are owed', () => {
  it('the dated lines and the mothers are written once, beside the plants still missing', async () => {
    const b = await boot(), sheet = read(b, SHEET), keys = sheet.flatMap((r) => r.importKeys!);
    // Two plants in and nothing after them, as a page closed there leaves it.
    await add(b, sheet.slice(0, 2).map((r) => ({ ...r, watered: null, repotted: null, mother: null })) as ImportRow[]);
    expect(lines(b)).toEqual([]);
    expect(b.c.heldByKey(keys[0])).toMatchObject({ watered: false, repotted: false });
    const { live, finish } = again(b, SHEET, keys);
    expect([live.length, finish.length]).toEqual([1, 2]);
    const r = await add(b, live, { finish });
    expect(r.added).toHaveLength(1);
    expect(r.finished).toMatchObject({ lines: 3, mothers: 1 });
    expect(r.finished!.ids).toHaveLength(2);
    expect(r.dated).toEqual({ lines: 1, failed: null });
    const want = ['A1 repot 2026-03-04', 'A1 water 2026-09-01', 'A2 water 2026-09-02', 'A3 water 2026-09-03'];
    expect(lines(b)).toEqual(want);
    expect([byNo(b, 'A2').motherAcc, byNo(b, 'A3').motherAcc]).toEqual([byNo(b, 'A1').id, byNo(b, 'A1').id]);
    // Once more: nothing is owed, and nothing written.
    const next = again(b, SHEET, keys);
    const r2 = await add(b, next.live, { finish: next.finish });
    expect([r2.added.length, r2.finished]).toEqual([0, undefined]);
    expect(lines(b)).toEqual(want);
  });

  it('a line of that day, a line taken off, and a mother set by hand are left alone; another day\'s watering is not the sheet\'s', () => {
    const r = { ...blankRow('r1', 2, 'Copiapoa cinerea'), watered: '2026-09-01', repotted: '2026-03-04', mother: 'A1' } as ImportRow;
    const a = { id: 'p', acc: 'A2' } as Accession;
    const owed = (l: Array<{ t: string; d: string; note?: string }>, p = a, whole: string | null = null, row = r) => { const o = owedTo(row, p, l, whole); return [o.lines.map((e) => `${e.t} ${e.d}`), o.mother]; };
    expect(owed([])).toEqual([['water 2026-09-01', 'repot 2026-03-04'], true]);
    expect(owed([{ t: 'water', d: '2026-09-01' }])).toEqual([['repot 2026-03-04'], true]);
    expect(owed([{ t: 'water', d: '2026-09-20' }])[0]).toEqual(['water 2026-09-01', 'repot 2026-03-04']);
    expect(owed([{ t: 'water', d: '2026-08-30', note: 'as given in the imported sheet' }, { t: 'repot', d: '2026-03-05', note: 'into 8 cm, as given in the imported sheet' }])[0]).toEqual([]);
    expect(owed([], { ...a, motherAcc: 'x' } as Accession)[1]).toBe(false);
    expect(owed([], { ...a, notes: 'Taken from: A1' } as Accession)[1]).toBe(false);
    // The whole sheet's last watering, for a line that gives none.
    expect(owed([], a, '2026-09-09', { ...r, watered: null } as ImportRow)[0]).toEqual(['water 2026-09-09', 'repot 2026-03-04']);
  });
});

describe('r423a 2: the choices made in the review', () => {
  const row = (n: number, o: Partial<ImportRow> = {}): ImportRow => ({ ...blankRow(`r${n}`, n, `Name ${n}`), importKeys: [`k${n}#1`], ...o });
  it('lines left out, lines taken in and names put right are made again, and what the import leaves out itself is no choice', () => {
    const c = lineChoices([row(2, { drop: true }), row(3, { drop: true, already: true }), row(4, { already: true }), row(5, { name: 'Put right' }), row(6)]);
    expect(c).toEqual({ left: ['k2#1'], kept: ['k4#1'], names: { 'k5#1': 'Put right' } });
    const back = chosenAgain([row(2), row(4, { drop: true }), row(5), row(6)], c);
    expect(back.map((r) => [r.line, r.drop, r.name])).toEqual([[2, true, 'Name 2'], [4, false, 'Name 4'], [5, false, 'Put right'], [6, false, 'Name 6']]);
  });
  it('the sheet is known by its cells, and a corrected one by its lines', () => {
    expect(sheetCode([['A1', 'Aloe vera ', ''], ['A2', 'x']])).toBe(sheetCode([['A1', 'Aloe vera'], ['A2', 'x', '']]));
    expect(sheetCode([['A1', 'Aloe vera']])).not.toBe(sheetCode([['A1', 'Aloe'], ['vera']]));
    expect(sameLines([row(2), row(3)], ['k2#1', 'k3#1', 'k9#1'])).toBe(true);
    expect(sameLines([row(2)], ['k2#1', 'k3#1', 'k9#1'])).toBe(false);
    expect(sameLines([row(2)], undefined)).toBe(false);
  });
  it('they are kept for their import alone, sealed with the collection, and go with it', async () => {
    const { vault, choices, seal } = await boot();
    expect(seal.SEALED_META.has(seal.IMPORT_CHOICES_META)).toBe(true);
    const c = { at: 'one', sheet: 's', left: ['k'], kept: [], names: {}, lastWatered: '', makePlaces: true, skipPlaces: ['Bench 1'], paths: null, read: null, common: null };
    await choices.keepChoices(c);
    expect(await choices.readChoices('one')).toEqual(c);
    expect(await choices.readChoices('two')).toBeNull();
    await vault.wipeVault();
    expect(await choices.readChoices('one')).toBeNull();
    await choices.keepChoices(c);
    await choices.forgetChoices();
    expect(await choices.readChoices('one')).toBeNull();
  });
});

describe('r423a 3: the spaces', () => {
  it('Undo removes a space the import made, and leaves one renamed since, saying which', async () => {
    const b = await boot();
    const r = await add(b, read(b, 'species,location\nAloe vera,Bench 1\nAloe vera,Bench 2\n'));
    const two = b.c.locations.find((l) => l.name === 'Bench 2')!;
    await new Promise((ok) => setTimeout(ok, 150)); // no grower renames a space within a tenth of a second of its making
    await b.c.put('location', two.id, { name: 'Cold frame' });
    expect(await b.c.undoImport(r.added.map((a) => a.id), r.placeIds)).toEqual({ plants: 2, places: 1, kept: [], changed: ['Cold frame'] });
    expect(b.c.locations.map((l) => l.name)).toEqual(['Cold frame']);
    expect(keptWords(['Shed'], ['Cold frame'])).toBe(' Shed stays: something else is in it. Cold frame stays: you have changed it since.');
    expect(keptWords([], ['A', 'B'])).toBe(' A, B stay: you have changed them since.');
  });
  it('the rest of a sheet stopped at zero covers the spaces made then, and never another import\'s plants', () => {
    const open = { at: 'then', name: 'plants.csv', done: 0, total: 3, keys: ['k'], places: ['s1', 's2'] }, other = { at: 'before', plants: ['old'], places: ['s0'] };
    expect(stoppedMark(open, [], other)).toEqual({ at: 'then', plants: [], places: ['s1', 's2'] });
    expect(stoppedMark(open, ['new'], { at: 'then', plants: ['new'], places: ['s1'] })).toEqual({ at: 'then', plants: ['new'], places: ['s1', 's2'] });
  });
});

describe('r423a 4: the note', () => {
  let kept: Map<string, string>;
  beforeEach(() => {
    kept = new Map();
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v), removeItem: (k: string) => kept.delete(k) });
    vi.stubGlobal('navigator', { locks: { query: async () => ({ held: [] }) } });
  });
  afterEach(() => vi.unstubAllGlobals());
  const all = () => ({ all: 2, plants: ['a', 'b'], at: Date.now() - 30_000 });
  const holds = (watered: boolean) => (k: string) => ({ no: k.toUpperCase(), watered, repotted: true, mother: true });
  const mark = (at: number) => markOpen({ at: new Date(at).toISOString(), name: 'plants.csv', done: 0, total: 2, keys: ['a1', 'a2'], after: { watered: [0, 1], repotted: [], mothers: [] } });

  it('stands on every page, and past the day, while a watering is owed; once it is written it is said once', async () => {
    mark(Date.now() - 60_000);
    for (let i = 0; i < 3; i++) {
      const m = (await readOpen(all, holds(false)))!;
      expect(openDone(m)).toBe(true);
      expect(openWords(m, missingAfter(m, holds(false)))).toContain('Not written, though the sheet gives it: the last watering of 2 plants (A1, A2).');
    }
    expect(readImport(Date.now(), () => true)!.plants).toEqual(['a', 'b']);
    mark(Date.now() - 2 * 86_400_000);
    expect(await readOpen(all, holds(false))).not.toBeNull();
    expect(await readOpen(all, holds(true))).toBeNull();
    expect(kept.has(OPEN_IMPORT)).toBe(false);
  });
  it('the plants of the press before keep their own moment, so work done on them since is still seen', async () => {
    keepImport({ at: new Date(1).toISOString(), plants: ['x'], places: [] });
    const before = { at: new Date(Date.now() - 3600_000).toISOString(), plants: ['a'], places: ['s'] };
    markOpen({ at: new Date(Date.now() - 60_000).toISOString(), name: 'plants.csv', done: 1, total: 3, keys: ['a1', 'a2', 'a3'], before });
    await readOpen(all);
    const m = readImport(Date.now(), () => true)!;
    expect(m.plants).toEqual(['a', 'b']);
    expect(m.parts!.map((p) => p.plants)).toEqual([['a'], ['b']]);
  });
});
