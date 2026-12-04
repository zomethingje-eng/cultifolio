/**
 * Round 140 (GROWERS rounds 34 and 35): the server: a grower's key, posting, the store, the limits, what waits and what
 * appears, flags and the editor's desk, on the counter objects already bound (no new binding, no new class).
 *
 * - A post with a wrong token, a wrong shape, an unknown species, an over-long text, a photograph with metadata or one
 *   that is not one: each refused with its reason. With no editor's secret set: refused with the "not yet" words.
 * - A grower's first report waits (its author sees it, the species' object does not show it); after Accept it is live,
 *   and the same grower's next report is live at once. A web address in an accepted grower's words: held.
 * - A photograph waits until the editor accepts it, unless the grower's photographs are trusted.
 * - A replaced report keeps its address, its earlier text a revision; a withdrawn report's address says withdrawn.
 * - Three flags from accepted growers hide a report; thirty from others do not.
 * - Two posts to one species in the same instant: both in its list. Each limit at its edge.
 * - The desk without the secret, with a wrong one, and with it; every act in the log.
 * - A grower's key is not the sync key and nothing stored for a grower holds a vault id.
 *
 * On ab59c84: FAILED (no growers' server).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { registryOp, speciesOp, type RegistryOp, type SpeciesOp } from '$lib/server/growers-do';
import { deriveGrowerKeys, newGrowerKey, growerTokenHash } from '$lib/growers/key';
import { deriveKeys } from '$lib/sync/crypto';
import { GROWER_POSTS_PER_DAY, NEW_GROWERS_PER_ADDRESS, GROWER_FLAGS_PER_DAY } from '$lib/server/caps';
import type { Report } from '$lib/growers/report';

// Round 172: the growers' code finds a species through the lookups (growers-species), here over a small list by the same
// rule (r172a holds the lookups' match to the index's).
vi.mock('$lib/server/growers-species', async () => {
  const { matcher } = await import('$lib/growers/match');
  const list = [
    { key: 'k339841' as const, slug: 'welwitschia-mirabilis', name: 'Welwitschia mirabilis', syn: ['Welwitschia bainesii'] },
    { key: 'k1' as const, slug: 'aloe-vera', name: 'Aloe vera' }
  ];
  return { speciesMatch: async (_p: unknown, _f: unknown, s: { key: string; name: string }) => matcher(list)(s), pagesOfKeys: async (_p: unknown, _f: unknown, keys: string[]) => list.filter((e) => keys.includes(e.key)) };
});
const { handlePost, holdReason, editorOk, applyViews } = await import('$lib/server/growers');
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
function fakeR2() {
  const objs = new Map<string, { body: Uint8Array; type?: string }>();
  return {
    objs,
    async put(k: string, b: unknown, o?: { httpMetadata?: { contentType?: string } }) { objs.set(k, { body: b instanceof Uint8Array ? b : new TextEncoder().encode(String(b)), type: o?.httpMetadata?.contentType }); },
    async get(k: string) { const o = objs.get(k); return o ? { json: async () => JSON.parse(new TextDecoder().decode(o.body)), body: o.body, httpMetadata: { contentType: o.type } } : null; }
  };
}
// Round 169: the desk opens with a generated editor's key ("DESK-" and six groups of five), not a passphrase.
const EDITOR = 'DESK-NTEST-KEYAA-BBBBB-CCCCC-DDDDD-EEEEE';
const sha = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');

let objects: Map<string, ReturnType<typeof fakeStorage>>;
let r2: ReturnType<typeof fakeR2>;
let platform: App.Platform;
beforeEach(async () => {
  objects = new Map();
  r2 = fakeR2();
  const obj = (name: string) => objects.get(name) ?? objects.set(name, fakeStorage()).get(name)!;
  const COUNTERS = { idFromName: (n: string) => n, get: (n: string) => ({ growers: (o: RegistryOp) => registryOp(obj(n) as never, o), species: (o: SpeciesOp) => speciesOp(obj(n) as never, o) }) };
  platform = { env: { COUNTERS, STORE: r2, EDITOR_KEY_HASH: await sha(EDITOR) } } as never;
});

const report = (o: Partial<Report> = {}): Report => ({ format: 1, draft: 'dbppppppppp', kind: 'growing', basis: 'record', subject: 'plant', species: { key: 'k339841', name: 'Welwitschia mirabilis' }, written: '2026-11-29', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive', ageMonths: 30 }, licence: 'CC-BY-4.0', words: 'Pure pumice, watered often.', ...o });
const grower = async () => { const k = await deriveGrowerKeys(newGrowerKey()); return { gid: k.id, token: k.token }; };
let ipN = 0;
const send = async (body: unknown, ip = `203.0.113.${++ipN % 250}`) => {
  const r = await handlePost(platform, fetch, () => ip, new TextEncoder().encode(JSON.stringify(body)));
  return { status: r.status, body: (await r.json()) as Record<string, unknown> };
};
const desk = async (body: unknown, key: string | null = EDITOR) => {
  const request = new Request('https://x/api/growers/desk', { method: 'POST', headers: { 'content-type': 'application/json', ...(key ? { 'x-editor-key': key } : {}) }, body: JSON.stringify(body) });
  const r = await deskPOST({ request, platform, fetch, getClientAddress: () => '198.51.100.1', locals: {} } as never);
  return { status: r.status, body: (await r.json()) as Record<string, unknown> };
};
const shown = async (key = 'k339841') => ((await speciesOp(objects.get(`species:${key}`) ?? fakeStorage() as never, { op: 'read' })) as { cards: Array<{ rid: string; report: Report; grower: { name: string; reports: number } }> }).cards;

describe('a post refused, each with its reason', () => {
  it('with no editor\'s secret set: the "not yet" words', async () => {
    (platform.env as Record<string, unknown>).EDITOR_KEY_HASH = undefined;
    const g = await grower();
    const r = await send({ ...g, name: 'J. Grower', report: report() });
    expect(r.status).toBe(503);
    expect(r.body.error).toMatch(/not being taken yet/);
  });
  it('a wrong token, a wrong shape, an unknown species, an over-long text, a photograph with metadata, one that is not one', async () => {
    const g = await grower();
    expect((await send({ gid: g.gid, token: 'f'.repeat(64), name: 'J', report: report() })).status).toBe(403);
    expect(await send({ ...g, name: 'J. Grower', report: { ...report(), town: 'Pittsburgh' } })).toMatchObject({ status: 400, body: { field: 'town' } });
    expect(await send({ ...g, name: 'J. Grower', report: report({ species: { key: 'k999', name: 'Nonesuch plant' } }) })).toMatchObject({ status: 400, body: { field: 'species' } });
    expect(await send({ ...g, name: 'J. Grower', report: report({ words: 'x'.repeat(1501) }) })).toMatchObject({ status: 400, body: { field: 'words' } });
    const exif = btoa(String.fromCharCode(0xff, 0xd8, 0xff, 0xe1, 0, 4, 1, 2, 0xff, 0xda, 0, 2, 0xff, 0xd9));
    expect(await send({ ...g, name: 'J. Grower', report: report({ photo: { month: '2026-11' } }), photo: exif })).toMatchObject({ status: 400, body: { field: 'photo', error: expect.stringContaining('metadata') } });
    expect(await send({ ...g, name: 'J. Grower', report: report({ photo: { month: '2026-11' } }), photo: btoa('GIF89a') })).toMatchObject({ status: 400, body: { field: 'photo' } });
    expect(await send({ ...g, report: report() })).toMatchObject({ status: 400, body: { field: 'name' } }); // a first post signs a name
  });
});

describe('what waits and what appears', () => {
  it('a first report waits, seen by its author alone; Accept makes it live and the grower\'s next is live at once', async () => {
    const g = await grower();
    const a = await send({ ...g, name: 'J. Grower', report: report() });
    expect(a).toMatchObject({ status: 200, body: { state: 'waiting', first: true } });
    expect(await shown()).toEqual([]);
    const mine = (await registryOp(objects.get('growers') as never, { op: 'mine', gid: g.gid, hash: await growerTokenHash(g.token) })) as { reports: Array<{ state: string }> };
    expect(mine.reports.map((r) => r.state)).toEqual(['waiting']);
    expect(await desk({ op: 'act', act: 'accept', rid: a.body.rid })).toMatchObject({ status: 200 });
    expect((await shown()).map((c) => c.rid)).toEqual([a.body.rid]);
    const b = await send({ ...g, report: report({ draft: 'dcppppppppp', species: { key: 'k1', name: 'Aloe vera' } }) });
    expect(b.body.state).toBe('live');
    expect((await shown('k1')).map((c) => c.grower)).toEqual([expect.objectContaining({ name: 'J. Grower', reports: 2 })]);
    expect((await shown())[0].grower.reports).toBe(2); // the first card's count redrawn too
  });
  it('a web address in an accepted grower\'s words is held', async () => {
    const g = await grower();
    const a = await send({ ...g, name: 'J. Grower', report: report() });
    await desk({ op: 'act', act: 'accept', rid: a.body.rid });
    const b = await send({ ...g, report: report({ draft: 'dcppppppppp', words: 'Buy mine at www.example-shop.com' }) });
    expect(b.body).toMatchObject({ state: 'held', held: 'a web address' });
    expect(holdReason('Watered from 1981–2010 notes, a 30 cm pot')).toBeNull();
    expect(holdReason('call +1 (412) 555 0199')).toBe('a phone number');
    expect(holdReason('write to a@b.org')).toBe('an email address');
  });
  it('a photograph waits until accepted, unless the grower\'s are trusted', async () => {
    const g = await grower();
    const jpg = btoa(String.fromCharCode(0xff, 0xd8, 0xff, 0xc0, 0, 11, 8, 0, 10, 0, 10, 1, 1, 0x11, 0, 0xff, 0xda, 0, 2, 0xff, 0xd9)); // a frame header first (round 169)
    const a = await send({ ...g, name: 'J. Grower', report: report({ photo: { month: '2026-11' } }), photo: jpg });
    await desk({ op: 'act', act: 'accept', rid: a.body.rid });
    expect((await shown())[0]).toMatchObject({ photo: null }); // the report live, its photograph waiting
    await desk({ op: 'act', act: 'trust-photos', gid: g.gid });
    const b = await send({ ...g, report: report({ draft: 'dcppppppppp', photo: { month: '2026-11' } }), photo: jpg });
    expect(b.body.photo).toBe('live');
  });
  it('a change keeps the address and the earlier text; a withdrawal says withdrawn', async () => {
    const g = await grower();
    const a = await send({ ...g, name: 'J. Grower', report: report() });
    const b = await send({ ...g, report: report({ words: 'Changed: more water in summer.' }) });
    expect(b.body).toMatchObject({ rid: a.body.rid, replaced: true });
    const doc = JSON.parse(new TextDecoder().decode(r2.objs.get(`growers/v1/report/${a.body.rid}.json`)!.body));
    expect(doc.revisions.map((x: { report: Report }) => x.report.words)).toEqual(['Pure pumice, watered often.']);
    const w = (await registryOp(objects.get('growers') as never, { op: 'withdraw', gid: g.gid, hash: await growerTokenHash(g.token), rid: a.body.rid as string, now: '2026-11-30T00:00:00Z' })) as { ok: boolean };
    expect(w.ok).toBe(true);
    expect((await registryOp(objects.get('growers') as never, { op: 'report', rid: a.body.rid as string }) as { state: string }).state).toBe('withdrawn');
  });
  it('a held grower\'s new reports wait again; a blocked grower\'s token is refused', async () => {
    const g = await grower();
    const a = await send({ ...g, name: 'J. Grower', report: report() });
    await desk({ op: 'act', act: 'accept', rid: a.body.rid });
    await desk({ op: 'act', act: 'hold', gid: g.gid });
    expect((await send({ ...g, report: report({ draft: 'dcppppppppp' }) })).body.state).toBe('waiting');
    await desk({ op: 'act', act: 'block', gid: g.gid });
    expect((await send({ ...g, report: report({ draft: 'ddppppppppp' }) })).status).toBe(403);
    expect((await shown()).length).toBe(1); // what is live stays unless taken down
  });
});

describe('flags', () => {
  it('three from accepted growers hide a report; thirty from others do not', async () => {
    const author = await grower();
    const a = await send({ ...author, name: 'Author', report: report() });
    await desk({ op: 'act', act: 'accept', rid: a.body.rid });
    const reg = objects.get('growers')!;
    for (let i = 0; i < 30; i++) await registryOp(reg as never, { op: 'flag', rid: a.body.rid as string, reason: 'abusive', ip: `192.0.2.${i}`, day: '2026-11-29', gid: null, hash: null });
    expect((await shown()).length).toBe(1);
    for (let i = 0; i < 3; i++) {
      const f = await grower();
      const p = await send({ ...f, name: `Flagger ${i}`, report: report({ draft: `dfffffffff${'abc'[i]}`, species: { key: 'k1', name: 'Aloe vera' } }) });
      await desk({ op: 'act', act: 'accept', rid: p.body.rid });
      const ans = (await registryOp(reg as never, { op: 'flag', rid: a.body.rid as string, reason: 'abusive', ip: `192.0.2.${100 + i}`, day: '2026-11-29', gid: f.gid, hash: await growerTokenHash(f.token) })) as { views: never[] };
      await applyViews(platform, ans.views);
    }
    expect((await shown()).length).toBe(0);
    const list = (await desk({ op: 'list' })).body as { flagged: Array<{ rid: string; hidden: boolean }> };
    expect(list.flagged).toEqual([expect.objectContaining({ rid: a.body.rid, hidden: true })]);
  });
  it('flags from one address stop at the day\'s limit', async () => {
    const reg = fakeStorage();
    await reg.put({ 'r:rx': { rid: 'rx', gid: 'g', key: 'k1', state: 'live', flags: [], flagsOther: 0, hidden: false } });
    for (let i = 0; i < GROWER_FLAGS_PER_DAY; i++) expect(((await registryOp(reg as never, { op: 'flag', rid: 'rx', reason: 'other', ip: 'a', day: '2026-11-29', gid: null, hash: null })) as { ok: boolean }).ok).toBe(true);
    expect(await registryOp(reg as never, { op: 'flag', rid: 'rx', reason: 'other', ip: 'a', day: '2026-11-29', gid: null, hash: null })).toMatchObject({ ok: false, why: 'address' });
  });
});

describe('the limits and the species\' list', () => {
  it('two posts to one species in the same instant: both are in its list', async () => {
    const [g1, g2] = [await grower(), await grower()];
    for (const g of [g1, g2]) { const a = await send({ ...g, name: 'Grower', report: report({ draft: 'dfwrstppppp' }) }); await desk({ op: 'act', act: 'accept', rid: a.body.rid }); }
    const both = await Promise.all([send({ ...g1, report: report({ draft: 'dxppppppppp' }) }), send({ ...g2, report: report({ draft: 'dyppppppppp' }) })]);
    expect(both.map((b) => b.body.state)).toEqual(['live', 'live']);
    expect((await shown()).length).toBe(4);
  });
  it('ten posts or changes a day for a grower; new growers per address', async () => {
    const g = await grower();
    // One draft posted and changed ten times: since round 193 a grower with none accepted has three reports waiting at most,
    // and a change of a waiting report is not another.
    for (let i = 0; i < GROWER_POSTS_PER_DAY; i++) expect((await send({ ...g, name: 'Busy', report: report({ draft: 'dnnnnnnnnna', words: `Change ${i}.` }) })).status).toBe(200);
    expect(await send({ ...g, report: report({ draft: 'dnkkppppppp' }) })).toMatchObject({ status: 429, body: { limit: 'grower-day', error: expect.stringContaining('midnight UTC') } });
    for (let i = 0; i < NEW_GROWERS_PER_ADDRESS; i++) expect((await send({ ...(await grower()), name: 'New', report: report() }, '198.51.100.77')).status).toBe(200);
    expect(await send({ ...(await grower()), name: 'New', report: report() }, '198.51.100.77')).toMatchObject({ status: 429, body: { limit: 'address' } });
  });
});

describe('the desk', () => {
  it('without the passphrase, with a wrong one, and with it; every act in the log', async () => {
    expect((await desk({ op: 'list' }, null)).status).toBe(403);
    expect((await desk({ op: 'list' }, 'wrong')).status).toBe(403);
    expect(await editorOk(platform, EDITOR)).toBe(true);
    const g = await grower();
    const a = await send({ ...g, name: 'J. Grower', report: report() });
    expect(((await desk({ op: 'list' })).body.waiting as unknown[]).length).toBe(1);
    await desk({ op: 'act', act: 'take-down', rid: a.body.rid, reason: 'selling something' });
    await desk({ op: 'act', act: 'recognise', gid: g.gid });
    expect(await desk({ op: 'act', act: 'take-down', rid: a.body.rid, reason: 'I dislike it' })).toMatchObject({ status: 400 });
    const log = (await desk({ op: 'list' })).body.log as Array<{ act: string; reason?: string }>;
    expect(log.map((l) => l.act)).toEqual(['recognise', 'take-down']);
    expect(log[1].reason).toBe('selling something');
  });
});

describe('the grower\'s key', () => {
  it('is not the sync key, and nothing stored for a grower holds a vault id', async () => {
    const key = newGrowerKey();
    const asGrower = await deriveGrowerKeys(key), asVault = await deriveKeys(key);
    expect(asGrower.token).not.toBe(asVault.token); // even the same symbols give another token under the grower's salt
    expect(asGrower.id).toMatch(/^g[a-z0-9]{26}$/);
    const a = await send({ gid: asGrower.id, token: asGrower.token, name: 'J. Grower', report: report() });
    expect(a.status).toBe(200);
    const stored = JSON.stringify([...objects.values()].flatMap((s) => [...s.m]));
    expect(stored).not.toContain(asVault.id);
    expect(stored).not.toContain(asGrower.token); // only its hash
  });
});
