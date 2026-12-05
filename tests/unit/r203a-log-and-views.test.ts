/**
 * r203a: a line of a plant's log corrected in place, and the plant list's two views read from the grower's own log
 * (round 203; the review hand-off's 85.4 and 85.6). In-memory vault, the mock of r61a-select-undo.test.ts.
 *
 * 1. A corrected line keeps its id: its date and note are written over it field by field, its other fields stay, the log
 *    holds it once, and its changes in the change log are all the same record's, so sync carries the correction as it
 *    carries any edit; a reload reads the corrected values.
 * 2. A death's day corrected moves the plant's deaccession day with it, in one commit.
 * 3. `lastLine`: the latest line of a kind dated today or before; none recorded is null, not a day.
 *
 * On 8ad255b + d13bcc2: 1 passed at the store (a put on an event's id was always a field edit; the page had no way to
 * make one, which r203b proves), 2 passed at the store likewise, 3 FAILED (no lastLine).
 */
import { describe, it, expect, vi } from 'vitest';
import type { Change } from '$core/log';
import { localDate } from '$core/dates';

type Mem = { changes: Map<string, Change>; meta: Map<string, unknown>; photos: Map<string, unknown>; device: string; fail: string | null };
const newMem = (device: string): Mem => ({ changes: new Map(), meta: new Map(), photos: new Map(), device, fail: null });
let mem: Mem = newMem('testdevice');
vi.mock('$lib/db/vault', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const m: any = {
  allChanges: async () => [...mem.changes.values()],
  appendChanges: async (cs: Change[]) => {
    if (mem.fail) throw new Error(mem.fail);
    for (const c of cs) mem.changes.set(c.t, c);
    return { kept: cs, replaced: [], seq: 0 };
  },
  getMeta: async (k: string) => mem.meta.get(k),
  setMeta: async (k: string, v: unknown) => void mem.meta.set(k, v),
  deviceId: async () => mem.device,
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
  m.arrivalsAfter = async () => ({ changes: [...mem.changes.values()], seq: 0, gen: 0 });
  m.changeKeys = async () => [...mem.changes.keys()];
  if (!m.changesByKeys) m.changesByKeys = async (ts: string[]) => ts.map((t) => mem.changes.get(t)).filter(Boolean);
  if (!m.updateMeta) m.updateMeta = async (k: string, fn: (had: unknown) => unknown) => { const next = fn(mem.meta.get(k)); mem.meta.set(k, next); return next; };
  if (!m.changesOf) m.changesOf = async (kind: string, id: string) => ([...mem.changes.values()] as Change[]).filter((c) => c.kind === kind && c.id === id);
  m.holdVault = async (work: () => Promise<unknown>) => work();
  m.putPhotoBlobs = async (p: { id: string }) => void mem.photos.set(p.id, p);
  m.getPhotoBlobs = async (id: string) => mem.photos.get(id);
  m.deletePhotoBlobs = async (id: string) => void mem.photos.delete(id);
  m.announceSyncForgotten = () => {};
  return m;
});

async function reload() {
  const keep = mem;
  vi.resetModules();
  mem = keep;
  const { collection } = await import('$lib/db/collection.svelte');
  await collection.load();
  return collection;
}
async function fresh() {
  vi.resetModules();
  mem = newMem('testdevice');
  const { collection } = await import('$lib/db/collection.svelte');
  await collection.load();
  return collection;
}
const daysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return localDate(d); };

describe('1. a line corrected in place (85.4)', () => {
  it('keeps its id and its other fields; the change log holds only that record\'s changes; a reload reads it', async () => {
    const collection = await fresh();
    const a = await collection.addAccession({ taxonName: 'Lithops lesliei', status: 'growing' });
    const ev = await collection.addEvent({ acc: a.id, d: daysAgo(3), t: 'measure', note: 'typo hre', measures: { height: 812.8 } });
    const before = mem.changes.size;
    await collection.putWith('event', ev.id, { d: daysAgo(2), note: 'typo here', measures: { height: 32 } });
    const lines = collection.events(a.id);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ id: ev.id, t: 'measure', acc: a.id, d: daysAgo(2), note: 'typo here', measures: { height: 32 } });
    const added = [...mem.changes.values()].slice(before);
    expect(added.length).toBeGreaterThan(0);
    expect(added.every((c) => c.kind === 'event' && c.id === ev.id)).toBe(true);
    expect(added.map((c) => c.field).sort()).toEqual(['d', 'measures', 'note']);
    const again = await reload();
    expect(again.events(a.id)[0]).toMatchObject({ id: ev.id, d: daysAgo(2), note: 'typo here', measures: { height: 32 } });
  });
});

describe('2. a death\'s day', () => {
  it('moves the deaccession day with it, in one commit', async () => {
    const collection = await fresh();
    const a = await collection.addAccession({ taxonName: 'Conophytum minimum', status: 'growing' });
    const d = await collection.addEventWith({ acc: a.id, d: daysAgo(5), t: 'death', cause: 'rot' }, 'accession', a.id, { status: 'dead', deacc: 'died', deaccOn: daysAgo(5) });
    const commits: number[] = [];
    collection.onLocalChange((cs) => commits.push(cs.length));
    await collection.putWith('event', d.id, { d: daysAgo(4) }, [], [{ kind: 'accession', id: a.id, fields: { deaccOn: daysAgo(4) } }]);
    expect(commits).toEqual([2]);
    expect(collection.accession(a.id)).toMatchObject({ status: 'dead', deacc: 'died', deaccOn: daysAgo(4) });
    expect(collection.events(a.id).find((e) => e.id === d.id)).toMatchObject({ d: daysAgo(4), cause: 'rot' });
  });
});

describe('3. the latest line of a kind (85.6)', () => {
  it('today or before; none recorded is null', async () => {
    const collection = await fresh();
    const a = await collection.addAccession({ taxonName: 'Aloe polyphylla', status: 'growing' });
    expect(collection.lastLine(a.id, 'repot')).toBeNull();
    await collection.addEvent({ acc: a.id, d: daysAgo(400), t: 'repot' });
    await collection.addEvent({ acc: a.id, d: daysAgo(30), t: 'repot' });
    await collection.addEvent({ acc: a.id, d: daysAgo(-5), t: 'repot' }); // typed ahead: not the last
    await collection.addEvent({ acc: a.id, d: daysAgo(10), t: 'flower' });
    expect(collection.lastLine(a.id, 'repot')).toBe(daysAgo(30));
    expect(collection.lastLine(a.id, 'flower')).toBe(daysAgo(10));
    expect(collection.lastLine(a.id, 'fruit')).toBeNull();
  });
});
