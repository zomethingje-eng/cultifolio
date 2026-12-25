/**
 * Round 399: a corrected sheet updates the plants the grower has. What each test holds:
 * 1 to 5   a line is a plant's by its collection number alone, one line and one held plant a number, and only under the
 *          same accepted name; each refusal says which line and why;
 * 6 to 9   only the fields that differ are written; a blank cell, "unknown" and a cell not read clear nothing; the
 *          status, the log and the import key stay; the notes keep the lines the import wrote;
 * 10       the plants.csv this app writes, read back unchanged, changes nothing;
 * 11       the plants of one accession are written together, and lines that disagree on what they share write nothing;
 * 12 to 16 one commit, and an Undo that puts every value back, leaves a plant edited since, and covers two updates of one
 *          sheet; a write refused leaves every plant and space as it was.
 *
 * On b89f44a2, read from its code and not run there: fails ($lib/import/update did not exist: a line whose number a plant here holds was left out, or added
 * again under a new number).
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
/** A plant's record without the stamp kept beside its notes, and with no field told from an empty one. */
/** A plant as a grower sees it: without the note of what a sheet wrote (`sheetSet`, round 403). */
const whole = (id: string) => Object.fromEntries(Object.entries(JSON.parse(JSON.stringify(b.c.accession(id)))).filter(([k, v]) => k !== 'notesBase' && k !== '_t' && v !== null));
const held = (id: string) => { const { sheetSet: _, ...a } = whole(id) as Record<string, unknown>; return a; };
const words = (p: ReturnType<typeof plan>) => p.changed.map((u) => [u.no, ...u.changes.map((x) => `${x.label}: ${x.from} → ${x.to}`)]);

const SHEET = 'number,species,location,acquired,from,pot,notes\nA1,Copiapoa cinerea,Bench 1,2024-05-01,Mesa,9 cm,two heads\nA2,Lithops lesliei,Bench 1,,Uhlig,,\nA3,Aloe vera,,,,,\n';

describe('which plant a line is', () => {
  it('1. its number, leading zeros and case aside, and never its name', async () => {
    await bring('number,species,from\n0012,Aloe vera,Mesa\nB-7,Lithops lesliei,Mesa\n');
    const p = plan('number,species,from\n12,Aloe vera,Uhlig\nb-7,Lithops lesliei,Uhlig\n,Aloe vera,Elsewhere\n99,Aloe vera,Elsewhere\n');
    expect(p.changed.map((u) => [u.no, u.line, u.fields])).toEqual([['0012', 2, { sourceFrom: 'Uhlig' }], ['B-7', 3, { sourceFrom: 'Uhlig' }]]);
    expect(p.left).toEqual([]);
  });
  it('2. a number twice in the sheet, or on two plants here, updates nothing and is said', async () => {
    await bring('number,species\nA1,Aloe vera\n7,Lithops lesliei\n007,Lithops lesliei\n');
    const p = plan('number,species,from\nA1,Aloe vera,Mesa\nA1,Aloe vera,Uhlig\n7,Lithops lesliei,Mesa\n');
    expect(p.changed).toEqual([]);
    expect(p.left.map((x) => [x.lines, x.no, x.why])).toEqual([
      [[2, 3], 'A1', 'the sheet gives that number more than once, so it does not say which line is right'],
      [[4], '7', '2 plants here have that number, so it does not say which']
    ]);
  });
  it('3. another species, cultivar or cross is another plant; the reference\'s name for an older one is the same', async () => {
    await bring("number,species,parentage,kind\nA1,Aloe vera,,\nA2,Haworthia truncata 'Lime Green',,\nA3,Echeveria 'Lola',,\nA4,Echeveria,elegans × setosa,hybrid\nA5,Kumara haemanthifolia,,\nA6,Copiapoa cinerea,,\n");
    const sheet = "number,species,parentage,kind,from\nA1,Aloe arborescens,,,Mesa\nA2,Haworthia truncata 'Grey Ghost',,,Mesa\nA3,Echeveria 'Perle',,,Mesa\nA4,Echeveria,agavoides × setosa,hybrid,Mesa\nA5,Aloe haemanthifolia,,,Mesa\nA6,Copiapoa cf. cinerea,,,Mesa\n";
    const older: NameCheck = { s: 'near', why: 'older name', suggestion: 'Kumara haemanthifolia', key: 7 };
    const p = plan(sheet, { checks: new Map([['Aloe haemanthifolia', older]]) });
    expect(p.changed.map((u) => u.no)).toEqual(['A5']);
    expect(p.changed[0].fields).toEqual({ sourceFrom: 'Mesa' }); // its name is not changed
    expect(p.left.map((x) => x.no)).toEqual(['A1', 'A2', 'A3', 'A4', 'A6']);
    expect(p.left[0].why).toBe('names another plant: the sheet says Aloe arborescens, your plant is Aloe vera');
    expect(p.left[2].why).toBe("names another plant: the sheet says Echeveria 'Perle', your plant is Echeveria 'Lola'");
    for (const x of p.left) expect(x.why).toMatch(/^names another plant/);
    // Not asked, or not answered, is never taken for the same; a near spelling is not either.
    expect(plan(sheet).left.map((x) => x.no)).toContain('A5');
    expect(plan(sheet, { checks: new Map([['Aloe haemanthifolia', { s: 'unchecked' } as NameCheck]]) }).left.find((x) => x.no === 'A5')!.why).toContain('the reference did not answer');
    expect(plan(sheet, { checks: new Map([['Aloe haemanthifolia', { ...older, why: 'spelling' } as NameCheck]]) }).changed).toEqual([]);
    expect(b.update.namesToAsk(read(sheet), b.c.accessions)).toEqual(['Aloe arborescens', 'Aloe haemanthifolia', 'Copiapoa cf. cinerea']);
  });
  it('4. an id column that names another plant is another plant, whatever its number', async () => {
    await bring('number,species\nA1,Aloe vera\nA2,Aloe vera\n');
    const p = plan(`number,species,from,id\nA1,Aloe vera,Mesa,${plant('A2').id}\nA2,Aloe vera,Mesa,${plant('A2').id}\n`);
    expect(p.changed.map((u) => u.no)).toEqual(['A2']);
    expect(p.left[0].why).toBe('names another plant: its id column is that of A2');
  });
  it('5. a plant removed here, and a line being added as a new plant, are left', async () => {
    await bring('number,species\nA1,Aloe vera\nA2,Lithops lesliei\n');
    await b.c.remove('accession', plant('A1').id);
    const p = plan('number,species,from\nA1,Aloe vera,Mesa\nA2,Lithops lesliei,Mesa\n', { adding: new Set(['s3']) });
    expect(p.changed).toEqual([]);
    expect(p.left.map((x) => [x.no, x.why, x.adding ?? false])).toEqual([['A1', 'that plant was removed here', false], ['A2', 'you are adding it as a new plant', true]]);
  });
});

