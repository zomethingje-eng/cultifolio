/**
 * Round 149 (the owner's decisions of 30 November 2026; docs/REVIEW-ROUND-149.md):
 *
 * - The orders: Newest (by a change, else the posting), Oldest (by the posting), Most helpful (a tie to the newer); an
 *   unknown order is Newest.
 * - A grower's tally: each mark in and out moves the total; the readers are distinct (one reader's second mark on
 *   another of their reports is not a second reader, and taking one back keeps them while another stands).
 * - Helpful on a guide: once per reader, taken back on a second press, counted in its grower's tally.
 *
 * On 3ca5a0f: FAILED (no sort, no tallies, no guide-helpful).
 */
import { describe, it, expect } from 'vitest';
import { sortItems, sortOf } from '$lib/growers/sort';
import { registryOp } from '$lib/server/growers-do';

function fakeStorage() {
  const m = new Map<string, unknown>();
  return {
    m,
    async get<T>(keys: string[]) { const out = new Map<string, T>(); for (const k of keys) if (m.has(k)) out.set(k, structuredClone(m.get(k)) as T); return out; },
    async put(e: Record<string, unknown>) { for (const [k, v] of Object.entries(e)) m.set(k, structuredClone(v)); },
    async list<T>(o: { prefix?: string; start?: string; reverse?: boolean; limit?: number } = {}) { const xs = [...m].filter(([k]) => k.startsWith(o.prefix ?? '') && (!o.start || k >= o.start)).sort(([a], [b]) => (a < b ? -1 : 1)); if (o.reverse) xs.reverse(); return new Map(xs.slice(0, o.limit ?? xs.length).map(([k, v]) => [k, structuredClone(v)])) as Map<string, T>; },
    async delete(keys: string | string[]) { for (const k of typeof keys === 'string' ? [keys] : keys) m.delete(k); }
  };
}

describe('r149a 1: the orders', () => {
  const a = { id: 'a', posted: '2026-11-01', updated: '2026-11-20', helpful: 3 };
  const b = { id: 'b', posted: '2026-11-10', updated: null, helpful: 3 };
  const c = { id: 'c', posted: '2026-11-15', updated: null, helpful: 9 };
  it('Newest by a change, else the posting; Oldest by the posting; Most helpful with a tie to the newer', () => {
    expect(sortItems([a, b, c], 'newest').map((x) => x.id)).toEqual(['a', 'c', 'b']);
    expect(sortItems([c, b, a], 'oldest').map((x) => x.id)).toEqual(['a', 'b', 'c']);
    expect(sortItems([a, b, c], 'helpful').map((x) => x.id)).toEqual(['c', 'a', 'b']);
  });
  it('a guide by its day written; an unknown order is Newest', () => {
    expect(sortItems([{ id: 'g1', written: '2026-01-01' }, { id: 'g2', written: '2026-06-01' }], 'newest').map((x) => x.id)).toEqual(['g2', 'g1']);
    expect(sortOf('loudest')).toBe('newest');
    expect(sortOf('helpful')).toBe('helpful');
  });
});

describe('r149a 2: a grower\'s tally', () => {
  it('moves with each mark; the readers distinct', async () => {
    const s = fakeStorage();
    const t = (reader: string, on: boolean) => registryOp(s, { op: 'helpful-tally', gid: 'gA', reader, on }) as Promise<{ total: number; readers: number }>;
    expect(await t('r1', true)).toMatchObject({ total: 1, readers: 1 });
    expect(await t('r1', true)).toMatchObject({ total: 2, readers: 1 }); // the same reader on another report
    expect(await t('r2', true)).toMatchObject({ total: 3, readers: 2 });
    expect(await t('r1', false)).toMatchObject({ total: 2, readers: 2 }); // r1's other mark stands
    expect(await t('r1', false)).toMatchObject({ total: 1, readers: 1 });
    expect(await registryOp(s, { op: 'tallies', gids: ['gA', 'gB'] })).toEqual({ gA: { total: 1, readers: 1 } });
  });
});

describe('r149a 3: Helpful on a guide', () => {
  it('once per reader, taken back on a second press, counted with its grower', async () => {
    const s = fakeStorage();
    const g = (reader: string, on: boolean) => registryOp(s, { op: 'guide-helpful', name: 'copiapoa', reader, on, gid: 'gA' }) as Promise<{ helpful: number; on: boolean; changed: boolean }>;
    expect(await g('r1', true)).toMatchObject({ helpful: 1, on: true, changed: true });
    expect(await g('r1', true)).toMatchObject({ helpful: 1, changed: false }); // once per reader
    expect(await g('r2', true)).toMatchObject({ helpful: 2 });
    expect(await g('r1', false)).toMatchObject({ helpful: 1, on: false, changed: true });
    expect(await registryOp(s, { op: 'guide-counts' })).toEqual({ copiapoa: 1 });
    expect(await registryOp(s, { op: 'tallies' })).toEqual({ gA: { total: 1, readers: 1 } });
  });
});
