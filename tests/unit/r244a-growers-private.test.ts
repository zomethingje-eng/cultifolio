/**
 * r244a: the growers' private side (round 244; the second review's private-side findings, verified 9 December 2026).
 *
 * 1. A report the editor sent back as "a slip, please correct", posted again under its draft with its photograph kept,
 *    replaces it at the same address, waits to be read, and keeps the photograph.
 * 2. A new name the editor refused is not held again by the grower's next post, which carries the device's name; a name
 *    chosen anew is. The grower's own list says the name the server holds, the one waiting and the one refused.
 * 4. A report moved to a species of another genus is counted in that genus, after the genus's list was first made.
 * 7. A post written to the registry and its document answers 200 though a species card could not be redrawn.
 *
 * On 3d019d84: 1 FAILED ("no-photo", and a new address); 2 FAILED (the refused name held again, a second "rename-held"
 * line in the log); 4 FAILED (the moved report not in its new genus's count); 7 FAILED (the post threw after the report
 * was written, a 500 to the grower).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { registryOp, SLIP, type RegistryOp, type Grower, type LogEntry } from '$lib/server/growers-do';
import { deriveGrowerKeys, newGrowerKey } from '$lib/growers/key';
import type { Report } from '$lib/growers/report';

vi.mock('$lib/server/growers-species', async () => {
  const { matcher } = await import('$lib/growers/match');
  const list = [{ key: 'k339841' as const, slug: 'welwitschia-mirabilis', name: 'Welwitschia mirabilis' }];
  return { speciesMatch: async (_p: unknown, _f: unknown, s: { key: string; name: string }) => matcher(list)(s), pagesOfKeys: async (_p: unknown, _f: unknown, keys: string[]) => list.filter((e) => keys.includes(e.key)) };
});
const { handlePost } = await import('$lib/server/growers');

function store() {
  const m = new Map<string, unknown>();
  return {
    m,
    async get<T>(keys: string[]) { const out = new Map<string, T>(); for (const k of keys) if (m.has(k)) out.set(k, structuredClone(m.get(k)) as T); return out; },
    async put(e: Record<string, unknown>) { for (const [k, v] of Object.entries(e)) m.set(k, structuredClone(v)); },
    async list<T>(o: { prefix?: string } = {}) { return new Map([...m].filter(([k]) => k.startsWith(o.prefix ?? '')).sort(([a], [b]) => (a < b ? -1 : 1))) as Map<string, T>; },
    async delete(keys: string | string[]) { for (const k of typeof keys === 'string' ? [keys] : keys) m.delete(k); }
  };
}
const NOW = '2026-12-09T12:00:00.000Z';
const DAY = '2026-12-09';
let s: ReturnType<typeof store>;
let n = 0;
const op = (o: RegistryOp) => registryOp(s as never, o) as Promise<Record<string, unknown>>;
const post = (o: Partial<Extract<RegistryOp, { op: 'post' }>> = {}) => op({ op: 'post', gid: 'g1', hash: 'h-g1', name: 'Grower A', rid: `r${String(++n).padStart(12, '0')}`, key: 'k1', genus: 'Aloe', draft: `d${n}`, hold: null, photo: false, day: DAY, ip: `198.51.100.${n}`, net: null, now: NOW, perAddress: 100_000, ...o });
const act = (a: string, o: { rid?: string; gid?: string; reason?: string } = {}) => op({ op: 'act', act: a as never, now: NOW, ...o });
const log = () => [...s.m].filter(([k]) => k.startsWith('log:')).map(([, v]) => v as LogEntry);
beforeEach(() => { s = store(); n = 0; });

describe('1. a slip corrected', () => {
  it('replaces it at the same address, waits, and keeps its photograph', async () => {
    const a = await post({ photo: true });
    await act('accept', { rid: a.rid as string });
    await act('take-down', { rid: a.rid as string, reason: SLIP });
    const again = await post({ draft: 'd1', photo: false, keepPhoto: true });
    expect(again).toMatchObject({ ok: true, rid: a.rid, state: 'waiting', replaced: true, photoGone: false });
    expect(again.photo).not.toBeNull();
  });
});

describe('2. a refused name', () => {
  it('is not held again by the next post; a name chosen anew is', async () => {
    await act('accept', { rid: (await post()).rid as string });
    await post({ name: 'Grower B' });
    expect(((await s.get<Grower>(['g:g1'])).get('g:g1')!).pending).toBe('Grower B');
    await act('name-refuse', { gid: 'g1' });
    await post({ name: 'Grower B' });
    const g = (await s.get<Grower>(['g:g1'])).get('g:g1')!;
    expect(g.pending ?? null).toBeNull();
    expect(log().filter((l) => l.act === 'rename-held')).toHaveLength(1);
    const mine = await op({ op: 'mine', gid: 'g1', hash: 'h-g1' });
    expect(mine.grower).toMatchObject({ name: 'Grower A', pending: null, refused: 'Grower B' });
    await post({ name: 'Grower C' });
    expect(((await s.get<Grower>(['g:g1'])).get('g:g1')!).pending).toBe('Grower C');
  });
});

describe('4. a report moved to another genus', () => {
  it('is counted in its new genus, after the genus list was first made', async () => {
    await op({ op: 'genus-live', genus: 'Haworthia' } as never); // the older reports' list made, before this report
    const a = await post({ key: 'kA', genus: 'Aloe' });
    await act('accept', { rid: a.rid as string });
    await post({ draft: 'd1', key: 'kH', genus: 'Haworthia' });
    const h = (await op({ op: 'genus-live', genus: 'Haworthia' } as never)) as { byKey: Record<string, number> };
    expect(h.byKey.kH).toBe(1);
    const al = (await op({ op: 'genus-live', genus: 'Aloe' } as never)) as { byKey: Record<string, number> };
    expect(al.byKey.kA).toBeUndefined();
  });
});

describe('7. a post written, its species card not redrawn', () => {
  it('answers 200, the report posted', async () => {
    const objects = new Map<string, ReturnType<typeof store>>();
    const obj = (name: string) => objects.get(name) ?? objects.set(name, store()).get(name)!;
    const files = new Map<string, string>();
    const r2 = { async put(k: string, b: unknown) { files.set(k, String(b)); }, async get(k: string) { const b = files.get(k); return b ? { json: async () => JSON.parse(b) } : null; }, async delete() {} };
    const COUNTERS = { idFromName: (x: string) => x, get: (x: string) => ({ growers: (o: RegistryOp) => registryOp(obj(x) as never, o), species: () => { throw new Error('the species object did not answer'); } }) };
    const sha = async (t: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');
    const platform = { env: { COUNTERS, STORE: r2, EDITOR_KEY_HASH: await sha('DESK-NTEST-KEYAA-BBBBB-CCCCC-DDDDD-EEEEE') } } as never;
    const k = await deriveGrowerKeys(newGrowerKey());
    const report: Report = { format: 1, draft: 'dbppppppppp', kind: 'growing', basis: 'record', subject: 'plant', species: { key: 'k339841', name: 'Welwitschia mirabilis' }, written: '2026-12-09', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive', ageMonths: 30 }, licence: 'CC-BY-4.0', words: 'Pure pumice, watered often.' };
    const errs = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await handlePost(platform, fetch, () => '203.0.113.9', new TextEncoder().encode(JSON.stringify({ gid: k.id, token: k.token, name: 'J. Grower', report })));
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ ok: true, state: 'waiting' });
    expect(errs).toHaveBeenCalled();
    errs.mockRestore();
  });
});
