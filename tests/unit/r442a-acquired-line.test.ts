/**
 * Round 442, part A, 4 (the outside reviews of 29 December 2026): the log's "Acquired" line says the plant's own date and
 * source. Proves, on the real collection over an in-memory store:
 *
 * 1. A source set on many plants at once is in each plant's line, and Undo puts the line back with the source.
 * 2. A corrected sheet's update and its Undo do the same, for the date too.
 * 3. An import's fill of a day writes the line the plant had none of, and Undo takes it off.
 * 4. A line that says something else ("potted up from S-0004") keeps its words; a line the caller writes is not written
 *    twice; a write of anything else, or of a source with no date, touches no line.
 *
 * On 5c912c67: all four FAILED (the line kept "from Club" under a source of Mesa; a filled day had no line; in 4 the
 * date changed by a write from outside the form was not the line's).
 */
import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';
import { wipeMeta } from './helpers/isolate';
import type { ImportRow } from '../../src/lib/import/plan';

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });
const pause = () => new Promise((ok) => setTimeout(ok, 160));
async function boot() {
  vi.resetModules();
  const vault = await import('$lib/db/vault');
  const { collection: c } = await import('$lib/db/collection.svelte');
  const m = { c, plan: await import('$lib/import/plan'), commit: await import('$lib/import/commit'), csv: await import('$lib/import/csv'), rows: await import('$lib/import/rows'), fill: await import('$lib/import/fill'), update: await import('$lib/import/update'), set: await import('$lib/import/sheet-set'), bulk: await import('$lib/ui/grow/select-actions') };
  await vault.wipeVault();
  await wipeMeta(vault);
  await vault.setMeta('device', 'aaaaaaaaaaaa');
  await c.load();
  return m;
}
type B = Awaited<ReturnType<typeof boot>>;
const acquired = (b: B, id: string) => b.c.events(id).filter((e) => e.t === 'acquire').map((e) => [e.d, e.note ?? null]);
const read = (b: B, text: string) => { const s = b.csv.parseCsv(text); return b.rows.rowsFromSheet(s, b.csv.guessMapping(s, true), true, '2026-12-29', { dateOrder: null }).rows; };
const add = (b: B, rows: ImportRow[], opts = {}) => b.commit.commitImport(rows, new Map(), b.plan.planNumbers(rows, [], b.c.scheme, 2026, (no) => b.c.isNumberTaken(no)), { makePlaces: true, ...opts });

describe('r442a 4: the Acquired line', () => {
  it('1: a source set on many, and its Undo', async () => {
    const b = await boot();
    await add(b, read(b, 'Name,Acquired,Source\nAloe vera,2024-05-01,Club\nLithops lesliei,2024-05-02,\nHaworthia truncata,,\n'));
    const ids = ['Aloe vera', 'Lithops lesliei', 'Haworthia truncata'].map((n) => b.c.accessions.find((a) => a.taxonName === n)!.id);
    const store = b.c as unknown as Parameters<B['bulk']['setOnPlants']>[0];
    const done = await b.bulk.setOnPlants(store, ids, 'sourceFrom', 'Mesa');
    expect(ids.map((id) => acquired(b, id))).toEqual([[['2024-05-01', 'from Mesa']], [['2024-05-02', 'from Mesa']], []]);
    expect(await b.bulk.undoSet(store, done)).toBe(3);
    expect(ids.map((id) => acquired(b, id))).toEqual([[['2024-05-01', 'from Club']], [['2024-05-02', null]], []]);
  });
  it('2: a corrected sheet, and its Undo', async () => {
    const b = await boot();
    const S = (d: string, from: string) => `Number,Name,Acquired,Source\nC-1,Aloe vera,${d},${from}\n`;
    await add(b, read(b, S('2024-05-01', 'Club')));
    await pause();
    const id = b.c.accessions[0].id, rows = read(b, S('2024-06-01', 'Mesa'));
    const plan = b.update.planUpdate(rows, { plants: b.c.accessions, checks: new Map(), places: [], makes: () => true, placeName: String, own: [], today: '2026-12-29', changedHere: b.set.changedHere, byKey: () => undefined } as unknown as Parameters<B['update']['planUpdate']>[1]);
    const done = await b.update.commitUpdate(plan);
    expect([done.plants.length, acquired(b, id)]).toEqual([1, [['2024-06-01', 'from Mesa']]]);
    expect((await b.update.undoUpdate(done)).back).toBe(1);
    expect(acquired(b, id)).toEqual([['2024-05-01', 'from Club']]);
  });
  it('3: a day filled by a second run, and its Undo', async () => {
    const b = await boot();
    const old = await b.c.addAccession({ taxonName: 'Aloe vera' } as Parameters<B['c']['addAccession']>[0]);
    await pause();
    const [r] = read(b, 'Name,Acquired,Source\nAloe vera,2024-05-01,Club\n');
    const got = await add(b, [], { fill: [{ r, plants: [b.c.accession(old.id)!] }] });
    expect(got.filled!.plants).toBe(1);
    expect(acquired(b, old.id)).toEqual([['2024-05-01', 'from Club']]);
    await b.update.undoImported({ at: new Date().toISOString(), plants: [], places: [], ...got.wrote });
    expect([b.c.accession(old.id)!.acquired ?? null, acquired(b, old.id)]).toEqual([null, []]);
  });
  it('4: other words stay, a line is written once, and nothing else touches it', async () => {
    const b = await boot();
    const a = await b.c.addAccession({ taxonName: 'Aloe vera', acquired: '2024-05-01', sourceFrom: 'Club' } as Parameters<B['c']['addAccession']>[0]);
    const line = b.c.events(a.id).find((e) => e.t === 'acquire')!.id;
    await b.c.putWith('accession', a.id, { notes: 'two heads' });
    await b.c.putWith('accession', a.id, { sourceFrom: 'Mesa' }, [], [{ kind: 'event', id: line, fields: { d: '2024-05-01', note: 'from Mesa' } }]);
    expect(acquired(b, a.id)).toEqual([['2024-05-01', 'from Mesa']]);
    await b.c.put('event', line, { note: 'potted up from S-0004' });
    await b.c.putWith('accession', a.id, { sourceFrom: 'Uhlig', acquired: '2024-05-03' });
    expect(acquired(b, a.id)).toEqual([['2024-05-03', 'potted up from S-0004']]);
    const x = await b.c.addAccession({ taxonName: 'Lithops lesliei' } as Parameters<B['c']['addAccession']>[0]);
    await b.c.putWith('accession', x.id, { sourceFrom: 'Mesa' });
    expect(acquired(b, x.id)).toEqual([]);
    await b.c.putWith('accession', x.id, { acquired: '2024-07-01' }, [{ acc: x.id, d: '2024-07-01', t: 'acquire', note: 'from Mesa' }]);
    expect(acquired(b, x.id)).toEqual([['2024-07-01', 'from Mesa']]);
  });
});
