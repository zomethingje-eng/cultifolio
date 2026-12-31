/**
 * Round 172 (the review hand-off's round 63; docs/REVIEW-ROUND-172.md): a report can be posted on a corpus read through
 * its files, as the live site reads one.
 *
 * - The growers' code finds a species through the lookups, never the whole index (which such a corpus refuses by
 *   design): the write page finds a species by its address, a post finds its species by key, accepted name or an older
 *   name one page alone holds, and the match is the index matcher's (round 139) on every name tried, by the index's
 *   lookups and by the files'.
 * - A lookup not read is the site's 503, never "No species page has this address".
 * - A post goes through on the files-read corpus, by key and by an older name ("written as").
 * - The device's rewrite of a JPEG without its metadata segments: a photograph carrying an APP1 block is refused by the
 *   server's check as it is and taken once rewritten; one with nothing to remove is the same bytes.
 *
 * On fb53d01: the write page's 404 and the post's 503 FAILED (each asked for the whole index); $lib/server/growers-species
 * and $lib/photo/strip did not exist.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { corpusNow, _forgetIndex, fromFiles, searchedFromFiles, type IndexEntry } from '$lib/server/dossiers';
import { indexLookup } from '$lib/server/lookup';
import { kewHoldersOfIndex } from '$core/search-files';
import { buildProducts } from '$dossier/products';
import { manifestPath, productPath, type Manifest } from '$dossier/manifest';
import { slugify } from '$core/names';
import { resetRateLimits } from '$lib/server/sync';
import { matcher } from '$lib/growers/match';
import { matchThrough, speciesMatch, pageOfKey, pageOfSlug, pageOfName } from '$lib/server/growers-species';
import { handlePost } from '$lib/server/growers';
import { registryOp, speciesOp, type RegistryOp, type SpeciesOp } from '$lib/server/growers-do';
import { deriveGrowerKeys, newGrowerKey } from '$lib/growers/key';
import { photoCheck } from '$lib/growers/photo';
import { stripJpegMeta } from '$lib/photo/strip';
import type { Report } from '$lib/growers/report';
import { load as writeLoad } from '../../src/routes/guides/write/+page.server';

const e = (k: number, name: string, o: Partial<IndexEntry> = {}): IndexEntry => ({ key: `k${k}`, gbif: 9000 + k, slug: slugify(name), name, family: 'Welwitschiaceae', origin: ['Namibia'], photos: 1, open: 1, climate: 'ok', changed: 20765, ...o });
const IDX: IndexEntry[] = [
  e(339841, 'Welwitschia mirabilis', { syn: ['Welwitschia bainesii'] }),
  e(2, 'Aloe vera', { family: 'Asphodelaceae', older: ['Aloe barbadensis'] }),
  e(3, 'Aloe perfoliata', { family: 'Asphodelaceae', syn: ['Aloe commune'] }),
  e(4, 'Aloe ferox', { family: 'Asphodelaceae', syn: ['Aloe commune'] }),
  e(5, 'Anacampseros dinteri', { family: 'Anacampserotaceae', kew: ['Anacampseros schmidtii'] }),
  e(6, 'Anacampseros albissima', { family: 'Anacampserotaceae', syn: ['Anacampseros quinaria'] }),
  e(7, 'Lithops lesliei', { family: 'Aizoaceae', syn: ['Lithops venteri'] }),
  e(8, 'Lithops aucampiae', { family: 'Aizoaceae', kew: ['Lithops venteri'] })
];

/** The corpus as the build writes it, in a bucket that also takes the growers' writes. */
function bucket() {
  const m = new Map<string, string | Uint8Array>();
  const p = buildProducts(IDX, JSON.stringify(IDX), () => new Map(), '2026-12-03T00:00:00Z');
  for (const [n, body] of p.files) m.set(productPath(p.manifest.files[n]), body);
  for (const [h, b] of p.stored) m.set(productPath(h), b);
  m.set(manifestPath(), JSON.stringify(p.manifest as Manifest));
  const text = (v: string | Uint8Array) => (typeof v === 'string' ? v : new TextDecoder().decode(v));
  const obj = (k: string) => ({ text: async () => text(m.get(k)!), json: async () => JSON.parse(text(m.get(k)!)), etag: `"${k}:${m.get(k)!.length}"`, body: m.get(k)! });
  return {
    m,
    get: async (k: string) => (m.has(k) ? obj(k) : null),
    head: async (k: string) => (m.has(k) ? { etag: `"${k}:${m.get(k)!.length}"` } : null),
    put: async (k: string, b: unknown) => void m.set(k, b instanceof Uint8Array ? b : String(b))
  };
}
function fakeStorage() {
  const m = new Map<string, unknown>();
  return {
    async get<T>(keys: string[]) { const out = new Map<string, T>(); for (const k of keys) if (m.has(k)) out.set(k, structuredClone(m.get(k)) as T); return out; },
    async put(x: Record<string, unknown>) { for (const [k, v] of Object.entries(x)) m.set(k, structuredClone(v)); },
    async list<T>(o: { prefix?: string; start?: string; reverse?: boolean; limit?: number } = {}) { const xs = [...m].filter(([k]) => k.startsWith(o.prefix ?? '') && (!o.start || k >= o.start)).sort(([a], [b]) => (a < b ? -1 : 1)); if (o.reverse) xs.reverse(); return new Map(xs.slice(0, o.limit ?? xs.length).map(([k, v]) => [k, structuredClone(v)])) as Map<string, T>; },
    async delete(keys: string | string[]) { for (const k of typeof keys === 'string' ? [keys] : keys) m.delete(k); }
  };
}
const kv = () => { const m = new Map<string, string>(); return { get: async (k: string) => m.get(k) ?? null, put: async (k: string, v: string) => void m.set(k, v) }; };
const noStatic = (async () => new Response('', { status: 404 })) as unknown as typeof fetch;
const EDITOR_HASH = 'a'.repeat(64);
function platformOf(store = bucket()) {
  const objects = new Map<string, ReturnType<typeof fakeStorage>>();
  const obj = (n: string) => objects.get(n) ?? objects.set(n, fakeStorage()).get(n)!;
  const COUNTERS = { idFromName: (n: string) => n, get: (n: string) => ({ growers: (o: RegistryOp) => registryOp(obj(n) as never, o), species: (o: SpeciesOp) => speciesOp(obj(n) as never, o) }) };
  return { store, platform: { env: { STORE: store, QUEUE: kv(), COUNTERS, EDITOR_KEY_HASH: EDITOR_HASH } } as unknown as App.Platform };
}
const settle = async <T,>(p: Promise<T> | T) => { try { return { ok: await p }; } catch (x) { const y = x as { status?: number; body?: { message?: string } }; return { status: y.status, message: y.body?.message }; } };
const writeEv = (platform: App.Platform, slug: string) => ({ platform, fetch: noStatic, url: new URL(`https://cultifolio.com/growers/write?species=${slug}`) }) as never;

