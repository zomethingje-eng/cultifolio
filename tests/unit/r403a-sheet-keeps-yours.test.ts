/**
 * Round 403: what the second outside reviews of 25 December 2026 found in the import and beside it. What each holds:
 * 1 to 4   a corrected sheet leaves out, until it is ticked, a value the grower changed here since the import; what a
 *          sheet itself wrote later is not taken for the grower's; a plant no import made, and this app's own sheet, are
 *          offered as before;
 * 5 to 7   a value an import filled where the sheet's cell is blank is offered to be cleared, numbered line or not, and
 *          nothing is cleared unticked;
 * 8        a field the grower emptied is not filled again by the same sheet;
 * 9        an import whose page was closed is said, and one running or ended is not.
 *
 * On a0e3518d, read from its code and not run there: 1, 5 and 8 fail (the sheet's value was taken with the rest, a blank
 * cell said "already the same", and the field was filled again), and 9 (there was no such mark).
 */
import 'fake-indexeddb/auto';
import { wipeMeta } from './helpers/isolate';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Accession } from '$lib/db/types';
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
  const set = await import('$lib/import/sheet-set');
  await collection.load();
  return { vault, c: collection, plan, commit, csv, rows, update, set };
}
let b: Awaited<ReturnType<typeof boot>>;
beforeEach(async () => {
  b = await boot();
  await b.vault.wipeVault();
  await wipeMeta(b.vault);
  await b.vault.setMeta('device', 'aaaaaaaaaaaa');
  b = await boot();
});
/** No hand edits a plant within the moment its import writes it; a test does. */
const later = () => new Promise((r) => setTimeout(r, 160));

const read = (text: string) => {
  const s = b.csv.parseCsv(text), m = b.csv.guessMapping(s, true);
  return { s, m, rows: b.rows.rowsFromSheet(s, m, true, TODAY, { dateOrder: null, own: [], extra: [] }).rows };
};
async function bring(text: string) {
  const { rows } = read(text);
  const r = await b.commit.commitImport(rows, new Map(), b.plan.planNumbers(rows, [], b.c.scheme, 2026, (n) => b.c.isNumberTaken(n)), { makePlaces: true });
  expect(r.failed).toBeNull();
  await later();
}
const plan = (text: string, take: string[] = []) => {
  const { s, m, rows } = read(text);
  return b.update.planUpdate(rows, {
    plants: b.c.accessions, checks: new Map(), places: b.c.locations.map((l) => ({ id: l.id, name: l.name, parentId: null })), makes: () => true, placeName: (id) => b.c.locationName(id), own: [], today: TODAY,
    changedHere: b.set.changedHere, take: new Set(take),
    blankCell: (r, f) => { const i = m[(f === 'medPot' ? 'pot' : f) as keyof typeof m]; return i !== undefined && b.csv.cellText(s[r.line - 1]?.[i]) === ''; },
    byKey: (k) => b.c.accessions.find((a) => a.importKey === k)
  });
};
const plant = (no: string) => b.c.accessions.find((a) => a.acc === no) as Accession;
const HEAD = 'number,name,acquired,source,pot,location\n';

