/**
 * Round 169 (the review hand-off's round 61; docs/REVIEW-ROUND-169.md): what a stranger could abuse on the growers' server.
 *
 * - The photograph check ends on every file: the exact 24-byte WebP whose chunk length read as -8, and one whose length
 *   ran backward, are refused at once. A JPEG needs a frame header and a scan before its end marker and nothing after it;
 *   a WebP's chunks must fit the file; over 1,600 px on the long edge is refused.
 * - The desk: a withdrawn or taken-down report is not in Waiting, and Accept on one is refused; Restore only from down.
 * - The desk's key: only a generated key opens it; a sixth wrong key in an hour from one address is refused, whatever it
 *   is, and every wrong one is counted for the owner.
 * - A rename is logged with both names; a rename to another accepted grower's name (after NFKC and case folding) is held
 *   (since round 193 an accepted grower's every new name is: the second test moved there);
 *   names with format characters are refused; the species' name as written is read for the hold.
 * - A flag's reason is kept with the report and shown first where it is about a person or abusive.
 * - A flag or a Helpful press sweeps the old address rows, not a post alone.
 * - The counter class's midnight sweep never runs in a growers' object: a registry and a species object filled with rows
 *   keep every row through a tick.
 * - The growers' bucket is counted by its /48 and its /24.
 *
 * On fb53d01: FAILED (the 24-byte WebP never returned; the rest as each line says).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { photoCheck } from '$lib/growers/photo';
import { registryOp, speciesOp, nameFold, DESK_FAILS_PER_HOUR, FLAGS_KEPT, type RegistryOp, type SpeciesOp, type ReportIndex, type Grower, type LogEntry } from '$lib/server/growers-do';
import { newDeskKey, parseDeskKey, deskKeyHash } from '$lib/growers/desk-key';
import { nameProblem } from '$lib/growers/key';
import { windowNetwork } from '$lib/server/sync';
import { Counters } from '$lib/server/counters';
import { pagedStorage } from './helpers/r61s-fake';
import { deriveGrowerKeys, newGrowerKey } from '$lib/growers/key';
import type { Report } from '$lib/growers/report';

// Round 172: the growers' code finds a species through the lookups (growers-species), here over a small list by the same rule.
vi.mock('$lib/server/growers-species', async () => {
  const { matcher } = await import('$lib/growers/match');
  const list = [{ key: 'k339841' as const, slug: 'welwitschia-mirabilis', name: 'Welwitschia mirabilis' }];
  return { speciesMatch: async (_p: unknown, _f: unknown, s: { key: string; name: string }) => matcher(list)(s), pagesOfKeys: async (_p: unknown, _f: unknown, keys: string[]) => list.filter((e) => keys.includes(e.key)) };
});
const { handlePost, editorOk } = await import('$lib/server/growers');
const { POST: deskPOST } = await import('../../src/routes/api/growers/desk/+server');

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
const enc = new TextEncoder();
const NOW = '2026-12-03T12:00:00.000Z';
const DAY = '2026-12-03';

describe('the photograph check ends, and reads what it passes', () => {
  const riff = (body: number[], size = body.length + 4) => new Uint8Array([...enc.encode('RIFF'), size & 255, (size >> 8) & 255, (size >> 16) & 255, size >>> 24, ...enc.encode('WEBP'), ...body]);
  const timed = (b: Uint8Array) => { const t = performance.now(); const r = photoCheck(b); return { r, ms: performance.now() - t }; };

  it('the exact 24-byte WebP (a chunk length of F8 FF FF FF, -8 read signed) is refused at once, its RIFF length true or not', () => {
    for (const size of [16, 0]) {
      const b = riff([...enc.encode('VP8 '), 0xf8, 0xff, 0xff, 0xff, 0, 0, 0, 0], size);
      expect(b.length).toBe(24);
      const { r, ms } = timed(b);
      expect(r.ok).toBe(false);
      expect(ms).toBeLessThan(50);
    }
  });
  it('a chunk length that runs backward, or past the file with an EXIF chunk behind it, is refused at once', () => {
    const back = riff([...enc.encode('VP8X'), 0xf0, 0xff, 0xff, 0xff, ...new Array(10).fill(0)]);
    expect(timed(back).r.ok).toBe(false);
    const past = riff([...enc.encode('JUNK'), 200, 0, 0, 0, 1, 2, ...enc.encode('EXIF'), 2, 0, 0, 0, 0, 0]);
    expect(photoCheck(past).ok).toBe(false);
  });
  it('a WebP: its size read from VP8, VP8L or VP8X; over 1,600 px refused', () => {
    const chunk = (id: string, body: number[]) => [...enc.encode(id), body.length & 255, body.length >> 8, 0, 0, ...body, ...(body.length & 1 ? [0] : [])];
    const vp8 = (w: number, h: number) => chunk('VP8 ', [0, 0, 0, 0x9d, 0x01, 0x2a, w & 255, w >> 8, h & 255, h >> 8]);
    expect(photoCheck(riff(vp8(1600, 900)))).toEqual({ ok: true, type: 'image/webp', width: 1600, height: 900 });
    expect(photoCheck(riff(vp8(1601, 900)))).toMatchObject({ ok: false, why: expect.stringContaining('1601') });
    const bits = (1199 & 0x3fff) | ((799 & 0x3fff) << 14);
    expect(photoCheck(riff(chunk('VP8L', [0x2f, bits & 255, (bits >> 8) & 255, (bits >> 16) & 255, bits >>> 24])))).toEqual({ ok: true, type: 'image/webp', width: 1200, height: 800 });
    const x = (w: number, h: number) => chunk('VP8X', [0, 0, 0, 0, (w - 1) & 255, ((w - 1) >> 8) & 255, 0, (h - 1) & 255, ((h - 1) >> 8) & 255, 0]);
    expect(photoCheck(riff([...x(4000, 3000), ...vp8(10, 10)]))).toMatchObject({ ok: false });
  });
  it('a JPEG: the end marker before any scan, a scan with no frame header, bytes after the end, a segment past the file, over 1,600 px', () => {
    const seg = (m: number, body: number[]) => [0xff, m, 0, body.length + 2, ...body];
    const sof = (w: number, h: number) => seg(0xc0, [8, h >> 8, h & 255, w >> 8, w & 255, 1, 1, 0x11, 0]);
    const scan = [0xff, 0xda, 0, 2];
    expect(photoCheck(new Uint8Array([0xff, 0xd8, 0xff, 0xd9, ...new Array(1000).fill(7)]))).toMatchObject({ ok: false, why: expect.stringContaining('no pixels') });
    expect(photoCheck(new Uint8Array([0xff, 0xd8, ...scan, 0xff, 0xd9]))).toMatchObject({ ok: false, why: expect.stringContaining('frame header') });
    expect(photoCheck(new Uint8Array([0xff, 0xd8, ...sof(10, 10), ...scan, 0xff, 0xd9, 1, 2, 3]))).toMatchObject({ ok: false, why: expect.stringContaining('end marker') });
    expect(photoCheck(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x40, 0, 1, 2]))).toMatchObject({ ok: false });
    expect(photoCheck(new Uint8Array([0xff, 0xd8, ...sof(900, 1600), ...scan, 9, 9, 0xff, 0xd9]))).toEqual({ ok: true, type: 'image/jpeg', width: 900, height: 1600 });
    expect(photoCheck(new Uint8Array([0xff, 0xd8, ...sof(2400, 1600), ...scan, 0xff, 0xd9]))).toMatchObject({ ok: false, why: expect.stringContaining('2400') });
  });
});

describe('the registry', () => {
  let s: ReturnType<typeof fakeStorage>;
  const op = (o: RegistryOp) => registryOp(s as never, o) as Promise<Record<string, unknown>>;
  let n = 0;
  const post = (gid: string, o: Partial<Extract<RegistryOp, { op: 'post' }>> = {}) => op({ op: 'post', gid, hash: `h-${gid}`, name: `Grower ${gid}`, rid: `r${++n}`, key: 'k1', draft: `d${n}`, hold: null, photo: false, day: DAY, ip: `198.51.100.${n}`, net: null, now: NOW, ...o });
  const act = (act: string, o: { rid?: string; gid?: string; reason?: string } = {}) => op({ op: 'act', act: act as never, now: NOW, ...o });
  const desk = async () => (await op({ op: 'desk', day: DAY })) as unknown as { waiting: ReportIndex[]; flagged: ReportIndex[]; names: Array<{ id: string; pending: string }>; growers: Array<{ id: string; sameName: boolean }>; wrongKeys: number; log: LogEntry[] };
  beforeEach(() => { s = fakeStorage(); n = 0; });

  it('a withdrawn report leaves Waiting and Accept on it is refused (on fb53d01 it was in Waiting, and Accept published it)', async () => {
    const a = (await post('g1', { photo: true })) as { rid: string };
    expect((await desk()).waiting.map((r) => r.rid)).toEqual([a.rid]);
    await op({ op: 'withdraw', gid: 'g1', hash: 'h-g1', rid: a.rid, now: NOW });
    expect((await desk()).waiting).toEqual([]);
    expect(await act('accept', { rid: a.rid })).toMatchObject({ ok: false, why: expect.stringContaining('withdrawn') });
    expect(await act('photo-accept', { rid: a.rid })).toMatchObject({ ok: false });
    expect(await act('restore', { rid: a.rid })).toMatchObject({ ok: false });
    expect(((await s.get<ReportIndex>([`r:${a.rid}`])).get(`r:${a.rid}`))!.state).toBe('withdrawn');
  });
  it('a report taken down leaves Waiting, Accept refuses, Restore brings it back; Restore on a live one refuses', async () => {
    const a = (await post('g1', { photo: true })) as { rid: string };
    expect(await act('take-down', { rid: a.rid, reason: 'abusive' })).toMatchObject({ ok: true });
    expect((await desk()).waiting).toEqual([]);
    expect(await act('accept', { rid: a.rid })).toMatchObject({ ok: false });
    expect(await act('restore', { rid: a.rid })).toMatchObject({ ok: true, report: { state: 'live' } });
    expect(await act('restore', { rid: a.rid })).toMatchObject({ ok: false });
    // live with its photograph waiting: in Waiting for the photograph alone
    expect((await desk()).waiting.map((r) => [r.rid, r.state, r.photo])).toEqual([[a.rid, 'live', 'waiting']]);
    expect(await act('photo-accept', { rid: a.rid })).toMatchObject({ ok: true });
  });

  it('a sixth wrong key in an hour from one address is refused whatever it is, and each wrong one is counted', async () => {
    const t = (ok: boolean, at = NOW, ip = '203.0.113.9') => op({ op: 'desk-try', ip, ok, now: at });
    for (let i = 0; i < DESK_FAILS_PER_HOUR; i++) expect(await t(false)).toMatchObject({ ok: false, why: 'key' });
    expect(await t(true)).toMatchObject({ ok: false, why: 'locked' }); // the right key, refused in the hour
    expect(await t(false)).toMatchObject({ ok: false, why: 'locked' });
    expect(await t(true, NOW, '203.0.113.10')).toEqual({ ok: true }); // another address
    expect(await t(true, '2026-12-03T13:00:01.000Z')).toEqual({ ok: true }); // past the hour
    expect((await desk()).wrongKeys).toBe(DESK_FAILS_PER_HOUR + 1);
  });
  it('the hour spans midnight UTC', async () => {
    for (let i = 0; i < DESK_FAILS_PER_HOUR; i++) await op({ op: 'desk-try', ip: '203.0.113.9', ok: false, now: '2026-12-03T23:50:00.000Z' });
    expect(await op({ op: 'desk-try', ip: '203.0.113.9', ok: true, now: '2026-12-04T00:10:00.000Z' })).toMatchObject({ why: 'locked' });
  });

  it('a rename is logged with both names; one that reads as another accepted grower\'s is held until the editor decides', async () => {
    const a = (await post('g1', { name: 'Ana Grower' })) as { rid: string };
    await act('accept', { rid: a.rid });
    await post('g2', { name: 'Bo' });
    expect(await op({ op: 'rename', gid: 'g2', hash: 'h-g2', name: 'Bo Plant', now: NOW })).toMatchObject({ ok: true, held: false });
    // full-width letters and another case read the same after NFKC and case folding
    expect(nameFold('ＡＮＡ  grower')).toBe(nameFold('Ana Grower'));
    expect(await op({ op: 'rename', gid: 'g2', hash: 'h-g2', name: 'ＡＮＡ grower', now: NOW })).toMatchObject({ ok: true, held: true });
    const g2 = (await s.get<Grower>(['g:g2'])).get('g:g2')!;
    expect([g2.name, g2.pending]).toEqual(['Bo Plant', 'ＡＮＡ grower']);
    const d = await desk();
    expect(d.names.map((g) => [g.id, g.pending])).toEqual([['g2', 'ＡＮＡ grower']]);
    expect(d.log.filter((l) => l.gid === 'g2').map((l) => [l.act, l.from, l.to])).toEqual([['rename-held', 'Bo Plant', 'ＡＮＡ grower'], ['rename', 'Bo', 'Bo Plant']]);
    expect(await act('name-refuse', { gid: 'g2' })).toMatchObject({ ok: true });
    expect((await s.get<Grower>(['g:g2'])).get('g:g2')!).toMatchObject({ name: 'Bo Plant', pending: null });
    expect(await act('name-refuse', { gid: 'g2' })).toMatchObject({ ok: false });
  });
  it('a post carrying a new name is logged and held as a rename is; a new grower under an accepted name is marked for the editor', async () => {
    const a = (await post('g1', { name: 'Ana Grower' })) as { rid: string };
    await act('accept', { rid: a.rid });
    await post('g1', { name: 'Ana G.' });
    // Round 193 (65.13): an accepted grower's new name waits for the editor, whatever it reads as; accepted, it is theirs.
    expect((await s.get<Grower>(['g:g1'])).get('g:g1')!).toMatchObject({ name: 'Ana Grower', pending: 'Ana G.' });
    expect(await act('name-accept', { gid: 'g1' })).toMatchObject({ ok: true });
    expect((await s.get<Grower>(['g:g1'])).get('g:g1')!.name).toBe('Ana G.');
    await post('g3', { name: 'ana g.' });
    const d = await desk();
    expect(d.growers.find((g) => g.id === 'g3')!.sameName).toBe(true);
    expect(d.growers.find((g) => g.id === 'g1')!.sameName).toBe(false);
    expect(d.log.find((l) => l.act === 'rename-held' && l.gid === 'g1')).toMatchObject({ from: 'Ana Grower', to: 'Ana G.' });
  });
  it('names with an invisible format character are refused', () => {
    for (const bad of ['Ana‮Grower', 'Ana​Grower', 'Ana⁦Gr', 'Ana⁠G']) expect(nameProblem(bad)).toMatch(/invisible/);
    expect(nameProblem('Ana Grower')).toBeNull();
    expect(nameProblem('Zoë Ölander-Ruiz')).toBeNull();
  });

  it('a flag\'s reason is kept with the report, the last twenty, and the desk puts one about a person first', async () => {
    const a = (await post('g1')) as { rid: string }, b = (await post('g2')) as { rid: string };
    await act('accept', { rid: a.rid }); await act('accept', { rid: b.rid });
    await op({ op: 'flag', rid: a.rid, reason: 'other: this is my photograph', ip: '192.0.2.1', day: DAY, gid: null, hash: null });
    await op({ op: 'flag', rid: b.rid, reason: 'about a person', ip: '192.0.2.2', day: DAY, gid: null, hash: null });
    const d = await desk();
    expect(d.flagged.map((r) => r.rid)).toEqual([b.rid, a.rid]);
    expect(d.flagged[1].said).toEqual([{ reason: 'other: this is my photograph', day: DAY }]);
    for (let i = 0; i < 25; i++) await op({ op: 'flag', rid: a.rid, reason: 'wrong plant', ip: `192.0.2.${10 + i}`, day: DAY, gid: null, hash: null });
    expect(((await s.get<ReportIndex>([`r:${a.rid}`])).get(`r:${a.rid}`))!.said).toHaveLength(FLAGS_KEPT);
  });

  it('a flag and a Helpful press sweep the address rows of two days back, with no post between (on fb53d01 they stayed)', async () => {
    await op({ op: 'helpful-limit', ip: '198.51.100.7', day: '2026-12-01' });
    const a = (await post('g1')) as { rid: string }; await act('accept', { rid: a.rid });
    await op({ op: 'flag', rid: a.rid, reason: 'wrong plant', ip: '198.51.100.8', day: '2026-12-01', gid: null, hash: null });
    s.m.set('swept', '2026-12-01');
    await op({ op: 'helpful-limit', ip: '198.51.100.9', day: '2026-12-03' });
    expect([...s.m.keys()].filter((k) => k.startsWith('hp:') || k.startsWith('fl:'))).toEqual(['hp:198.51.100.9:2026-12-03']);
    s.m.set('fl:198.51.100.8:2026-12-01', 1); s.m.set('swept', '2026-12-02');
    await op({ op: 'flag', rid: a.rid, reason: 'wrong plant', ip: '198.51.100.8', day: '2026-12-03', gid: null, hash: null });
    expect(s.m.has('fl:198.51.100.8:2026-12-01')).toBe(false);
  });
});

describe('the desk\'s key', () => {
  it('a new key reads back as itself; case, spaces and dashes forgiven; anything else is not a key', () => {
    const k = newDeskKey();
    expect(k).toMatch(/^DESK(-[A-HJKMNP-TV-Z2-9]{5}){6}$/);
    expect(parseDeskKey(k.toLowerCase().replace(/-/g, ' '))).toBe(k);
    for (const bad of ['a long passphrase only the editor knows', 'DESK-AAAAA', k.replace('DESK', 'VAUL'), `${k}A`, k.replace(/.$/, '1')]) expect(parseDeskKey(bad)).toBeNull();
  });
  it('only a generated key opens the desk: a passphrase whose hash is the secret does not (on fb53d01 it did)', async () => {
    const phrase = 'a long passphrase only the editor knows';
    const sha = async (x: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(x)))].map((b) => b.toString(16).padStart(2, '0')).join('');
    expect(await editorOk({ env: { EDITOR_KEY_HASH: await sha(phrase) } } as never, phrase)).toBe(false);
    const k = newDeskKey();
    const env = { env: { EDITOR_KEY_HASH: await deskKeyHash(k) } } as never;
    expect(await editorOk(env, k)).toBe(true);
    expect(await editorOk(env, k.toLowerCase())).toBe(true);
    expect(await editorOk(env, newDeskKey())).toBe(false);
  });
  it('through the route: the sixth wrong key from one address is 429, the right key then too, and a fault is counted each time', async () => {
    const k = newDeskKey();
    const reg = fakeStorage();
    const faults: string[] = [];
    const COUNTERS = { idFromName: (n: string) => n, get: (n: string) => ({ growers: (o: RegistryOp) => registryOp(reg as never, o), species: (o: SpeciesOp) => speciesOp(fakeStorage() as never, o), fault: async (kind: string) => { if (n === 'vaults') faults.push(kind); } }) };
    const platform = { env: { COUNTERS, EDITOR_KEY_HASH: await deskKeyHash(k) } } as never;
    const ask = async (key: string, ip = '198.51.100.40') => (await deskPOST({ request: new Request('https://x/api/growers/desk', { method: 'POST', headers: { 'content-type': 'application/json', 'x-editor-key': key }, body: JSON.stringify({ op: 'list' }) }), platform, fetch, getClientAddress: () => ip, locals: {} } as never)).status;
    expect(await ask(k)).toBe(200);
    for (let i = 0; i < 5; i++) expect(await ask('DESK-AAAAA-AAAAA-AAAAA-AAAAA-AAAAA-AAAAA')).toBe(403);
    expect(await ask(k)).toBe(429);
    expect(await ask('wrong')).toBe(429);
    expect(await ask(k, '198.51.100.41')).toBe(200);
    expect(faults).toEqual(['desk', 'desk', 'desk', 'desk', 'desk', 'desk']);
  });
});

describe('the species\' name as written is read for the hold', () => {
  it('a web address in species.name holds the report (on fb53d01 it went live for an accepted grower)', async () => {
    const reg = fakeStorage();
    const COUNTERS = { idFromName: (n: string) => n, get: () => ({ growers: (o: RegistryOp) => registryOp(reg as never, o), species: (o: SpeciesOp) => speciesOp(fakeStorage() as never, o) }) };
    const store = new Map<string, unknown>();
    const platform = { env: { COUNTERS, STORE: { put: async (k: string, v: unknown) => { store.set(k, v); }, get: async () => null }, EDITOR_KEY_HASH: await deskKeyHash(newDeskKey()) } } as never;
    const g = await deriveGrowerKeys(newGrowerKey());
    const report: Report = { format: 1, draft: 'dbppppppppp', kind: 'growing', basis: 'record', subject: 'plant', species: { key: 'k339841', name: 'Welwitschia buy-at-plantshop.com' }, written: '2026-11-29', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive', ageMonths: 30 }, licence: 'CC-BY-4.0', words: 'Pumice.' };
    const r = await handlePost(platform, fetch, () => '203.0.113.5', enc.encode(JSON.stringify({ gid: g.id, token: g.token, name: 'J. Grower', report })));
    expect(await r.json()).toMatchObject({ ok: true, state: 'held', held: 'a web address' });
  });
});

describe('the counter class\'s sweep never runs in a growers\' object', () => {
  it('a registry and a species object filled with rows keep every row through a tick, and no alarm is left (on fb53d01 a tick deleted them)', async () => {
    const NOW_MS = Date.UTC(2026, 11, 10);
    for (const which of ['growers', 'species'] as const) {
      const storage = Object.assign(pagedStorage(), { async deleteAlarm() { await storage.setAlarm(null as never); } });
      const c = new Counters({ storage } as never, {} as never);
      if (which === 'growers') {
        await c.growers({ op: 'post', gid: 'g1', hash: 'h', name: 'Ana', rid: 'r1', key: 'k1', draft: 'dbppppppppp', hold: null, photo: false, day: '2026-11-01', ip: '198.51.100.1', net: null, now: '2026-11-01T00:00:00.000Z' });
      } else {
        await c.species({ op: 'show', card: { rid: 'r1', report: {}, grower: { id: 'g1', name: 'Ana', reports: 1, recognised: null }, photo: null, posted: '2026-11-01', updated: null } });
        storage.m.set('h:r2', 4);
      }
      const before = [...storage.m.keys()].sort();
      expect(before.some((k) => /^(g|d|c|h):/.test(k))).toBe(true);
      await storage.setAlarm(NOW_MS);
      await c.tick(NOW_MS);
      expect([...storage.m.keys()].sort()).toEqual(before);
      expect(await c.sweep(NOW_MS)).toEqual([]);
      expect(storage.alarmAt()).toBeNull();
    }
  });
});

describe('the growers\' bucket has network windows', () => {
  it('counted by an IPv6 /48 and an IPv4 /24 (on fb53d01: neither)', () => {
    expect(windowNetwork('growers', '2001:db8:7:1::1')).toBe(windowNetwork('sync', '2001:db8:7:2::1'));
    expect(windowNetwork('growers', '198.51.100.7')).toBe('198.51.100.0/24');
  });
});
