/**
 * Round 175 (docs/REVIEW-ROUND-175.md; the review hand-off's 66): no plant has a watering rhythm its grower did not set.
 *
 * - A new plant in a new space is never due, however long since it was watered; it is listed by the days since its last
 *   watering, longest first. With a rhythm of 7 set on the space and 9 days since watering, it is due.
 * - The calendar file for a collection with no rhythm set holds no watering event.
 * - A windowsill, a room or a shelf is indoors for the frost watch unless the grower says No; a shelf in a greenhouse is not.
 * - A bench in a greenhouse that has a light figure reads as the greenhouse, not "under lights".
 *
 * On ac7a199: FAILED (every plant was due at 21 days, `collection.noRhythm` and `indoorAlong` did not exist, the calendar
 * wrote "Water plants with no space (every 21 days)", a windowsill read Inherit, and a bench under a lit greenhouse read
 * "lights").
 */
import { describe, it, expect, vi } from 'vitest';
import type { Change } from '$core/log';
import { localDate } from '$core/dates';
import { rhythmsOf, calendarOf } from '$lib/export/rhythms';
import { viewOfPath, lampAtOf } from '$climate/lens-spaces';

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


const { collection, indoorAlong } = await import('$lib/db/collection.svelte');
const ago = (n: number) => { const t = new Date(`${localDate()}T00:00:00Z`); t.setUTCDate(t.getUTCDate() - n); return t.toISOString().slice(0, 10); };

describe('r175a no rhythm until the grower sets one', () => {
  it('a new plant in a new space is never due, and is listed by the days since watering', async () => {
    await collection.load();
    const sill = await collection.addLocation({ name: 'South windowsill', type: 'windowsill' });
    const a = await collection.addAccession({ taxonName: 'Lithops lesliei', provenance: 'unknown', locationId: sill.id });
    const b = await collection.addAccession({ taxonName: 'Conophytum minutum', provenance: 'unknown', locationId: sill.id });
    await collection.addEvent({ acc: a.id, d: ago(60), t: 'water' });
    await collection.addEvent({ acc: b.id, d: ago(9), t: 'water' });
    expect(collection.rhythm(a)).toBeNull();
    expect(collection.isDue(a)).toBe(false);
    expect(collection.due).toHaveLength(0);
    expect(collection.noRhythm.map((x) => x.id)).toEqual([a.id, b.id]); // longest since watered first
    expect(collection.leftDry(a)).toBeNull();
  });
  it('with a rhythm of 7 set on the space and 9 days since watering, it is due', async () => {
    const sill = collection.locations.find((l) => l.name === 'South windowsill')!;
    await collection.put('location', sill.id, { waterDays: 7 });
    const b = collection.accessions.find((x) => x.taxonName === 'Conophytum minutum')!;
    expect(collection.rhythm(b)).toBe(7);
    expect(collection.isDue(b)).toBe(true);
    expect(collection.noRhythm).toHaveLength(0);
  });
});

describe('r175a the calendar holds only rhythms the grower set', () => {
  it('no rhythm set anywhere: no watering event', () => {
    const src = { today: '2026-12-04', collection: 'k', plants: [{ id: 'a', no: '2026-0001', name: 'Lithops lesliei', placeId: 'w', ownDays: null }, { id: 'b', no: '2026-0002', name: 'Aloe', placeId: null, ownDays: null, ownRest: [6, 7] }], placeName: () => 'South windowsill', rule: () => ({ every: null, dry: [] }), from: () => '2026-11-01' };
    expect(rhythmsOf(src)).toEqual([]);
    const { text, events } = calendarOf(src, new Date(Date.UTC(2026, 11, 4)));
    expect(events).toBe(0);
    expect(text).not.toContain('VEVENT');
  });
});

describe('r175a indoors for the frost watch', () => {
  const sp = (name: string, type: string | null, indoor: boolean | null = null) => ({ name, type: type as never, indoor });
  it('a windowsill, a room or a shelf is indoors unless the grower says No', () => {
    expect(indoorAlong([sp('Sill', 'windowsill')])).toEqual({ v: true, byKind: true, from: 'Sill' });
    expect(indoorAlong([sp('Sill', 'windowsill', false)]).v).toBe(false);
    expect(indoorAlong([sp('Shelf 2', 'shelf'), sp('Laundry', 'room')]).v).toBe(true);
    expect(indoorAlong([sp('Tray', 'tray'), sp('Shelf', 'shelf')]).v).toBe(true);
    expect(indoorAlong([sp('Bench 1', 'bench'), sp('Greenhouse', 'greenhouse')]).v).toBeNull();
    expect(indoorAlong([sp('Shelf', 'shelf'), sp('Greenhouse', 'greenhouse')]).v).toBeNull();
    expect(indoorAlong([sp('Bench 1', 'bench'), sp('Greenhouse', 'greenhouse', true)])).toEqual({ v: true, byKind: false, from: 'Greenhouse' });
    expect(indoorAlong([sp('Bed', 'garden')]).v).toBeNull();
  });
  it('a windowsill with a coldest temperature set is not among the floors the bar reads', async () => {
    const sill = collection.locations.find((l) => l.name === 'South windowsill')!;
    await collection.put('location', sill.id, { floorC: 8 });
    const c = collection.conditions(sill.id);
    expect(c.floorC).toBe(8);
    expect(c.indoor).toBe(true);
    // The layout's reading of the floors under the bar (src/routes/+layout.svelte, frostFloors): indoor spaces are left out.
    const floors = collection.locations.map((l) => ({ l, c: collection.conditions(l.id) })).filter((x) => x.c.floorC != null && !x.c.floorHeld && x.c.indoor !== true && x.c.lat == null);
    expect(floors).toHaveLength(0);
  });
});

describe('r175a a bench under a lit greenhouse', () => {
  it('reads as the greenhouse; a lamp on the bench itself is under lights', () => {
    const path = [{ type: 'bench', lightHours: null }, { type: 'greenhouse', lightHours: 10 }];
    expect(lampAtOf(path)).toBe(1);
    expect(viewOfPath(path.map((p) => p.type), 10, lampAtOf(path))).toBe('greenhouse');
    const lit = [{ type: 'bench', lightHours: 14 }, { type: 'greenhouse', lightHours: 10 }];
    expect(viewOfPath(lit.map((p) => p.type), 14, lampAtOf(lit))).toBe('lights');
    // A shelf in a room lit by the room's figure is under that light: a room is not glass.
    const room = [{ type: 'shelf', lightHours: null }, { type: 'room', lightHours: 12 }];
    expect(viewOfPath(room.map((p) => p.type), 12, lampAtOf(room))).toBe('lights');
  });
});