describe('what the grower changed here since the import', () => {
  it('1. stays, is listed, and gives way only to a tick', async () => {
    await bring(`${HEAD}A1,Copiapoa cinerea,2024-05-01,Mesa,8 cm,Bench\nA2,Lithops lesliei,2024-05-01,Mesa,6 cm,Bench\n`);
    await b.c.put('accession', plant('A1').id, { medPot: '11 cm' });
    const sheet = `${HEAD}A1,Copiapoa cinerea,2024-05-01,Kohres,9 cm,Bench\nA2,Lithops lesliei,2024-05-01,Mesa,7 cm,Bench\n`;
    const u = plan(sheet);
    expect(u.changed.map((x) => [x.no, x.changes.map((c) => c.field)])).toEqual([['A1', ['sourceFrom']], ['A2', ['medPot']]]);
    expect(u.kept.map((x) => [x.no, x.changes])).toEqual([['A1', [{ field: 'medPot', label: 'Pot', from: '11 cm', to: '9 cm' }]]]);
    await b.update.commitUpdate(u);
    expect([plant('A1').medPot, plant('A1').sourceFrom, plant('A2').medPot]).toEqual(['11 cm', 'Kohres', '7 cm']);
    // Ticked, the sheet's value is written with the rest.
    const again = plan(sheet, u.kept.map((x) => x.key));
    expect(again.changed.map((x) => x.changes.map((c) => c.to))).toEqual([['9 cm']]);
    await b.update.commitUpdate(again);
    expect(plant('A1').medPot).toBe('9 cm');
    expect(plan(sheet)).toMatchObject({ changed: [], kept: [], same: 2 });
  });
  it('1b. an update undone offers the sheet\'s changes again, and still keeps what was the grower\'s', async () => {
    await bring(`${HEAD}A1,Copiapoa cinerea,2024-05-01,Mesa,8 cm,Bench\n`);
    await b.c.put('accession', plant('A1').id, { medPot: '11 cm' });
    const sheet = `${HEAD}A1,Copiapoa cinerea,2024-05-01,Kohres,9 cm,Bench\n`;
    const first = plan(sheet);
    const done = await b.update.commitUpdate(plan(sheet, first.kept.map((x) => x.key)));
    expect([plant('A1').medPot, plant('A1').sourceFrom]).toEqual(['9 cm', 'Kohres']);
    await later();
    await b.update.undoUpdate(done);
    expect([plant('A1').medPot, plant('A1').sourceFrom]).toEqual(['11 cm', 'Mesa']);
    const again = plan(sheet);
    expect([again.changed.map((x) => x.changes.map((c) => c.field)), again.kept.map((x) => x.changes.map((c) => c.field))]).toEqual([[['sourceFrom']], [['medPot']]]);
  });
  it('2. a plant moved here stays where it was moved', async () => {
    await bring(`${HEAD}A1,Copiapoa cinerea,,,,Bench\n`);
    const sill = await b.c.addLocation({ name: 'Sill' });
    await b.c.put('accession', plant('A1').id, { locationId: sill.id });
    const u = plan(`${HEAD}A1,Copiapoa cinerea,,,,Bench\n`);
    expect(u.changed).toEqual([]);
    expect(u.same).toBe(0); // it differs, so it is not "already the same"
    expect(u.kept[0].changes[0]).toMatchObject({ field: 'locationId', from: 'Sill', to: 'Bench' });
    // And a space the sheet would make is not made for it.
    expect(plan(`${HEAD}A1,Copiapoa cinerea,,,,House\n`)).toMatchObject({ makes: [], kept: [{ changes: [{ to: 'House (new)' }] }] });
  });
  it('3. what an earlier corrected sheet wrote is the sheet\'s, so the next one corrects it', async () => {
    await bring(`${HEAD}A1,Copiapoa cinerea,,Mesa,8 cm,\n`);
    await b.update.commitUpdate(plan(`${HEAD}A1,Copiapoa cinerea,,Mesa,9 cm,\n`));
    await later();
    const u = plan(`${HEAD}A1,Copiapoa cinerea,,Mesa,10 cm,\n`);
    expect([u.kept.length, u.changed.map((x) => x.changes[0].to)]).toEqual([0, ['10 cm']]);
    await b.c.put('accession', plant('A1').id, { medPot: '12 cm' });
    expect(plan(`${HEAD}A1,Copiapoa cinerea,,Mesa,10 cm,\n`).kept).toHaveLength(1);
  });
  it('4. a plant no import made, and a line that names its record, are offered as before', async () => {
    const a = await b.c.addAccession({ taxonName: 'Copiapoa cinerea', acc: 'A1', medPot: '8 cm' } as never);
    await later();
    await b.c.put('accession', a.id, { medPot: '11 cm' });
    expect(plan(`${HEAD}A1,Copiapoa cinerea,,,9 cm,\n`)).toMatchObject({ kept: [], changed: [{ no: 'A1' }] });
  });
});

