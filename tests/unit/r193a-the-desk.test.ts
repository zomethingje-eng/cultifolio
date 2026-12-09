/**
 * r193a: the editor's desk and the growers' store at scale (round 193; the review hand-off's 65.6, 65.13, 65.14, 65.25).
 *
 * 1. The desk a page at a time: 5,000 reports waiting list as 50 with their whole count, the second page the next 50.
 *    A store that refuses more than 128 keys a call, as a Durable Object does, is never asked for more.
 * 2. Take down all of a grower's: every report waiting or live goes down for one reason, in one line of the log with how
 *    many, and their cards go from the species pages.
 * 3. The ceiling counts the reports waiting, held or live: a withdrawal or a take-down gives a place back, a restore takes
 *    one. A grower with none accepted has three waiting at most (a change of one is not another); past the queue's
 *    figure a post that would wait is refused, and an accepted grower's report, live at once, is not.
 * 4. A report taken down and posted again under its draft waits to be read, even from an accepted grower.
 * 5. An accepted grower's new name waits for the editor; a grower not yet accepted renames at once.
 * 6. Since you last looked: what went live or changed since the editor marked it read, and the renames since; marking it
 *    read empties it and is in the log.
 * 7. Each grower's reports are read from their own keys; reports posted before the index are found once it is built.
 * 8. A grower's accepted photographs are counted, for the desk's offer to trust the next.
 * 9. New growers counted by an IPv4 address's /24, as by an IPv6 /48.
 * 10. The hold: the forms 65.25 names are held as web addresses; plant numbers and temperature steps are not phone numbers.
 * 11. "a slip, please correct" is a reason in the server's list, the desk's and the posting terms', the same list.
 *
 * On 91563a7 + e231f7e: 1 FAILED (every waiting report in one list); 2 FAILED (no such act); 3 FAILED (the total counted
 * every report ever taken and never came down; no cap on a new grower's queue); 4 FAILED (live at once under a new
 * address); 5 FAILED (renamed at once); 6 FAILED (no such list); 7 FAILED (every grower's list read the whole table); 8
 * FAILED (not counted); 9 FAILED (no network for IPv4); 10 FAILED ("bit.ly/3xYz" passed, "2026-0012 2026-0013" held as
 * a phone number); 11 FAILED (no such reason).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { registryOp, growerReports, DOWN_REASONS, SLIP, type RegistryOp, type ReportIndex, type Grower, type LogEntry } from '$lib/server/growers-do';
import { GROWER_REPORTS_MAX, NEW_GROWER_WAITING, WAITING_MAX, DESK_PAGE } from '$lib/growers/limits';

vi.mock('$lib/server/growers-species', async () => ({ speciesMatch: async () => ({ page: null }), pagesOfKeys: async () => [] }));
const { holdReason, growersNet } = await import('$lib/server/growers');

/** A store as a Durable Object's: more than 128 keys in one get or put is refused. */
function doStorage() {
  const m = new Map<string, unknown>();
  const most = { get: 0, put: 0 };
  return {
    m, most,
    async get<T>(keys: string[]) { if (keys.length > 128) throw new Error(`get of ${keys.length} keys`); most.get = Math.max(most.get, keys.length); const out = new Map<string, T>(); for (const k of keys) if (m.has(k)) out.set(k, structuredClone(m.get(k)) as T); return out; },
    async put(e: Record<string, unknown>) { const n = Object.keys(e).length; if (n > 128) throw new Error(`put of ${n} keys`); most.put = Math.max(most.put, n); for (const [k, v] of Object.entries(e)) m.set(k, structuredClone(v)); },
    async list<T>(o: { prefix?: string; start?: string; reverse?: boolean; limit?: number } = {}) { const xs = [...m].filter(([k]) => k.startsWith(o.prefix ?? '') && (!o.start || k >= o.start)).sort(([a], [b]) => (a < b ? -1 : 1)); if (o.reverse) xs.reverse(); return new Map(xs.slice(0, o.limit ?? xs.length).map(([k, v]) => [k, structuredClone(v)])) as Map<string, T>; },
    async delete(keys: string | string[]) { for (const k of typeof keys === 'string' ? [keys] : keys) m.delete(k); }
  };
}
const NOW = '2026-12-04T12:00:00.000Z';
const LATER = '2026-12-04T13:00:00.000Z';
const DAY = '2026-12-04';