describe('what is written', () => {
  it('6. the fields that differ and no others; blank cells clear nothing; the log and the import key stay', async () => {
    await bring(SHEET);
    const was = held(plant('A1').id), two = held(plant('A2').id), log = b.c.events(plant('A1').id).map((e) => e.id);
    const text = SHEET.replace('Bench 1,2024-05-01,Mesa,9 cm,two heads', 'House › Bench 2,2024-05-03,Mesa,11 cm,three heads').replace('A2,Lithops lesliei,Bench 1,,Uhlig', 'A2,Lithops lesliei,,,');
    const p = plan(text);
    expect(words(p)).toEqual([['A1', 'Acquired: 2024-05-01 → 2024-05-03', 'Pot: 9 cm → 11 cm', 'Notes: two heads → three heads', 'Space: Bench 1 → House › Bench 2 (new)']]);
    expect(p.same).toBe(2);
    expect(p.makes).toEqual([['House'], ['House', 'Bench 2']]);
    const done = await b.update.commitUpdate(p);
    expect([done.failed, done.left, done.plants.length, done.placeIds.length]).toEqual([null, [], 1, 2]);
    b = await boot(); // as the next visit reads it
    const now = held(plant('A1').id);
    expect(Object.keys((b.c.accession(plant('A1').id) as unknown as { sheetSet: object }).sheetSet).sort()).toEqual(['acquired', 'locationId', 'medPot', 'notes']); // round 403: what the sheet wrote, told from what is typed later
    expect(b.c.locationName(now.locationId as string)).toBe('House › Bench 2');
    expect(now).toEqual({ ...was, acquired: '2024-05-03', medPot: '11 cm', notes: 'three heads', locationId: now.locationId });
    expect(held(plant('A2').id)).toEqual(two);
    expect(b.c.events(plant('A1').id).map((e) => e.id)).toEqual(log);
    expect(plan(text)).toMatchObject({ changed: [], same: 3, left: [] });
  });
  it('7. a date not read, an "unknown" provenance, a status and a code that does not fit change nothing, and are said', async () => {
    await bring('number,species,acquired,provenance,prot,status\nA1,Aloe vera,2024-05-01,wild,W,growing\nA2,Lithops lesliei,2020,fn,,growing\n');
    const p = plan('number,species,acquired,provenance,prot,status\nA1,Aloe vera,09/03/2024,unknown,,dead\nA2,Lithops lesliei,,,W,growing\n');
    expect(p.changed).toEqual([]);
    expect(p.same).toBe(0);
    expect(p.left[0].why).toBe("not read, so not changed: Acquired (as written): 09/03/2024; the sheet says dead: record that on the plant's page");
    expect(p.left[1].why).toContain('does not go with the provenance');
  });
  it('8. a dead plant takes the correction and stays dead', async () => {
    await bring('number,species,from\nA1,Aloe vera,Mesa\n');
    await b.c.deaccession(plant('A1').id, { reason: 'died', on: '2026-01-02' });
    await b.update.commitUpdate(plan('number,species,from,status\nA1,Aloe vera,Uhlig,growing\n'));
    expect(plant('A1')).toMatchObject({ sourceFrom: 'Uhlig', status: 'dead', deacc: 'died', deaccOn: '2026-01-02' });
  });
  it('9. the notes: the sheet\'s text in place of the text, a labelled line kept unless the sheet gives another', () => {
    const m = b.update.mergeNotes;
    const old = 'two heads\nShelf: A\nTaken from: 0012';
    expect(m(old, null, [])).toBe(old);
    expect(m(old, 'two heads', ['Shelf: A'])).toBe(old);
    expect(m(old, '', ['Shelf: B'])).toBe('two heads\nShelf: B\nTaken from: 0012');
    expect(m(old, 'three heads', [])).toBe('three heads\nShelf: A\nTaken from: 0012');
    expect(m('two heads', 'two  heads ', ['Shelf: A'])).toBe('two heads\nShelf: A');
    expect(m(null, null, [])).toBeNull();
    expect(m(null, null, ['Shelf: A'])).toBe('Shelf: A');
    expect(m(null, 'one', [])).toBe('one');
  });
  it('10. the sheet this app writes, read back unchanged, changes nothing', async () => {
    await b.c.nameOwnField(1, 'Tray');
    await bring("number,species,cultivar,parentage,kind,location,acquired,from,price,pot,notes,provenance,prot,prohis,cnam,cdat,locality,latitude,longitude,altitude,vlev,vnam,vdat,ex,clone,taken from,taken as,Shelf,Tray\n0001,Copiapoa cinerea,,,,House › Bench 1,2024-05-01,Mesa,£12.50,9 cm,\"two heads\nsecond line\",wild,W,I,\"Example, J.\",2001-03,Totoral,-27.9,-70.95,40,2,A. Example,2020,\"ex Devon, ex Mesa Garden\",Clone A,,,B,T1\n0002,Echeveria,Lola,,cultivar,,2020,,,,,veg,,,,,,,,,,,,,,1,offset,,\n0003,Echeveria,,elegans × setosa,hybrid,,,,12.5,,'-5 °C once,,,,,,,,,,,,,,,,,,\n");
    const { plantsSheet } = await import('$lib/export/sheet');
    const sheet = await plantsSheet();
    expect(plan(sheet)).toMatchObject({ changed: [], same: 3, left: [] });
    // And a sheet a spreadsheet saved again: 12.50 as 12.5, its currency gone.
    expect(plan(sheet.replace('£12.50', '12.5'))).toMatchObject({ changed: [], same: 3 });
  });
  it('11. the plants of an accession are written together; lines that disagree write nothing', async () => {
    await bring('number,species,from,pot\nA1,Aloe vera,Mesa,9 cm\n');
    const item = await b.c.splitItem(plant('A1').id, { how: 'offset', d: '2025-01-01' });
    const p = plan('number,species,from,pot\nA1,Aloe vera,Uhlig,11 cm\n');
    expect(p.changed.map((u) => [u.no, u.via ?? null, u.fields])).toEqual([['A1', null, { sourceFrom: 'Uhlig', medPot: '11 cm' }], ['A1/A', 'A1', { sourceFrom: 'Uhlig' }]]);
    const clash = plan('number,species,from,pot\nA1,Aloe vera,Uhlig,11 cm\nA1/A,Aloe vera,Mesa,\n');
    expect(clash.changed).toEqual([]);
    expect(clash.left[0]).toMatchObject({ lines: [2, 3], no: 'A1, A1/A' });
    expect(clash.left[0].why).toContain('share their source');
    const done = await b.update.commitUpdate(p);
    expect(b.c.accession(item.id)).toMatchObject({ sourceFrom: 'Uhlig' });
    // An edit of one since leaves both: they would differ in what they share.
    await b.c.put('accession', item.id, { notes: 'moved on' });
    expect(await b.update.undoUpdate(done)).toMatchObject({ back: 0, left: ['A1', 'A1/A'] });
  });
});

