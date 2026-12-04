/**
 * Round 181 (the review hand-off's 75.1, 75.5, 75.6 and 75.9): an import puts plants in the spaces its sheet names, a
 * second run of the same sheet fills what the first left empty and adds nothing twice, an import is undone exactly, a
 * sheet's Last watered, Last repotted and Pot give each plant its own dated lines, and a plant's rest months are set
 * beside its space's dry months.
 *
 * On ac7a199: 1 and 2 FAILED (`fill` did not exist, so the second run filled nothing: the plants stayed in no space);
 * 3 and 4 FAILED (`collection.undoImport` did not exist); 5 FAILED (the sheet's Last watered and Pot went to the notes,
 * no line was written); 6 FAILED ($lib/import/fill did not exist); 7 FAILED (`restAndDry` and `growsWhenDry` did not
 * exist); 8 FAILED ($lib/import/undo did not exist).
 */
import 'fake-indexeddb/auto';
import { wipeMeta } from './helpers/isolate';
import { describe, it, expect, beforeEach, vi } from 'vitest';
vi.setConfig({ testTimeout: 120_000, hookTimeout: 60_000 });

async function boot() {
  vi.resetModules();
  const vault = await import('$lib/db/vault');
  const store = await import('$lib/db/collection.svelte');
  const plan = await import('$lib/import/plan');
  const commit = await import('$lib/import/commit');
  const csv = await import('$lib/import/csv');
  const rows = await import('$lib/import/rows');
  const fill = await import('$lib/import/fill');
  return { vault, collection: store.collection, plan, commit, csv, rows, fill };
}
beforeEach(async () => {
  const { vault } = await boot();
  await vault.wipeVault();
  await wipeMeta(vault);
  await vault.setMeta('device', 'aaaaaaaaaaaa');
});
const TODAY = '2026-10-05';
const SHEET = 'species,location\nAloe vera,Greenhouse › Bench 1\nCopiapoa cinerea,Greenhouse › Bench 1\n';

type B = Awaited<ReturnType<typeof boot>>;
const read = (b: B, text: string) => { const s = b.csv.parseCsv(text); const h = b.csv.detectHeader(s); return b.rows.rowsFromSheet(s, b.csv.guessMapping(s, h), h, TODAY, { dateOrder: null }).rows; };
async function importOnce(b: B, text: string, makePlaces: boolean) {
  const c = b.collection;
  const first = read(b, text);
  const plan = b.plan.planNumbers(first, [], c.scheme, 2026, (no) => c.isNumberTaken(no));
  return b.commit.commitImport(first, new Map(), plan, { makePlaces });
}
/** The second run as the import page makes it: the lines marked done, their plants found, what they hold empty filled. */
async function runAgain(b: B, text: string) {
  const c = b.collection;
  const all = c.allAccessions();
  const here = new Map(all.filter((a) => a.importKey).map((a) => [a.importKey!, a]));
  const marked = b.plan.markSheet(read(b, text), { has: (k) => here.get(k), dropped: new Set(), held: () => [], plants: all });
  const live = marked.filter((r) => !r.done);
  const fill = marked.filter((r) => r.done).map((r) => ({ r, plants: b.fill.plantsOfDone(r, (k) => here.get(k), (id) => (c.exists('accession', id) ? c.accession(id) : undefined)) }));
  const plan = b.plan.planNumbers(live, [], c.scheme, 2026, (no) => c.isNumberTaken(no));
  return { live, res: await b.commit.commitImport(live, new Map(), plan, { makePlaces: true, fill }) };
}