beforeEach(() => { _forgetIndex(); resetRateLimits(); vi.spyOn(console, 'warn').mockImplementation(() => {}); vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => vi.restoreAllMocks());

/** Every kind of name a report can carry. */
const TRIED: Array<{ key: string; name: string }> = [
  { key: 'k339841', name: 'Welwitschia mirabilis' }, // by key, as written
  { key: 'k339841', name: 'Welwitschia bainesii' }, // by key, written under an older name
  { key: 'k999', name: '  welwitschia   MIRABILIS ' }, // a key no page holds: by the accepted name
  { key: 'k999', name: 'Welwitschia bainesii' }, // an older name of one page
  { key: 'k999', name: 'Aloe barbadensis' }, // an older name (`older`)
  { key: 'k999', name: 'Aloe commune' }, // an older name two pages hold: none
  { key: 'k999', name: 'Anacampseros schmidtii' }, // a name Kew files under one page
  { key: 'k999', name: 'Lithops venteri' }, // one page's older name and another's Kew name: none
  { key: 'k999', name: 'Nonesuch plant' }, // none
  { key: 'not-a-key', name: 'Aloe vera' }
];

describe('the growers find a species through the lookups', () => {
  it('the match is the index matcher\'s on every name, by the index\'s lookups and by the files\'', async () => {
    const want = TRIED.map((s) => matcher(IDX)(s));
    const byIndex = await Promise.all(TRIED.map((s) => matchThrough(indexLookup(IDX), async (n) => kewHoldersOfIndex(IDX, n), s)));
    expect(byIndex).toEqual(want);
    const { platform } = platformOf();
    const c = await corpusNow(platform, noStatic);
    expect(fromFiles(c) && searchedFromFiles(c)).toBe(true); // read as the live site reads its corpus
    const byFiles = [];
    for (const s of TRIED) byFiles.push(await speciesMatch(platform, noStatic, s));
    expect(byFiles).toEqual(want);
    expect(want.map((m) => m.by)).toEqual(['key', 'key', 'name', 'synonym', 'synonym', 'none', 'synonym', 'none', 'none', 'name']);
  });

  it('a species by its key, its address and its accepted name, on the files-read corpus', async () => {
    const { platform } = platformOf();
    expect(await pageOfKey(platform, noStatic, 'k2')).toEqual({ key: 'k2', slug: 'aloe-vera', name: 'Aloe vera' });
    expect(await pageOfKey(platform, noStatic, 'k77')).toBeNull();
    expect(await pageOfSlug(platform, noStatic, 'aloe-ferox')).toEqual({ key: 'k4', slug: 'aloe-ferox', name: 'Aloe ferox', hasClimate: true, family: 'Asphodelaceae' }); // the family since round 430: a fern's report from memory asks no months flowered
    expect(await pageOfSlug(platform, noStatic, 'aloe-nonesuch')).toBeNull();
    expect(await pageOfName(platform, noStatic, 'lithops LESLIEI')).toEqual({ key: 'k7', slug: 'lithops-lesliei', name: 'Lithops lesliei' });
  });

  it('the write page opens for a species on the files-read corpus; an address no page has is a 404; a lookup not read is a 503', async () => {
    let { platform } = platformOf();
    expect(await settle(writeLoad(writeEv(platform, 'welwitschia-mirabilis')))).toEqual({ ok: { species: { key: 'k339841', name: 'Welwitschia mirabilis', slug: 'welwitschia-mirabilis' }, noFlowers: true } }); // round 458: the form asks nothing of the habitat
    expect(await settle(writeLoad(writeEv(platform, 'welwitschia-nonesuch')))).toMatchObject({ status: 404 });
    _forgetIndex();
    const store = bucket();
    ({ platform } = platformOf(store));
    await corpusNow(platform, noStatic); // the corpus adopted; then its lookup files go
    for (const k of [...store.m.keys()]) if (k !== manifestPath()) store.m.delete(k);
    expect(await settle(writeLoad(writeEv(platform, 'welwitschia-mirabilis')))).toMatchObject({ status: 503, message: 'The reference could not be read just now' });
  });
});

describe('a post on the files-read corpus', () => {
  const report = (o: Partial<Report> = {}): Report => ({ format: 1, draft: 'dbppppppppp', kind: 'growing', basis: 'memory', subject: 'plant', species: { key: 'k339841', name: 'Welwitschia mirabilis' }, written: '2026-12-03', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive', ageMonths: 30 }, licence: 'CC-BY-4.0', words: 'Pure pumice, watered often.', ...o });
  const send = async (platform: App.Platform, body: unknown) => {
    const r = await handlePost(platform, noStatic, () => '203.0.113.7', new TextEncoder().encode(JSON.stringify(body)));
    return { status: r.status, body: (await r.json()) as Record<string, unknown> };
  };
  it('is taken by key and by an older name, written as that name; one on no page is refused as such, not as unreadable', async () => {
    const { platform, store } = platformOf();
    const k = await deriveGrowerKeys(newGrowerKey());
    const g = { gid: k.id, token: k.token };
    const a = await send(platform, { ...g, name: 'J. Grower', report: report() });
    expect(a).toMatchObject({ status: 200, body: { ok: true, state: 'waiting', key: 'k339841', page: 'welwitschia-mirabilis', writtenAs: null } });
    expect(store.m.has(`growers/v1/report/${a.body.rid}.json`)).toBe(true);
    const b = await send(platform, { ...g, report: report({ draft: 'dcppppppppp', species: { key: 'k1', name: 'Anacampseros schmidtii' } }) });
    expect(b).toMatchObject({ status: 200, body: { key: 'k5', page: 'anacampseros-dinteri', writtenAs: 'Anacampseros schmidtii' } });
    const c = await send(platform, { ...g, report: report({ draft: 'ddppppppppp', species: { key: 'k1', name: 'Aloe commune' } }) });
    expect(c).toMatchObject({ status: 400, body: { field: 'species' } });
  });
  it('a lookup not read: "could not be read just now; nothing was posted", nothing stored', async () => {
    const { platform, store } = platformOf();
    await corpusNow(platform, noStatic);
    for (const k of [...store.m.keys()]) if (k !== manifestPath()) store.m.delete(k);
    const k = await deriveGrowerKeys(newGrowerKey());
    const r = await send(platform, { gid: k.id, token: k.token, name: 'J. Grower', report: report() });
    expect(r).toMatchObject({ status: 503, body: { error: 'The reference could not be read just now; nothing was posted.' } });
    expect([...store.m.keys()].some((x) => x.startsWith('growers/'))).toBe(false);
  });
});

describe("the device's rewrite of a JPEG without its metadata segments", () => {
  const seg = (m: number, body: number[]) => [0xff, m, 0, body.length + 2, ...body];
  const sof = seg(0xc0, [8, 0, 10, 0, 10, 1, 1, 0x11, 0]);
  const scan = [0xff, 0xda, 0, 8, 1, 1, 0, 0, 0x3f, 0, 0x12, 0xff, 0x00, 0x34, 0xff, 0xd9];
  const jpeg = (...segs: number[][]) => new Uint8Array([0xff, 0xd8, ...segs.flat(), ...sof, ...scan]);
  const jfif = seg(0xe0, [74, 70, 73, 70, 0]);
  it('a photograph with an APP1 block, as Safari is thought to write one, is refused as it is and taken once rewritten', () => {
    const safari = jpeg(jfif, seg(0xe1, [69, 120, 105, 102, 0, 0, 1, 2, 3, 4]), seg(0xe2, [73, 67, 67]), seg(0xfe, [104, 105]));
    expect(photoCheck(safari)).toMatchObject({ ok: false });
    const out = stripJpegMeta(safari);
    expect(photoCheck(out)).toMatchObject({ ok: true, width: 10, height: 10 });
    expect([...out]).toEqual([...jpeg(jfif)]); // the JFIF header, the frame, the scan and its bytes kept as they were
  });
  it('one with nothing to remove is the same bytes; what does not read as a JPEG is given back unchanged', () => {
    const plain = jpeg(jfif);
    expect(stripJpegMeta(plain)).toBe(plain);
    const riff = new TextEncoder().encode('RIFF....WEBPVP8 ');
    expect(stripJpegMeta(riff)).toBe(riff);
    const cut = jpeg(jfif, seg(0xe1, [1, 2, 3])).slice(0, 12);
    expect(stripJpegMeta(cut)).toBe(cut);
  });
});
