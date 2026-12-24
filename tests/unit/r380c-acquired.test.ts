/**
 * Round 380 (the reviewer's reply 91): a plant whose day acquired was not given is "not recorded" to everything that reads
 * it, never today. Proves, on the collection store over an in-memory vault and the functions that read the record:
 *
 * 1. Filed with no day, the plant holds none, its log has no acquired line, and its number takes the year it was added; a
 *    plant with a day takes that day's year.
 * 2. The spreadsheet's column, the table's column and its year filter are empty for it; a photograph falls due by the day it
 *    was added, and a grower's report from its record states no day it has been grown since.
 * 3. The front page's three rows put it by the day it was added, not under every plant with a day.
 *
 * On f5dfdb10: these passed for the store, which never filled a day in (the add form did: r380c in the browser); 3 is the
 * rule the front page hands `previewOf`, held here for the first time. They stand guard on every reader.
 */
import { describe, it, expect, vi } from 'vitest';
import type { Change } from '$core/log';
import { localDate } from '$core/dates';
import { colValue, filterValue, type TableCtx } from '$lib/ui/grow/plant-table';
import { PLANT_COLUMNS, plantCtx } from '$lib/backup/plant-columns';
import { photoDue, photoDueDays } from '$lib/ui/photo-due';
import { fromRecord } from '$lib/growers/from-record';
import { previewOf } from '$lib/ui/front-plants';

// The collection store against an in-memory vault: what a page sees, without IndexedDB.
const mem: { changes: Change[]; meta: Map<string, unknown> } = { changes: [], meta: new Map() };
vi.mock('$lib/db/vault', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const m: any = {
  allChanges: async () => [...mem.changes],
  appendChanges: async (c: Change[]) => { mem.changes.push(...c); return { kept: c, replaced: [] }; },
  getMeta: async (k: string) => mem.meta.get(k),
  setMeta: async (k: string, v: unknown) => void mem.meta.set(k, v),
  deviceId: async () => 'testdevice',
  requestPersistence: async () => true
};
  // The claiming write of the real vault, over the same in-memory log: `build` sees the numbers the caller knows.
  m.appendChangesClaiming = async (_k: string, known: Set<string>, build: (s: Set<string>) => { changes: Change[]; result: unknown }) => { const b = build(new Set(known)); await m.appendChanges(b.changes); return b.result; };
  m.onOtherTabWrite = () => () => {};
  // No snapshot in memory: every load folds the whole log, as a first load does (the snapshot is tested on the real vault in fold-snapshot.test.ts).
  m.readFold = async () => undefined;
  m.writeFold = async () => false;
  m.foldGen = async () => 0;
  m.dropFold = async () => {};
  m.parkStamps = async (st: string[]) => { const had = (mem.meta.get('parked') as string[] | undefined) ?? []; const out = [...new Set([...had, ...st])]; mem.meta.set('parked', out); return out; };
  m.lastArrival = async () => 0;
  // Arrival numbers as the order of the in-memory log, from 1 (round sixty-seven: the seed's mark is the arrival number of its own last change).
  m.arrivalsAfter = async (seq = 0) => ({ changes: mem.changes.slice(seq), seq: mem.changes.length, gen: 0 });
  m.arrivalsOf = async (ts: string[]) => new Map(ts.map((t) => [t, mem.changes.findIndex((c) => c.t === t) + 1] as [string, number]).filter(([, n]) => n > 0));
  m.changeKeys = async () => mem.changes.map((c) => c.t);
  if (!m.changesByKeys) m.changesByKeys = async (ts: string[]) => mem.changes.filter((c) => ts.includes(c.t));
  if (!m.updateMeta) m.updateMeta = async (k: string, fn: (had: unknown) => unknown) => { const next = fn(mem.meta.get(k)); mem.meta.set(k, next); return next; };
  if (!m.changesOf) m.changesOf = async (kind: string, id: string) => (mem.changes as Change[]).filter((c) => c.kind === kind && c.id === id);
  m.announceSyncForgotten = () => {};
  return m;
});

const { collection } = await import('$lib/db/collection.svelte');
await collection.load();
const none = await collection.addAccession({ taxonName: 'Lithops lesliei', provenance: 'unknown' });
const dated = await collection.addAccession({ taxonName: 'Conophytum minutum', provenance: 'unknown', acquired: '2019-05-04' });
const ctx: TableCtx = { last: () => null, photos: () => 0, family: () => null };

describe('1. the record and its number', () => {
  it('holds no day and no acquired line, and is numbered for the year it was added', () => {
    expect(collection.accession(none.id)!.acquired ?? null).toBeNull();
    expect(collection.events(none.id).filter((e) => e.t === 'acquire')).toEqual([]);
    expect(none.acc).toBe(`${localDate().slice(0, 4)}-0001`);
  });
  it('and with a day, that day, its line and its year', () => {
    expect(dated.acc).toBe('2019-0001');
    expect(collection.events(dated.id).filter((e) => e.t === 'acquire').map((e) => e.d)).toEqual(['2019-05-04']);
  });
});

describe('2. what reads it', () => {
  const a = collection.accession(none.id)!;
  it('leaves the table, its year filter and the spreadsheet empty', () => {
    expect(colValue('acquired', a, ctx)).toBeNull();
    expect(filterValue('year', a, ctx)).toBeNull();
    const col = PLANT_COLUMNS.find((c) => c.head === 'acquired')!;
    expect(col.cell(a as never, plantCtx(new Map(), () => '')) ?? '').toBe('');
  });
  it('counts a photograph due from the day it was added', () => {
    const made = (d: string) => ({ madeOn: () => d, photos: () => [] });
    const days = photoDueDays('2026-12-23');
    expect(photoDue(a, made('2026-12-20'), days)).toBe(false);
    expect(photoDue(a, made('2026-01-20'), days)).toBe(true);
  });
  it('a report from the record names no day', () => {
    expect(fromRecord({ kind: 'growing', draft: 'd', written: '2026-12-23', species: { key: '1', name: 'Lithops lesliei' }, plant: a, events: [], setting: 'windowsill', hemisphere: 'north' }).since).toBeUndefined();
  });
});

describe('3. the front page\'s rows', () => {
  it('are ordered by the day acquired, or the day added where that is not known', () => {
    const p = (no: string, name: string, acquired: string | null) => ({ no, name, space: null, acquired });
    const rows = previewOf([p('1', 'A', '2020-01-01'), p('2', 'B', '2021-01-01'), p('3', 'C', '2022-01-01'), p('4', 'D', '2026-12-23')], 0, []).rows;
    expect(rows.map((r) => r.no)).toEqual(['4', '3', '2']);
  });
});