describe('filled at the import, blank in the sheet', () => {
  /** The plants as round 392's fault left them: the first line's pot and collector on the second. */
  const FAULT = 'number,name,pot,cnam\nA1,Copiapoa cinerea,8 cm,Ritter\nA2,Lithops lesliei,8 cm,Ritter\n';
  const TRUE_ = 'number,name,pot,cnam\nA1,Copiapoa cinerea,8 cm,Ritter\nA2,Lithops lesliei,,\n';
  it('5. is listed, and cleared only where ticked', async () => {
    await bring(FAULT);
    const u = plan(TRUE_);
    expect([u.changed.length, u.same]).toEqual([0, 1]);
    expect(u.blanks.map((x) => [x.no, x.changes[0].label, x.changes[0].from, x.changes[0].to])).toEqual([['A2', 'Pot', '8 cm', 'blank'], ['A2', 'Collector', 'Ritter', 'blank']]);
    const done = await b.update.commitUpdate(plan(TRUE_, [u.blanks[0].key]));
    expect([plant('A2').medPot ?? null, plant('A2').collector]).toEqual([null, 'Ritter']);
    await b.update.undoUpdate(done);
    expect(plant('A2').medPot).toBe('8 cm');
  });
  it('6. on a line with no number too, by the plant its import key made', async () => {
    const H = 'name,acquired,pot\n';
    await bring(`${H}Copiapoa cinerea,2024-05-01,8 cm\nLithops lesliei,2024-05-01,\n`);
    const id = b.c.accessions.find((a) => a.taxonName === 'Lithops lesliei')!;
    // As the fault wrote it, within the import's own commit: the note that a sheet wrote it stands for that here.
    await b.c.put('accession', id.id, b.set.fromSheet(id, { medPot: '8 cm' }) as never);
    const u = plan(`${H}Copiapoa cinerea,2024-05-01,8 cm\nLithops lesliei,2024-05-01,\n`);
    expect(u.blanks.map((x) => [x.name, x.changes[0].from])).toEqual([['Lithops lesliei', '8 cm']]);
  });
  it('7. a value typed here since is not listed: the grower gave it', async () => {
    await bring('number,name,pot,cnam\nA1,Copiapoa cinerea,,\n');
    await b.c.put('accession', plant('A1').id, { medPot: '9 cm' });
    expect(plan('number,name,pot,cnam\nA1,Copiapoa cinerea,,\n')).toMatchObject({ blanks: [], same: 1 });
  });
});

it('8. a field emptied here is not filled again by the same sheet', async () => {
  const text = `${HEAD}A1,Copiapoa cinerea,,Mesa,8 cm,\n`;
  await bring(text);
  await b.c.put('accession', plant('A1').id, { sourceFrom: null });
  const r = await b.commit.commitImport([], new Map(), b.plan.planNumbers([], [], b.c.scheme, 2026, () => false), { makePlaces: true, fill: [{ r: read(text).rows[0], plants: [plant('A1')] }] });
  expect([r.filled, plant('A1').sourceFrom ?? null]).toEqual([undefined, null]);
});

it('9. an import cut short is said; one running or whole is not', async () => {
  const { markOpen, readOpen, openWords } = await import('$lib/import/undo');
  const kept = new Map<string, string>(), held: Array<{ name: string }> = [];
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v), removeItem: (k: string) => kept.delete(k) });
  vi.stubGlobal('navigator', { locks: { query: async () => ({ held }) } });
  try {
    expect(await readOpen()).toBeNull();
    markOpen({ at: '2026-12-25T10:00:00Z', name: 'plants.csv', done: 50, total: 150 });
    expect(openWords((await readOpen())!)).toBe('The import of plants.csv stopped at 50 of 150 plants, when its page was closed.');
    held.push({ name: 'cultifolio-import' });
    expect(await readOpen()).toBeNull();
    held.length = 0;
    markOpen(null);
    expect(await readOpen()).toBeNull();
  } finally { vi.unstubAllGlobals(); }
});
