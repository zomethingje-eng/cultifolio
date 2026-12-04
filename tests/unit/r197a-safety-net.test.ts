/**
 * r197a: what remains of the safety net, the server's half (round 197; the review hand-off's 79.2, 79.3, 79.6, 79.7).
 *
 * 1. The day's sweep deletes 300 stale keys in calls of 128 at most, against a store that refuses more, as Cloudflare
 *    documents; a sweep that fails never fails the post it rides on, is kept for the desk to say, and is tried the next day.
 * 2. A genus's live reports are counted by species from the genus's own keys: after the first call, no call lists the
 *    whole table of reports; a report taken down is not counted; older reports (posted with no genus) are still found.
 * 3. The desk reads the newest 200 lines of the editor's log, newest first, without listing the rest.
 * 4. The registry is copied out once a UTC day (its rows, each grower's and report's), and the newest acts of the log are
 *    handed out with their keys.
 * 5. Every deploy prints the storage, fold-rule and backup versions of the build it replaces and of its own, and says when a
 *    rollback would cross a raise.
 *
 * On 8ad255b + 13fedb8: 1 FAILED (one delete of 300 keys, which the store refused, and the post failed with it); 2 FAILED
 * (no such op: the species page listed every report); 3 FAILED (the whole log listed); 4 FAILED (no copy); 5 FAILED (no
 * scripts/deploy-versions.mjs).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { registryOp, type RegistryOp, type LogEntry } from '$lib/server/growers-do';

vi.mock('$lib/server/growers-species', async () => ({ speciesMatch: async () => ({ page: null }), pagesOfKeys: async () => [] }));

/** A store as a Durable Object's: more than 128 keys in one get, put or delete is refused; every list's prefix is kept. */
function doStorage() {
  const m = new Map<string, unknown>();
  const lists: string[] = [];
  const deletes: number[] = [];
  return {
    m, lists, deletes,
    async get<T>(keys: string[]) { if (keys.length > 128) throw new Error(`get of ${keys.length} keys`); const out = new Map<string, T>(); for (const k of keys) if (m.has(k)) out.set(k, structuredClone(m.get(k)) as T); return out; },
    async put(e: Record<string, unknown>) { const n = Object.keys(e).length; if (n > 128) throw new Error(`put of ${n} keys`); for (const [k, v] of Object.entries(e)) m.set(k, structuredClone(v)); },
    async list<T>(o: { prefix?: string; start?: string; reverse?: boolean; limit?: number } = {}) { lists.push(`${o.prefix ?? ''}${o.reverse ? ' reverse' : ''}${o.limit ? ` limit ${o.limit}` : ''}`); const xs = [...m].filter(([k]) => k.startsWith(o.prefix ?? '') && (!o.start || k >= o.start)).sort(([a], [b]) => (a < b ? -1 : 1)); if (o.reverse) xs.reverse(); return new Map(xs.slice(0, o.limit ?? xs.length).map(([k, v]) => [k, structuredClone(v)])) as Map<string, T>; },
    async delete(keys: string | string[]) { const ks = typeof keys === 'string' ? [keys] : keys; if (ks.length > 128) throw new Error(`delete of ${ks.length} keys`); deletes.push(ks.length); for (const k of ks) m.delete(k); }
  };
}
const DAY = '2026-12-04', NOW = `${DAY}T12:00:00.000Z`;
let s: ReturnType<typeof doStorage>;
const op = (o: RegistryOp) => registryOp(s as never, o) as Promise<Record<string, unknown>>;
let n = 0;
const post = (gid: string, o: Partial<Extract<RegistryOp, { op: 'post' }>> = {}) => op({ op: 'post', gid, hash: `h-${gid}`, name: `Grower ${gid}`, rid: `r${String(++n).padStart(12, '0')}`, key: 'k1', genus: 'Copiapoa', draft: `d${n}`, hold: null, photo: false, day: DAY, ip: `198.51.100.${n % 250}`, net: null, now: NOW, perAddress: 100_000, ...o }) as Promise<{ ok: boolean; rid: string; state: string; why?: string }>;
const act = (a: string, o: { rid?: string; gid?: string; reason?: string; now?: string } = {}) => op({ op: 'act', act: a as never, now: NOW, ...o });
beforeEach(() => { s = doStorage(); n = 0; });

describe('1. the sweep in batches (79.6)', () => {
  it('300 stale keys go in calls of 128 at most, and the post it rides on is posted', async () => {
    for (let i = 0; i < 300; i++) s.m.set(`ng:203.0.113.${i}:2026-12-01`, 1);
    s.m.set('ng:203.0.113.1:2026-12-04', 1); // today's: kept
    const a = await post('g1');
    expect(a.ok).toBe(true);
    expect(Math.max(...s.deletes)).toBeLessThanOrEqual(128);
    expect([...s.m.keys()].filter((k) => k.startsWith('ng:203.0.113.'))).toEqual(['ng:203.0.113.1:2026-12-04']);
    expect(s.m.get('sweepFail')).toBeUndefined();
  });
  it('a sweep that fails is kept for the desk and never fails the post; the next day tries again', async () => {
    s.m.set('ng:203.0.113.9:2026-12-01', 1);
    const del = s.delete.bind(s);
    s.delete = async () => { throw new Error('storage refused'); };
    const a = await post('g1');
    expect(a.ok).toBe(true);
    expect(s.m.get('sweepFail')).toEqual({ day: DAY, error: 'storage refused' });
    expect(((await op({ op: 'desk', day: DAY })) as { sweepFail: unknown }).sweepFail).toEqual({ day: DAY, error: 'storage refused' });
    s.delete = del;
    await post('g2', { day: '2026-12-05', now: '2026-12-05T08:00:00.000Z' });
    expect(s.m.has('ng:203.0.113.9:2026-12-01')).toBe(false);
    expect(s.m.get('sweepFail')).toBeUndefined();
  });
});