const FIXED = SHEET.replace('Bench 1,2024-05-01,Mesa,9 cm,two heads', 'Bench 2,2024-05-03,Uhlig,11 cm,three heads').replace('A3,Aloe vera,,,,,', 'A3,Aloe vera,Bench 2,2023,Mesa,8 cm,new');
describe('the update\'s Undo', () => {
  it('12. puts every value back exactly, and takes away the space it made', async () => {
    await bring(SHEET);
    const ids = ['A1', 'A2', 'A3'].map((n) => plant(n).id), was = ids.map(held);
    const done = await b.update.commitUpdate(plan(FIXED));
    expect(ids.map(held)).not.toEqual(was);
    await b.c.addEvent({ acc: ids[0], d: '2026-12-25', t: 'water' }); // a line since is no edit of the record
    expect(await b.update.undoUpdate(done)).toEqual({ back: 2, left: [], places: 1, kept: [] });
    b = await boot();
    expect(ids.map(held)).toEqual(was);
    expect(b.c.locations.map((l) => l.name)).toEqual(['Bench 1']);
    expect(b.c.events(ids[0]).some((e) => e.t === 'water')).toBe(true);
  });
  it('13. leaves a plant edited or removed since, and names it', async () => {
    await bring(SHEET);
    const [a1, , a3] = ['A1', 'A2', 'A3'].map((n) => plant(n).id);
    const done = await b.update.commitUpdate(plan(FIXED));
    await b.c.put('accession', a1, { price: '£5' }); // a field the update did not write
    const was = held(a1);
    const r = await b.update.undoUpdate(done);
    expect(r).toEqual({ back: 1, left: ['A1'], places: 0, kept: ['Bench 2'] });
    expect(held(a1)).toEqual(was);
    expect(b.c.accession(a3)).toMatchObject({ medPot: null, notes: null });
    const again = await b.update.commitUpdate(plan(FIXED));
    await b.c.remove('accession', a3);
    expect(await b.update.undoUpdate(again)).toMatchObject({ back: 0, left: ['A3'] });
    expect(b.c.isRemoved('accession', a3)).toBe(true);
  });
  it('14. a plant changed after the review was drawn is left as it is', async () => {
    await bring(SHEET);
    const p = plan(FIXED);
    await b.c.put('accession', plant('A1').id, { medPot: '15 cm' });
    const done = await b.update.commitUpdate(p);
    expect(done.left).toEqual([{ no: 'A1', why: 'changed since the review was drawn' }]);
    expect(done.plants.map((x) => x.no)).toEqual(['A3']);
    expect(plant('A1')).toMatchObject({ medPot: '15 cm', notes: 'two heads' });
  });
  it('15. two updates of one sheet are undone together, but never past an edit made between them', async () => {
    await bring(SHEET);
    const ids = ['A1', 'A2', 'A3'].map((n) => plant(n).id), was = ids.map(held);
    const first = await b.update.commitUpdate(plan(FIXED));
    await b.c.put('accession', ids[2], { notes: 'mine' });
    const mine = held(ids[2]);
    const next = await b.update.commitUpdate(plan(FIXED.replace('11 cm', '12 cm')));
    const both = b.update.joinUpdates(first, next);
    expect(both.plants).toHaveLength(2);
    expect(await b.update.undoUpdate(both)).toMatchObject({ back: 2, left: [] });
    expect(held(ids[0])).toEqual(was[0]);
    expect(held(ids[2])).toEqual(mine);
  });
  it('16. a write refused changes no plant and leaves no space behind', async () => {
    await bring(SHEET);
    const ids = ['A1', 'A2', 'A3'].map((n) => plant(n).id), was = ids.map(held);
    const p = plan(FIXED);
    p.changed[1].fields.notes = (() => 1) as unknown; // a value the database cannot copy, on the second plant of the commit
    const done = await b.update.commitUpdate(p);
    expect(done.failed).toBeTruthy();
    expect(done.plants).toEqual([]);
    b = await boot();
    expect(ids.map(held)).toEqual(was);
    expect(b.c.locations.map((l) => l.name)).toEqual(['Bench 1']);
  });
});
