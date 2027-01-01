/**
 * r189a: writing a report, the rules beneath it (round 189; the review hand-off's 65.4, 65.16, 65.24, 65.26).
 *
 * 1. A loss from memory passes the check: kind loss, the plant lost, the month lost, the winter minimum, the dry months,
 *    the coldest night come through and the flowering months, and the card says them as from memory.
 * 2. When a grower is asked: one year moment, the latest that applies; no anniversary for a record made in the last 30
 *    days; nothing for an imported record that new, nor after a restore; a batch potted up before its germination,
 *    nothing while its loss is asked, and its losses asked only when given up or half or more lost.
 * 3. One "Not now" quiets every moment offered then, and a moment that arrives later is asked.
 * 4. The loss offer is answered by "Not now" or a loss report, not by a growing report.
 *
 * On 91563a7 + e231f7e: 1 FAILED (the memory form built kind growing with the plant lost, refused; no field for any of
 * the rest); 2 FAILED (src/lib/growers/moments.ts did not exist; five years then one year were both offered; an import
 * of an old plant was asked at once); 3 FAILED (each moment declined alone); 4 FAILED (a growing report answered it).
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { checkReport, REPORT_FORMAT, type Report } from '../../src/lib/growers/report';
import { factsLine } from './helpers/guide-facts';
import { plantMoments, batchMoments, batchLossAsked, momentShown, lossAnswered, restoredWithin, markRestore, LAST_RESTORE } from '../../src/lib/growers/moments';

const t = (c: number) => `${c} °C`;
// The restore mark is the browser's localStorage; a Map stands in for it here.
const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> }).localStorage ??= { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, String(v)), removeItem: (k) => void store.delete(k) };
const memoryLoss = (o: Partial<Report> = {}): Report => ({
  format: REPORT_FORMAT, draft: 'dabcdefghjkm', kind: 'loss', basis: 'memory', subject: 'plant', species: { key: 'g5384013', name: 'Copiapoa cinerea' },
  written: '2026-12-04', setting: 'greenhouse', hemisphere: 'north', status: { state: 'lost', ageMonths: 36, lostMonth: '2026-02' }, licence: 'CC-BY-4.0',
  cause: 'rot', cold: { floorC: 3, cameThrough: { lowC: -2 } }, dryMonths: [1, 2, 12], flowered: { months: [3, 4] }, ...o
} as Report);

describe('1. a loss from memory', () => {
  it('passes the check with every field a grower from memory may state', () => {
    expect(checkReport(memoryLoss())).toMatchObject({ ok: true });
  });
  it('says each as from memory on the card: the winter minimum, the months, the month lost', () => {
    const line = factsLine(memoryLoss(), t).join(' · ');
    expect(line).toContain('winters down to 3 °C');
    expect(line).toContain('came through -2 °C');
    expect(line).toContain('kept dry December to February');
    expect(line).toContain('flowered in March and April');
    expect(line).not.toContain('has flowered');
    expect(line).toContain('died in Feb 2026');
  });
  it('refuses the years flowered from memory, which are counted from a record', () => {
    const r = checkReport(memoryLoss({ flowered: { months: [3], years: 2 } } as Partial<Report>));
    expect(r.ok).toBe(false);
  });
  it('still refuses a growing report of a plant lost', () => {
    expect(checkReport(memoryLoss({ kind: 'growing', cause: undefined } as Partial<Report>)).ok).toBe(false);
  });
});

describe('2. when a grower is asked', () => {
  beforeEach(() => { localStorage.removeItem(LAST_RESTORE); });
  const base = { growing: true, heldDays: 7 * 365, flowered: false, madeDays: 400, imported: false, restored: false };
  it('one year moment, the latest that applies', () => {
    expect(plantMoments(base).map((m) => m.k)).toEqual(['year5']);
    expect(plantMoments({ ...base, heldDays: 400 }).map((m) => m.k)).toEqual(['year1']);
    expect(plantMoments({ ...base, heldDays: 100 })).toEqual([]);
    expect(plantMoments({ ...base, flowered: true }).map((m) => m.k)).toEqual(['flower', 'year5']);
  });
  it('no anniversary for a record made in the last 30 days; nothing for one imported then, or after a restore', () => {
    expect(plantMoments({ ...base, madeDays: 3 })).toEqual([]);
    expect(plantMoments({ ...base, madeDays: 3, flowered: true }).map((m) => m.k)).toEqual(['flower']);
    expect(plantMoments({ ...base, madeDays: 3, flowered: true, imported: true })).toEqual([]);
    expect(plantMoments({ ...base, restored: true })).toEqual([]);
    expect(plantMoments({ ...base, madeDays: 30 }).map((m) => m.k)).toEqual(['year5']);
    expect(plantMoments({ ...base, growing: false })).toEqual([]);
  });
  it('a restore marks the device for 30 days', () => {
    const now = Date.UTC(2026, 11, 4);
    expect(restoredWithin(now)).toBe(false);
    markRestore(now - 29 * 86_400_000);
    expect(restoredWithin(now)).toBe(true);
    markRestore(now - 31 * 86_400_000);
    expect(restoredWithin(now)).toBe(false);
  });
  it('a batch: potted up before germination, one card, none while its loss is asked', () => {
    const b = { veg: false, failed: false, germinated: 20, potted: 0, restored: false, lossAsked: false };
    expect(batchMoments(b).map((m) => m.k)).toEqual(['germ']);
    expect(batchMoments({ ...b, potted: 6 }).map((m) => m.k)).toEqual(['potted']);
    expect(batchMoments({ ...b, lossAsked: true })).toEqual([]);
    expect(batchMoments({ ...b, failed: true })).toEqual([]);
    expect(batchMoments({ ...b, veg: true })).toEqual([]);
  });
  it("a batch's losses asked about only when given up or half or more of those up lost", () => {
    expect(batchLossAsked({ failed: false, germinated: 50, lost: 3 })).toBe(false);
    expect(batchLossAsked({ failed: false, germinated: 50, lost: 25 })).toBe(true);
    expect(batchLossAsked({ failed: true, germinated: 50, lost: 0 })).toBe(true);
    expect(batchLossAsked({ failed: false, germinated: 0, lost: 1 })).toBe(true);
  });
});

describe('3. one "Not now" quiets the moments offered then', () => {
  const ms = plantMoments({ growing: true, heldDays: 7 * 365, flowered: true, madeDays: 400, imported: false, restored: false });
  it('none shown once every moment offered is quiet; a new one is', () => {
    expect(momentShown(ms, [], () => false)?.k).toBe('flower');
    expect(momentShown(ms, ['flower', 'year5'], () => false)).toBeNull();
    expect(momentShown([...ms, { k: 'year1', text: '' }], ['flower', 'year5'], () => false)?.k).toBe('year1');
  });
  it("round 162's one moment declined is still read", () => {
    expect(momentShown(ms, [], (k) => k === 'flower')?.k).toBe('year5');
  });
});

describe('4. the loss offer is answered by "Not now" or a loss report', () => {
  it('a growing report does not answer it; a loss report, Not now, or a report kept before round 173 does', () => {
    expect(lossAnswered(null)).toBe(false);
    expect(lossAnswered({ rid: 'r1', reportKind: 'growing' })).toBe(false);
    expect(lossAnswered({ rid: 'r1', reportKind: 'loss' })).toBe(true);
    expect(lossAnswered({ rid: 'r1' })).toBe(true);
    expect(lossAnswered({ rid: 'r1', reportKind: 'growing', declined: true })).toBe(true);
  });
});
