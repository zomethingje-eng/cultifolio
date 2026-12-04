/**
 * Round 145 (GROWERS 44 a and b; docs/REVIEW-ROUND-145.md):
 *
 * - A name Kew changed, by rule only: a plant's key leading to a page Kew heads with another name (a `gbif` copy of the
 *   plant's own key), or an exact synonym the site holds (a `merged` copy); not a copy of another key, a page under the
 *   plant's own name, or a sheet with no copy at all. "Keep the name on my label" holds for that change alone.
 * - A problem with a page: counted per address a day, refused past the limit; waiting until the editor checks it, said
 *   as not yet checked; checked with what was found, in the desk's log; its counts swept after two days.
 * - Corrections: every entry of corrections.json holds; one that does not is refused, naming its field.
 *
 * On 5dd35f4: FAILED (no nameChange, no problem ops, no corrections).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { nameChange, nameKept, pairOf } from '$core/name-change';
import { registryOp } from '$lib/server/growers-do';
import { PROBLEMS_PER_DAY } from '$lib/server/caps';
import { checkCorrection, readCorrections } from '$lib/corrections';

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

describe('r145a 1: a name Kew changed, by rule only', () => {
  const page = { name: { scientific: 'Copiapoa cinerea' }, gbif: 5383920 };
  it("the plant's own key leads to a page Kew heads with another name", () => {
    expect(nameChange({ taxonName: 'Copiapoa haseltoniana', taxonKey: 5383920 }, { ...page, via: 'gbif' })).toEqual({ from: 'Copiapoa haseltoniana', to: 'Copiapoa cinerea', via: 'gbif' });
    // Another key under GBIF's name: not this plant's page, not announced.
    expect(nameChange({ taxonName: 'Copiapoa haseltoniana', taxonKey: 111 }, { ...page, via: 'gbif' })).toBeNull();
    expect(nameChange({ taxonName: 'Copiapoa haseltoniana', taxonKey: null }, { ...page, via: 'gbif' })).toBeNull();
  });
  it('an exact synonym the site holds; a homonym of another key is not announced', () => {
    expect(nameChange({ taxonName: 'Welwitschia bainesii', taxonKey: null }, { name: { scientific: 'Welwitschia mirabilis' }, via: 'merged' })).toMatchObject({ from: 'Welwitschia bainesii', to: 'Welwitschia mirabilis', via: 'merged' });
    expect(nameChange({ taxonName: 'Welwitschia bainesii', taxonKey: 9 }, { name: { scientific: 'Welwitschia mirabilis' }, via: 'merged', gbif: 10 })).toBeNull();
  });
  it("a page under the plant's own name, or no copy at all, is no change; a subspecies is read at its species", () => {
    expect(nameChange({ taxonName: 'Copiapoa cinerea', taxonKey: 5383920 }, page)).toBeNull();
    expect(nameChange({ taxonName: 'Copiapoa cinerea', taxonKey: 5383920 }, { ...page, via: 'gbif' })).toBeNull();
    expect(nameChange({ taxonName: 'Copiapoa cinerea subsp. columna-alba', taxonKey: 5383920 }, undefined)).toBeNull();
    expect(nameChange({ taxonName: 'Copiapoa haseltoniana var. gigantea', taxonKey: 5383920 }, { ...page, via: 'gbif' })).toMatchObject({ from: 'Copiapoa haseltoniana', to: 'Copiapoa cinerea' });
  });
  it('"Keep the name on my label" holds for that change alone', () => {
    const c = nameChange({ taxonName: 'Copiapoa haseltoniana', taxonKey: 5383920 }, { ...page, via: 'gbif' })!;
    expect(nameKept({ pair: pairOf(c) }, c)).toBe(true);
    expect(nameKept({ pair: 'Copiapoa haseltoniana > Copiapoa gigantea' }, c)).toBe(false); // a later change asks again
    expect(nameKept(null, c)).toBe(false);
  });
});

describe('r145a 2: a problem with a page reaches the desk', () => {
  type S = ReturnType<typeof fakeStorage>;
  const ask = (s: S, i: number, ip = '203.0.113.9', day = '2026-11-30') =>
    registryOp(s, { op: 'problem', id: `p${String(i).padStart(12, 'a')}`, slug: 'copiapoa-cinerea', part: 'map', what: 'A record in Peru.', where: 'Flora of Chile', ip, day, now: `${day}T10:00:${String(i).padStart(2, '0')}.000Z` }) as Promise<{ ok: boolean; why?: string }>;
  it('counted per address a day, refused past the limit, waiting as not yet checked', async () => {
    const s = fakeStorage();
    for (let i = 0; i < PROBLEMS_PER_DAY; i++) expect((await ask(s, i)).ok).toBe(true);
    expect(await ask(s, 50)).toMatchObject({ ok: false, why: 'address' });
    expect((await ask(s, 51, '198.51.100.4')).ok).toBe(true); // another address
    const d = (await registryOp(s, { op: 'desk' })) as { problems: Array<{ state: string; where: string }> };
    expect(d.problems).toHaveLength(PROBLEMS_PER_DAY + 1);
    expect(d.problems.every((p) => p.state === 'new')).toBe(true);
    expect(d.problems[0].where).toBe('Flora of Chile');
    expect(s.m.get('problems-waiting')).toBe(PROBLEMS_PER_DAY + 1);
  });
  it('checked with what was found, in the log; the counts swept after two days', async () => {
    const s = fakeStorage();
    await ask(s, 1);
    const id = `p${'1'.padStart(12, 'a')}`;
    expect(await registryOp(s, { op: 'problem-checked', id, note: "GBIF's record, reported", now: '2026-11-30T12:00:00.000Z' })).toMatchObject({ ok: true, problem: { state: 'checked', note: "GBIF's record, reported" } });
    expect(s.m.get('problems-waiting')).toBe(0);
    const d = (await registryOp(s, { op: 'desk' })) as { problems: Array<{ state: string }>; log: Array<{ act: string; pid?: string }> };
    expect(d.problems[0].state).toBe('checked');
    expect(d.log[0]).toMatchObject({ act: 'problem-checked', pid: id });
    expect(await registryOp(s, { op: 'problem-checked', id: 'pnosuchoneaaa', note: 'x', now: '2026-11-30T12:00:00.000Z' })).toMatchObject({ ok: false });
    await ask(s, 2, '203.0.113.9', '2026-12-02'); // two days on: the first day's count is swept
    expect([...s.m.keys()].some((k) => k.startsWith('pp:') && k.endsWith('2026-11-30'))).toBe(false);
  });
});

describe('r145a 3: corrections', () => {
  it('every entry of corrections.json holds, and the list says the day it starts', () => {
    const raw = JSON.parse(readFileSync('corrections/corrections.json', 'utf8')) as { from: string; entries: unknown[] };
    expect(raw.from).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const e of raw.entries) expect(checkCorrection(e)).toBeNull();
  });
  it('an entry that does not hold is refused naming its field; the list is newest first', () => {
    const ok = { day: '2026-12-02', page: 'copiapoa-cinerea', what: 'The range included Peru.', whose: 'source', source: 'GBIF', done: 'reported' };
    expect(checkCorrection(ok)).toBeNull();
    expect(checkCorrection({ ...ok, source: '' })).toBe('source');
    expect(checkCorrection({ ...ok, done: 'fixed' })).toBe('round');
    expect(checkCorrection({ ...ok, done: 'left' })).toBe('reason');
    expect(checkCorrection({ ...ok, page: 'Not A Slug' })).toBe('page');
    expect(checkCorrection({ ...ok, day: '2 Dec' })).toBe('day');
    const r = readCorrections({ from: '2026-11-30', entries: [ok, { ...ok, day: '2026-12-05', whose: 'site', done: 'fixed', round: 146 }, { ...ok, day: 'bad' }] });
    expect(r.entries.map((e) => e.day)).toEqual(['2026-12-05', '2026-12-02']);
  });
});