describe('r181a: spaces, a second run, undo', () => {
  it('1: a location column puts each plant in its space, made by the import', async () => {
    const b = await boot();
    await b.collection.load();
    const r = await importOnce(b, SHEET, true);
    expect(r.failed).toBeNull();
    expect(r.placesMade).toBe(2);
    expect(r.placeIds).toHaveLength(2);
    const plants = b.collection.allAccessions();
    expect(plants).toHaveLength(2);
    for (const a of plants) expect(b.collection.locationName(a.locationId!)).toBe('Greenhouse › Bench 1');
  });

  it('2: spaces not made keep their name in the notes; the same sheet run again adds nothing and fills the space', async () => {
    const b = await boot();
    const c = b.collection;
    await c.load();
    await importOnce(b, SHEET, false);
    let plants = c.allAccessions();
    expect(plants.every((a) => !a.locationId)).toBe(true);
    expect(plants.every((a) => (a.notes ?? '').includes('Space in the sheet: Greenhouse › Bench 1'))).toBe(true);
    const { live, res } = await runAgain(b, SHEET);
    expect(live).toHaveLength(0);
    expect(res.added).toHaveLength(0);
    expect(res.filled?.plants).toBe(2);
    expect(res.filled?.words).toBe('the space on 2 plants');
    plants = c.allAccessions();
    expect(plants).toHaveLength(2);
    for (const a of plants) expect(c.locationName(a.locationId!)).toBe('Greenhouse › Bench 1');
  });

  it('3: undo removes exactly the plants and spaces the import made, and the sheet imports again', async () => {
    const b = await boot();
    const c = b.collection;
    await c.load();
    const r = await importOnce(b, SHEET, true);
    const u = await c.undoImport(r.added.map((a) => a.id), r.placeIds);
    expect(u).toEqual({ plants: 2, places: 2, kept: [] });
    expect(c.accessions).toHaveLength(0);
    expect(c.locations).toHaveLength(0);
    expect(c.noLongerHeld().removed).toHaveLength(2); // each one Restore away
    const again = await importOnce(b, SHEET, true);
    expect(again.added).toHaveLength(2); // the import keys were cleared, so nothing reads as imported before
  });

  it('4: undo keeps a space it made that holds a plant of yours since', async () => {
    const b = await boot();
    const c = b.collection;
    await c.load();
    const r = await importOnce(b, SHEET, true);
    const bench = c.allAccessions()[0].locationId!;
    const mine = await c.addAccession({ acc: '2026-0099', taxonName: 'Lithops lesliei', locationId: bench } as never);
    const u = await c.undoImport(r.added.map((a) => a.id), r.placeIds);
    expect(u.plants).toBe(2);
    expect(u.kept).toEqual(['Bench 1', 'Greenhouse']);
    expect(c.exists('accession', (mine as { id: string }).id)).toBe(true);
    expect(c.location(bench)).toBeTruthy();
  });

  it("5: a line's Last watered and Last repotted are its plant's own dated lines, with its pot", async () => {
    const b = await boot();
    const c = b.collection;
    await c.load();
    const r = await importOnce(b, 'species,last watered,last repotted,pot\nAloe vera,2026-09-30,2025-04-02,10 cm square\n', false);
    expect(r.dated).toEqual({ lines: 2, failed: null });
    const a = c.allAccessions()[0];
    expect(a.medPot).toBe('10 cm square');
    const ev = c.events(a.id).map((e) => [e.t, e.d, e.note]);
    expect(ev).toContainEqual(['water', '2026-09-30', 'as given in the imported sheet']);
    expect(ev).toContainEqual(['repot', '2025-04-02', 'into 10 cm square, as given in the imported sheet']);
  });
});

describe('r181a: what a run fills', () => {
  it('6: never overwrites; the price only on the first plant; provenance "unknown" is empty', async () => {
    const { fillsOf, fillWords } = await import('$lib/import/fill');
    const plant = { id: 'p', cultivar: 'Gollum', sourceFrom: null, provenance: 'unknown', price: null } as never;
    expect(fillsOf(plant, { cultivar: 'Hobbit', sourceFrom: 'Club sale', provenance: 'wild', price: '5' }, true)).toEqual({ sourceFrom: 'Club sale', provenance: 'wild', price: '5' });
    expect(fillsOf(plant, { price: '5' }, false)).toEqual({});
    expect(fillWords([{ locationId: 'x' }, { locationId: 'y', cultivar: 'z' }])).toBe('the space on 2 plants and the cultivar on 1 plant');
  });
});

describe('r181a: rest months beside dry months (75.5)', () => {
  it('7: the two sets and the months left are stated, nothing advised', async () => {
    const { restAndDry, growsWhenDry } = await import('$core/season');
    const w = restAndDry([5, 6, 7, 8, 9, 10], [12, 1, 2])!;
    expect(w.due).toBe('in Mar, Apr and Nov');
    expect(w.dueN).toBe(3);
    expect(restAndDry([5], null)).toBeNull();
    expect(restAndDry([1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12])!.due).toBe('in no month');
    expect(growsWhenDry({ season: 'summer', rest: [12, 1], from: 'grower' }, [12, 1, 2])).toEqual([2]);
    expect(growsWhenDry(null, [12])).toEqual([]);
  });
});

describe('r181a: the undo mark (75.6)', () => {
  it('8: kept a day, said as today or yesterday, gone once nothing it made is here', async () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
    const u = await import('$lib/import/undo');
    const at = new Date(2026, 9, 5, 10, 0).toISOString();
    u.keepImport({ at, plants: ['a', 'b'], places: ['g'] });
    const now = Date.parse(at);
    expect(u.readImport(now + 3_600_000, () => true)).not.toBeNull();
    expect(u.readImport(now + u.UNDO_MS + 1, () => true)).toBeNull();
    expect(u.readImport(now, () => false)).toBeNull();
    expect(u.importedWords(u.readImport(now, () => true)!, (id) => id === 'a', '2026-10-05')).toBe('Imported 1 plant and 1 space today.');
    u.forgetImport();
    expect(store.has(u.LAST_IMPORT)).toBe(false);
    vi.unstubAllGlobals();
  });
});