let s: ReturnType<typeof doStorage>;
const op = (o: RegistryOp) => registryOp(s as never, o) as Promise<Record<string, unknown>>;
let n = 0;
const post = (gid: string, o: Partial<Extract<RegistryOp, { op: 'post' }>> = {}) => op({ op: 'post', gid, hash: `h-${gid}`, name: `Grower ${gid}`, rid: `r${String(++n).padStart(12, '0')}`, key: 'k1', draft: `d${n}`, hold: null, photo: false, day: DAY, ip: `198.51.100.${n % 250}`, net: null, now: NOW, perAddress: 100_000, ...o }) as Promise<{ ok: boolean; rid: string; state: string; why?: string }>;
const act = (a: string, o: { rid?: string; gid?: string; reason?: string; now?: string } = {}) => op({ op: 'act', act: a as never, now: NOW, ...o });
type Paged = { page: number; pages: number; total: number };
const desk = async (o: { wpage?: number; spage?: number } = {}) => (await op({ op: 'desk', day: DAY, ...o })) as unknown as { waiting: ReportIndex[]; waitingPage: Paged; since: ReportIndex[]; sincePage: Paged; renames: LogEntry[]; names: Array<{ id: string; pending: string }>; log: LogEntry[]; rowGrowers: Array<{ id: string; photosOk: number }> };
const grower = async (gid: string) => (await s.get<Grower>([`g:${gid}`])).get(`g:${gid}`)!;
const report = async (rid: string) => (await s.get<ReportIndex>([`r:${rid}`])).get(`r:${rid}`)!;
/** An accepted grower: one report posted and accepted. */
async function accepted(gid: string) { const a = await post(gid); await act('accept', { rid: a.rid }); return a; }
beforeEach(() => { s = doStorage(); n = 0; });

describe('1. the desk a page at a time', () => {
  it('5,000 waiting list as 50 with their count; no call asks for more than 128 keys', async () => {
    const rows: Record<string, unknown> = {};
    for (let i = 0; i < 5000; i++) {
      const rid = `r${String(i).padStart(12, '0')}`, gid = `g${String(i).padStart(26, '0')}`;
      rows[`r:${rid}`] = { rid, gid, key: 'k1', draft: `d${i}`, state: 'waiting', photo: null, reason: null, flags: [], flagsOther: 0, hidden: false, posted: NOW, updated: null, held: null } satisfies ReportIndex;
      rows[`g:${gid}`] = { hash: 'h', name: `G${i}`, first: DAY, state: 'new', trustPhotos: false, recognised: null, accepted: false } satisfies Grower;
    }
    for (const [k, v] of Object.entries(rows)) s.m.set(k, v);
    const d = await desk();
    expect(d.waiting).toHaveLength(DESK_PAGE);
    expect(d.waitingPage).toEqual({ page: 1, pages: 100, total: 5000 });
    expect(d.rowGrowers).toHaveLength(DESK_PAGE); // the documents and growers for this page alone
    const d2 = await desk({ wpage: 2 });
    expect(d2.waiting[0].rid).toBe(d.waiting.at(-1)!.rid.replace(/\d+$/, (x) => String(Number(x) + 1).padStart(12, '0')));
    expect((await desk({ wpage: 999 })).waitingPage.page).toBe(100);
    // a post on this store builds the counts and the grower index from 5,000 rows without a call over 128 keys; a new
    // grower's would wait, and 5,000 waiting is past the queue's figure; an accepted grower's is live at once
    expect(await post('gnew')).toMatchObject({ ok: false, why: 'queue' });
    expect(s.m.get('wq')).toBe(5000);
    s.m.set('g:gacc', { hash: 'h-gacc', name: 'Acc', first: DAY, state: 'accepted', trustPhotos: false, recognised: null, accepted: true });
    expect((await post('gacc')).state).toBe('live');
    expect(s.most.put).toBeLessThanOrEqual(128);
  });
});

