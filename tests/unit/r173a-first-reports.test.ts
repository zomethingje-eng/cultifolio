/**
 * Round 173 (the review hand-off's round 64; docs/REVIEW-ROUND-173.md): the first reports are true.
 *
 * - A batch counts what came up: 40 sown and none up, no count; 40 sown, 23 up, 2 potted, 23.
 * - One rule for the setting, along the space's path: a bench in a greenhouse is the greenhouse, a tray on a windowsill
 *   the windowsill, a lamp on a shelf in a room under lights; with no space the record cannot say (null: the form asks).
 * - The draft: a keyed hash under the grower's key, the same on two devices with the key, another for a loss report, and
 *   nothing in a posted document from which a record's id, a device's id or a time can be read; the server refuses a
 *   record's id as a draft, and no public answer holds the draft.
 * - A record made today with an acquisition date of 2015 and no log: "no log yet", and no age in years.
 * - A change that keeps the photograph keeps it; one that removes it deletes its object; a keep with none is refused.
 * - A withdrawal deletes the photograph at once and the text after 30 days; the address still says "withdrawn"; at most
 *   20 earlier texts are kept.
 * - Only a report shown, or shown before, is told to search engines.
 *
 * On fb53d01: FAILED (the batch read 40 alive; a bench in a greenhouse read outdoors and no space indoors; the draft was
 * the record's id; the age was the acquisition date's; a change dropped its photograph; a withdrawal kept both; a waiting
 * report was announced).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fromRecord, settingAlong, batchAlive } from '$lib/growers/from-record';
import { evidenceLine, stateChip } from '$lib/growers/card';
import { checkReport, type Report } from '$lib/growers/report';
import { draftFor, deriveGrowerKeys, newGrowerKey } from '$lib/growers/key';
import { registryOp, speciesOp, publicReport, toAnnounce, WITHDRAWN_TEXT_DAYS, REVISIONS_KEPT, type RegistryOp, type SpeciesOp } from '$lib/server/growers-do';
import type { Accession, Sowing, PlantEvent, Location } from '$lib/db/types';

const announced: string[] = [];
vi.mock('$lib/server/indexnow', () => ({ announceLater: (_p: unknown, paths: readonly string[]) => { announced.push(...paths); } }));
vi.mock('$lib/server/growers-species', async () => {
  const { matcher } = await import('$lib/growers/match');
  const list = [{ key: 'k339841' as const, slug: 'welwitschia-mirabilis', name: 'Welwitschia mirabilis' }];
  return { speciesMatch: async (_p: unknown, _f: unknown, s: { key: string; name: string }) => matcher(list)(s), pagesOfKeys: async () => [] };
});
const { handlePost } = await import('$lib/server/growers');
const { POST: withdrawPOST } = await import('../../src/routes/api/growers/withdraw/+server');
const { GET: reportGET } = await import('../../src/routes/api/growers/report/[id]/+server');

const W = '2026-12-03';
const plant = (o: Partial<Accession> = {}) => ({ id: 'rmkq3x2a00a1b2c3d4e5f6a7b8zz9k', acc: '2026-0001', taxonName: 'Welwitschia mirabilis', status: 'growing', ...o }) as Accession;
const base = { kind: 'growing' as const, draft: 'dbppppppppp', written: W, species: { key: 'k339841', name: 'Welwitschia mirabilis' }, hemisphere: 'north' as const };

describe('r173a 1: a batch counts what came up', () => {
  const batch = { id: 's1', no: 'S2026-001', taxonName: 'Welwitschia mirabilis', method: 'seed', sown: '2026-10-01', count: 40, status: 'active' } as Sowing;
  it('40 sown and none up: no count, and the form has no plant to call alive', () => {
    const r = fromRecord({ ...base, batch: { ...batch, germinated: 0, lost: 0 }, events: [], setting: 'windowsill' });
    expect(r.count).toBeUndefined();
    expect(batchAlive(0, 0)).toBeNull();
    expect(batchAlive(undefined, undefined)).toBeNull();
  });
  it('40 sown, 23 up, 2 potted on: 23', () => {
    const r = fromRecord({ ...base, batch: { ...batch, germinated: 23, lost: 0 }, events: [], setting: 'windowsill' });
    expect(r.count).toEqual({ alive: 23 });
    expect(batchAlive(23, 3)).toBe(20);
  });
});

describe('r173a 2: the setting along the space\'s path', () => {
  const sp = (type: Location['type'], o: Partial<Location> = {}) => ({ type, indoor: null, lightHours: null, ...o }) as never;
  it('a bench in a greenhouse, a tray on a windowsill, a lamp on a shelf in a room, and no space', () => {
    expect(settingAlong([sp('bench'), sp('greenhouse')])).toBe('greenhouse');
    expect(settingAlong([sp('tray'), sp('windowsill'), sp('room')])).toBe('windowsill');
    expect(settingAlong([sp('shelf', { lightHours: 14 }), sp('room')])).toBe('lights');
    expect(settingAlong([sp('bench'), sp('room')])).toBe('indoors');
    expect(settingAlong([])).toBeNull();
    // no space and nothing chosen: no setting, and the document is refused until the grower says
    const r = fromRecord({ ...base, plant: plant(), events: [] });
    expect(checkReport(r)).toMatchObject({ ok: false, field: 'setting' });
    expect(fromRecord({ ...base, plant: plant(), events: [], setting: 'outdoors' }).setting).toBe('outdoors');
  });
});

describe('r173a 3: the draft publishes nothing of the device', () => {
  it('a keyed hash, the same under the same key, another for a loss, never the record\'s id', async () => {
    const key = newGrowerKey(), other = newGrowerKey();
    const p = plant();
    const a = await draftFor(key, p.id, 'growing');
    expect(a).toMatch(/^d[abcdefghjkmnpqrstvwxyz23456789]{20}$/);
    expect(await draftFor(key, p.id, 'growing')).toBe(a); // a second device with the key agrees
    expect(await draftFor(key, p.id, 'loss')).not.toBe(a);
    expect(await draftFor(other, p.id, 'growing')).not.toBe(a);
    const doc = JSON.stringify(fromRecord({ ...base, draft: a, plant: p, events: [], setting: 'greenhouse' }));
    for (const part of [p.id, p.id.slice(1, 9), p.id.slice(-16)]) expect(doc).not.toContain(part);
    expect(checkReport({ ...fromRecord({ ...base, plant: p, events: [], setting: 'greenhouse' }), draft: `d${p.id.replace(/[^A-Za-z0-9]/g, '').slice(0, 30)}` })).toMatchObject({ ok: false, field: 'draft' });
  });
  it('no public answer holds the draft', () => {
    expect(publicReport({ draft: 'dbppppppppp', words: 'x' })).toEqual({ words: 'x' });
  });
});

describe('r173a 4: the log as it is', () => {
  it('a record made today, acquired in 2015, with no log: from memory (round 411; it read "no log yet"), and no age', () => {
    const r = fromRecord({ ...base, plant: plant({ acquired: '2015-03-01' }), events: [], setting: 'greenhouse' });
    expect(r).toMatchObject({ basis: 'memory', entry: true });
    expect(evidenceLine(r)).toBeNull();
    expect(r.status.ageMonths).toBeUndefined();
    expect(stateChip(r)).toBe('Alive when written');
    expect(r.since).toBe('2015-03'); // the grower's word, said as theirs
  });
  it('an imported history keeps its span', () => {
    const ev = (d: string): PlantEvent => ({ id: `w${d}`, acc: 'x', d, t: 'water' }) as PlantEvent;
    const r = fromRecord({ ...base, plant: plant({ acquired: '2015-03-01' }), events: [ev('2016-05-02'), ev('2024-08-09'), ev('2024-08-20')], setting: 'greenhouse' });
    expect(r.evidence).toMatchObject({ lines: 3, first: '2016-05', last: '2024-08' });
    expect(evidenceLine(r)).toBe('3 waterings · log from May 2016 to Aug 2024');
  });
});

/* ---- the server: the photograph, a withdrawal, revisions, search engines ---- */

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
let objects: Map<string, ReturnType<typeof fakeStorage>>;
let r2: Map<string, Uint8Array>;
let platform: App.Platform;
beforeEach(() => {
  objects = new Map(); r2 = new Map(); announced.length = 0;
  const obj = (name: string) => objects.get(name) ?? objects.set(name, fakeStorage()).get(name)!;
  const COUNTERS = { idFromName: (n: string) => n, get: (n: string) => ({ growers: (o: RegistryOp) => registryOp(obj(n) as never, o), species: (o: SpeciesOp) => speciesOp(obj(n) as never, o) }) };
  const STORE = {
    async put(k: string, b: unknown) { r2.set(k, b instanceof Uint8Array ? b : new TextEncoder().encode(String(b))); },
    async get(k: string) { const b = r2.get(k); return b ? { json: async () => JSON.parse(new TextDecoder().decode(b)), body: b } : null; },
    async delete(k: string | string[]) { for (const x of typeof k === 'string' ? [k] : k) r2.delete(x); }
  };
  platform = { env: { COUNTERS, STORE, EDITOR_KEY_HASH: 'ab'.repeat(32) } } as never;
});
const jpg = btoa(String.fromCharCode(0xff, 0xd8, 0xff, 0xc0, 0, 11, 8, 0, 10, 0, 10, 1, 1, 0x11, 0, 0xff, 0xda, 0, 2, 0xff, 0xd9));
const doc = (o: Partial<Report> = {}): Report => ({ format: 2, draft: 'dbppppppppp', kind: 'growing', basis: 'memory', subject: 'plant', species: { key: 'k339841', name: 'Welwitschia mirabilis' }, written: W, setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive' }, licence: 'CC-BY-4.0', words: 'Pumice, a deep pot.', ...o });
const send = async (body: unknown) => { const r = await handlePost(platform, fetch, () => '203.0.113.9', new TextEncoder().encode(JSON.stringify(body))); return { status: r.status, body: (await r.json()) as Record<string, unknown> }; };
const reg = () => objects.get('growers')!;
const accept = (rid: string) => registryOp(reg() as never, { op: 'act', act: 'accept', rid, now: new Date().toISOString() });

describe('r173a 5: a change says what it does with the photograph', () => {
  it('kept, removed (its object gone), and a keep with none refused', async () => {
    const k = await deriveGrowerKeys(newGrowerKey());
    const g = { gid: k.id, token: k.token, name: 'Photo Keeper' };
    const a = await send({ ...g, report: doc({ photo: { month: '2026-11' } }), photo: jpg });
    expect(a.status).toBe(200);
    const rid = a.body.rid as string, obj = `growers/v1/photo/${rid}`;
    expect(r2.has(obj)).toBe(true);
    const kept = await send({ ...g, report: doc({ words: 'Changed, the photograph kept.', photo: { month: '2026-11' } }), keepPhoto: true });
    expect(kept).toMatchObject({ status: 200, body: { rid, photo: 'waiting' } });
    expect(r2.has(obj)).toBe(true);
    const removed = await send({ ...g, report: doc({ words: 'Changed, the photograph removed.' }) });
    expect(removed).toMatchObject({ status: 200, body: { rid, photo: null } });
    expect(r2.has(obj)).toBe(false);
    expect(await send({ ...g, report: doc({ photo: { month: '2026-11' } }), keepPhoto: true })).toMatchObject({ status: 400, body: { field: 'photo' } });
  });
});

describe('r173a 6: a withdrawal, the text\'s hold, and the revisions kept', () => {
  it('the photograph goes at once, the text after the hold, and the address says "withdrawn"', async () => {
    const k = await deriveGrowerKeys(newGrowerKey());
    const a = await send({ gid: k.id, token: k.token, name: 'Withdrawer', report: doc({ photo: { month: '2026-11' } }), photo: jpg });
    const rid = a.body.rid as string;
    const w = await withdrawPOST({ request: new Request('https://x/api/growers/withdraw', { method: 'POST', body: JSON.stringify({ gid: k.id, token: k.token, rid }) }), platform, fetch, getClientAddress: () => '203.0.113.9', locals: {} } as never);
    expect(w.status).toBe(200);
    expect(r2.has(`growers/v1/photo/${rid}`)).toBe(false);
    expect(r2.has(`growers/v1/report/${rid}.json`)).toBe(true); // held
    const later = new Date(Date.now() + (WITHDRAWN_TEXT_DAYS + 1) * 86_400_000).toISOString().slice(0, 10);
    const due = (await registryOp(reg() as never, { op: 'purge-due', day: later })) as { rids: string[] };
    expect(due.rids).toEqual([rid]);
    expect(((await registryOp(reg() as never, { op: 'purge-due', day: later })) as { rids: string[] }).rids).toEqual([]); // once
    const r = await reportGET({ params: { id: rid }, platform, getClientAddress: () => '203.0.113.9' } as never);
    expect(r.status).toBe(410);
    expect(await r.json()).toMatchObject({ state: 'withdrawn' });
  });
  it(`at most ${REVISIONS_KEPT} earlier texts`, async () => {
    const k = await deriveGrowerKeys(newGrowerKey());
    const g = { gid: k.id, token: k.token, name: 'Reviser' };
    let rid = '';
    for (let i = 0; i < REVISIONS_KEPT + 3; i++) {
      // the registry's day limit is ten a grower; the test moves the grower's day count back between posts
      for (const key of [...reg()?.m.keys() ?? []]) if (key.startsWith('pd:')) reg().m.delete(key);
      const a = await send({ ...g, report: doc({ words: `Text ${i}.` }) });
      expect(a.status).toBe(200);
      rid = a.body.rid as string;
    }
    const stored = JSON.parse(new TextDecoder().decode(r2.get(`growers/v1/report/${rid}.json`)!)) as { report: Report; revisions: Array<{ report: Report }> };
    expect(stored.revisions).toHaveLength(REVISIONS_KEPT);
    expect(stored.revisions.at(-1)!.report.words).toBe(`Text ${REVISIONS_KEPT + 1}.`);
    expect(stored.report.words).toBe(`Text ${REVISIONS_KEPT + 2}.`);
  });
});

describe('r173a 7: search engines hear only of a report shown', () => {
  it('a waiting report, posted, changed and withdrawn, is announced never; an accepted one, and its withdrawal, are', async () => {
    const k = await deriveGrowerKeys(newGrowerKey());
    const g = { gid: k.id, token: k.token, name: 'Unread' };
    const a = await send({ ...g, report: doc() });
    const rid = a.body.rid as string;
    await send({ ...g, report: doc({ words: 'Changed while waiting.' }) });
    expect(announced).toEqual([]);
    expect(toAnnounce([{ key: 'k', rid, show: false }])).toEqual([]);
    expect(toAnnounce([{ key: 'k', rid, show: false, was: true }])).toEqual([rid]);
    await accept(rid);
    await send({ ...g, report: doc({ words: 'Changed once live.' }) });
    expect(announced).toContain(`/growers/report/${rid}`);
    // the species' object never holds the draft
    const cards = (await speciesOp(objects.get('species:k339841') as never, { op: 'read' })) as { cards: Array<{ report: Record<string, unknown> }> };
    expect(cards.cards[0].report).not.toHaveProperty('draft');
  });
});

describe('r173a 8: /about/how names every host the server asks, and counts them', () => {
  it('the hosts in the code the Worker runs are the hosts the page names, and "five" is their number', async () => {
    const { readFileSync, readdirSync, statSync } = await import('node:fs');
    const { join } = await import('node:path');
    const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
    // The code the Worker runs: the server's modules, the weather's, and every server route. Not the build (src/lib/dossier),
    // which runs on the owner's PC, and not the pages' markup.
    const files = [...walk('src/lib/server'), ...walk('src/lib/weather'), ...walk('src/routes').filter((f) => /[\\/]\+(page|layout)?\.?server\.ts$|[\\/]\+server\.ts$/.test(f))].filter((f) => f.endsWith('.ts') && !/\.well-known/.test(f));
    // Round 243: the routes were never read on Windows (the filter took "/" alone, and Windows joins with a backslash), so on the
    // PC this passed with no route read; on GitHub's Linux it read them, met /api/units's own base for a return address
    // ("cultifolio.invalid", a name that never resolves, asked nothing) and failed every push from 5 December 2026.
    const own = new Set(['cultifolio.com', 'cache.cultifolio', 'cultifolio.invalid']);
    expect(files.some((f) => /api[\\/]units[\\/]\+server\.ts$/.test(f))).toBe(true); // the routes are read, on every system
    const hosts = new Set(files.flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/https:\/\/([a-z0-9.-]+\.[a-z]+)/g)].map((m) => m[1])).filter((h) => !own.has(h)));
    expect([...hosts].sort()).toEqual(['api.gbif.org', 'api.met.no', 'api.weather.gov', 'nominatim.openstreetmap.org', 'yandex.com']);
    const page = (readFileSync('src/routes/about/how/+page.svelte', 'utf8') + '\n' + readFileSync('src/routes/about/privacy/+page.svelte', 'utf8'));
    for (const h of hosts) expect(page).toContain(h);
    expect(page).toContain(`Those ${['', 'one', 'two', 'three', 'four', 'five', 'six'][hosts.size]} are the only hosts the server asks.`);
  });
});