describe('2. a genus\'s live reports from its own keys (79.3)', () => {
  it('counted by species; a report taken down is not; the whole table is listed once, for older reports, and never again', async () => {
    // A report posted before the round: no genus.
    s.m.set('r:rolder0000001', { rid: 'rolder0000001', gid: 'gold', key: 'k3', draft: 'd', state: 'live', photo: null, reason: null, flags: [], flagsOther: 0, hidden: false, posted: NOW, updated: null, held: null });
    const a = await post('g1', { key: 'k1' }); await act('accept', { rid: a.rid });
    const b = await post('g1', { key: 'k2' }); // live at once: the grower is accepted
    const c = await post('g1', { key: 'k2' }); await act('take-down', { rid: c.rid, reason: 'selling something' });
    const other = await post('g2', { key: 'k9', genus: 'Lithops' }); await act('accept', { rid: other.rid });
    expect(b.state).toBe('live');
    const first = (await op({ op: 'genus-live', genus: 'Copiapoa', keys: ['k1', 'k2', 'k3'] })) as { byKey: Record<string, number> };
    expect(first.byKey).toEqual({ k1: 1, k2: 1, k3: 1 });
    s.lists.length = 0;
    const again = (await op({ op: 'genus-live', genus: 'Copiapoa', keys: ['k1', 'k2'] })) as { byKey: Record<string, number> };
    expect(again.byKey).toEqual({ k1: 1, k2: 1 });
    expect(s.lists).toEqual(['gk:Copiapoa:']);
    expect((await op({ op: 'genus-live', genus: 'Lithops', keys: ['k9'] })).byKey).toEqual({ k9: 1 });
  });
});

describe('3. the desk\'s log (79.3)', () => {
  it('the newest 200, newest first, read as 200', async () => {
    for (let i = 0; i < 260; i++) s.m.set(`log:2026-12-0${1 + (i % 3)}T10:${String(i % 60).padStart(2, '0')}:00.000Z-${String(i).padStart(3, '0')}`, { at: 'x', act: `a${i}` } satisfies LogEntry);
    s.lists.length = 0;
    const d = (await op({ op: 'desk', day: DAY })) as { log: LogEntry[] };
    expect(d.log).toHaveLength(200);
    const keys = [...s.m.keys()].filter((k) => k.startsWith('log:')).sort().reverse();
    expect(d.log[0]).toEqual(s.m.get(keys[0]));
    expect(s.lists).toContain('log: reverse limit 200');
    expect(s.lists).not.toContain('log:');
  });
});

describe('4. the registry copied out (79.7)', () => {
  it('its rows once a UTC day; the newest acts with their keys', async () => {
    const a = await post('g1'); await act('accept', { rid: a.rid });
    const e = (await op({ op: 'export-due', day: DAY })) as { rows: Record<string, unknown> | null };
    expect(Object.keys(e.rows!)).toEqual(expect.arrayContaining(['g:g1', `r:${a.rid}`, `gr:g1:${a.rid}`]));
    expect(Object.keys(e.rows!).some((k) => k.startsWith('log:'))).toBe(true);
    expect(((await op({ op: 'export-due', day: DAY })) as { rows: unknown }).rows).toBeNull();
    expect(((await op({ op: 'export-due', day: '2026-12-05' })) as { rows: unknown }).rows).not.toBeNull();
    const l = (await op({ op: 'log-newest', n: 5 })) as { entries: Array<{ key: string; entry: LogEntry }> };
    expect(l.entries[0].entry).toMatchObject({ act: 'accept', rid: a.rid });
    expect(l.entries[0].key).toMatch(/^log:2026-12-04T12:00:00\.000Z-\d{3}$/);
  });
});

describe('5. the deploy says the versions a rollback must not cross (79.2)', () => {
  it('the three numbers read from the tree; a raise said as not safe to roll back', async () => {
    const { versionsOf, compare } = await import('../../scripts/deploy-versions.mjs');
    const v = versionsOf('.') as Record<'DB_V' | 'FOLD_RULES' | 'BACKUP_V', number>;
    expect(Object.keys(v)).toEqual(['DB_V', 'FOLD_RULES', 'BACKUP_V']);
    for (const k of Object.keys(v)) expect(Number.isInteger(v[k as keyof typeof v])).toBe(true);
    expect(compare({ ...v }, v).raised).toEqual([]);
    const up = compare({ ...v, DB_V: v.DB_V - 1 }, v);
    expect(up.raised).toEqual(['DB_V']);
    expect(up.lines.at(-1)).toMatch(/raises DB_V: a rollback to the build before it is not safe; fix forward/);
    expect(compare(null, v).lines[0]).toMatch(/not known here/);
  });
});