describe('2. take down all of a grower\'s', () => {
  it('every report waiting or live, one reason, one line of the log with how many, the cards gone', async () => {
    await accepted('g1');
    await post('g1'); await post('g1');
    await post('g2');
    expect(await act('take-down-all', { gid: 'g1', reason: 'I dislike it' })).toMatchObject({ ok: false });
    const a = (await act('take-down-all', { gid: 'g1', reason: 'selling something' })) as { ok: boolean; n: number; views: Array<{ show: boolean }> };
    expect(a).toMatchObject({ ok: true, n: 3 });
    expect(a.views.filter((v) => !v.show)).toHaveLength(3);
    expect((await growerReports(s as never, 'g1')).map((r) => [r.state, r.reason])).toEqual(Array(3).fill(['down', 'selling something']));
    expect((await growerReports(s as never, 'g2'))[0].state).toBe('waiting');
    expect((await desk()).log.find((l) => l.act === 'take-down-all')).toMatchObject({ gid: 'g1', reason: 'selling something', n: 3 });
  });
});

describe('3. the ceiling and the queue', () => {
  it('counts the reports waiting, held or live: a withdrawal or a take-down gives a place back', async () => {
    const a = await accepted('g1');
    const b = await post('g1');
    expect(s.m.get('lt')).toBe(2);
    s.m.set('lt', GROWER_REPORTS_MAX);
    expect(await post('g1')).toMatchObject({ ok: false, why: 'total' });
    await op({ op: 'withdraw', gid: 'g1', hash: 'h-g1', rid: b.rid, now: NOW });
    expect(s.m.get('lt')).toBe(GROWER_REPORTS_MAX - 1);
    expect((await post('g1')).ok).toBe(true);
    await act('take-down', { rid: a.rid, reason: 'abusive' });
    expect(s.m.get('lt')).toBe(GROWER_REPORTS_MAX - 1);
    await act('restore', { rid: a.rid });
    expect(s.m.get('lt')).toBe(GROWER_REPORTS_MAX);
  });
  it('a grower with none accepted has three waiting at most; a change of one of them is not another', async () => {
    const first = await post('g1');
    for (let i = 1; i < NEW_GROWER_WAITING; i++) expect((await post('g1')).state).toBe('waiting');
    expect(await post('g1')).toMatchObject({ ok: false, why: 'first-wait' });
    expect((await post('g1', { draft: 'd1' })).rid).toBe(first.rid); // a change of the first
    await act('accept', { rid: first.rid });
    expect((await post('g1')).state).toBe('live');
  });
  it('past the queue\'s figure a post that would wait is refused; an accepted grower\'s, live at once, is not', async () => {
    await accepted('g1');
    s.m.set('wq', WAITING_MAX);
    expect(await post('g9')).toMatchObject({ ok: false, why: 'queue' });
    expect(await post('g1', { hold: 'a web address' })).toMatchObject({ ok: false, why: 'queue' });
    expect((await post('g1')).state).toBe('live');
  });
});

describe('4. a report taken down, posted again', () => {
  it('waits to be read, even from an accepted grower', async () => {
    const a = await accepted('g1');
    await act('take-down', { rid: a.rid, reason: 'not about this plant' });
    const again = await post('g1', { draft: 'd1' });
    expect(again).toMatchObject({ ok: true, state: 'waiting' });
    expect(again.rid).not.toBe(a.rid); // taken down for another reason: a new report
    expect((await desk()).waiting.map((r) => r.rid)).toContain(again.rid);
  });
  it('a slip sent back and corrected replaces it at the same address and waits (round 244: it was a new report)', async () => {
    const a = await accepted('g1');
    await act('take-down', { rid: a.rid, reason: SLIP });
    const again = await post('g1', { draft: 'd1' });
    expect(again).toMatchObject({ ok: true, state: 'waiting', rid: a.rid, replaced: true });
    expect((await desk()).waiting.map((r) => r.rid)).toContain(a.rid);
  });
});

describe('5. names', () => {
  it('an accepted grower\'s new name waits; one not yet accepted renames at once', async () => {
    await accepted('g1');
    expect(await op({ op: 'rename', gid: 'g1', hash: 'h-g1', name: 'Dr Expert', now: NOW })).toMatchObject({ ok: true, held: true });
    expect(await grower('g1')).toMatchObject({ name: 'Grower g1', pending: 'Dr Expert' });
    expect((await desk()).names.map((g) => g.id)).toEqual(['g1']);
    await post('g2');
    expect(await op({ op: 'rename', gid: 'g2', hash: 'h-g2', name: 'Bo', now: NOW })).toMatchObject({ ok: true, held: false });
  });
});

describe('6. since you last looked', () => {
  it('what went live or changed since it was marked read, and the renames; marking it read is logged', async () => {
    const a = await accepted('g1');
    await post('g2'); await op({ op: 'rename', gid: 'g2', hash: 'h-g2', name: 'Bo', now: NOW });
    let d = await desk();
    expect(d.since.map((r) => r.rid)).toEqual([a.rid]);
    expect(d.renames.map((l) => [l.from, l.to])).toEqual([['Grower g2', 'Bo']]);
    expect(await op({ op: 'desk-seen', now: NOW })).toMatchObject({ ok: true });
    d = await desk();
    expect([d.since, d.renames]).toEqual([[], []]);
    expect(d.log.some((l) => l.act === 'seen')).toBe(true);
    await post('g1', { draft: 'd1', now: LATER }); // an accepted grower's change: live at once, unread
    d = await desk();
    expect(d.since.map((r) => [r.rid, r.updated])).toEqual([[a.rid, LATER]]);
  });
});

describe('7. each grower\'s reports from their own keys', () => {
  it('reports written before the index are found once it is built; a new one is indexed as it is posted', async () => {
    s.m.set('r:rold000000001', { rid: 'rold000000001', gid: 'g1', key: 'k1', draft: 'dold', state: 'live', photo: null, reason: null, flags: [], flagsOther: 0, hidden: false, posted: NOW, updated: null, held: null });
    s.m.set('g:g1', { hash: 'h-g1', name: 'Old', first: DAY, state: 'accepted', trustPhotos: false, recognised: null, accepted: true });
    expect((await op({ op: 'mine', gid: 'g1', hash: 'h-g1' })) as { reports: ReportIndex[] }).toMatchObject({ reports: [{ rid: 'rold000000001' }] });
    const b = await post('g1');
    expect(s.m.has(`gr:g1:${b.rid}`)).toBe(true);
    expect(((await op({ op: 'grower', gid: 'g1' })) as { reports: unknown[] }).reports).toHaveLength(2);
  });
});

describe('8. a grower\'s accepted photographs are counted', () => {
  it('each photograph accepted adds one, for the offer to trust the next', async () => {
    const a = await accepted('g1');
    for (let i = 0; i < 3; i++) { const p = await post('g1', { photo: true }); await act('photo-accept', { rid: p.rid }); }
    expect((await grower('g1')).photosOk).toBe(3);
    expect((await grower('g1')).trustPhotos).toBe(false); // the editor decides
    expect(a.ok).toBe(true);
  });
});

describe('9. new growers by network', () => {
  it('an IPv4 address by its /24, an IPv6 one by its /48', () => {
    expect(growersNet('198.51.100.77')).toBe('198.51.100.0/24');
    expect(growersNet('2001:db8:1:2::/64')).toBe('2001:db8:1::/48');
  });
});

describe('10. the hold', () => {
  it('holds the web addresses 65.25 names, and not plant numbers or temperature steps', () => {
    for (const t of ['seed from bit.ly/3xYz', 'buy at cactus-seeds.ru', 'telegram t.me/seedsale', 'see example.eu or example.es']) expect(holdReason(t), t).toBe('a web address');
    expect(holdReason('plants 2026-0012 2026-0013 came through')).toBeNull();
    expect(holdReason('kept at 5 10 15 20 25 30 35 40 45 C steps')).toBeNull();
    for (const t of ['e.g. a pot of 3.5 cm', 'dry all winter.Then water', 'Copiapoa cinerea var. columna-alba']) expect(holdReason(t), t).toBeNull();
    for (const t of ['call +44 20 7946 0958', 'ring 07946095812', 'phone (020) 7946 0958', 'at 412-555-0199']) expect(holdReason(t), t).toBe('a phone number');
    expect(holdReason('write to ana@example.org')).toBe('an email address');
  });
});

describe('11. a slip, please correct', () => {
  it('one list of reasons: the server\'s, the desk\'s and the posting terms\'', () => {
    expect(DOWN_REASONS).toContain(SLIP);
    const listIn = (p: string) => JSON.parse(/const REASONS = (\[[^\]]+\])/.exec(readFileSync(p, 'utf8'))![1].replace(/'/g, '"')) as string[];
    expect(listIn('src/routes/desk/+page.svelte')).toEqual([...DOWN_REASONS]);
    expect(listIn('src/routes/about/posting/+page.svelte')).toEqual([...DOWN_REASONS]);
  });
});
