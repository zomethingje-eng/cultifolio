/**
 * Round 432 (an outside review): ferns, horsetails and clubmosses bear spores, not flowers and seed. Proves:
 *
 * 1. `isSporePlant` knows the 25 fern and lycophyte families Kew's file names, and no family that flowers or bears cones.
 * 2. A batch of spores is recorded whole: its count is the pots sown, so more young plants than pots can be counted and
 *    potted, no share is worked out of the pots, and a plant potted up is a sporeling of the spores' provenance.
 * 3. An app of the build before (tests/unit/r87b-old, the log as round 86 had it) folds the new word as it stands: no
 *    change refused, nothing left out, the batch kept.
 * 4. The words read off a method: the way in from a species page, Today's first count, a grower's report (its raising, no
 *    "sown" that would be read as spores, "of" the young plants lost), the front's preview, the batches' sheet.
 * 5. The species page's server: a fern's page says it is one and gets no flowering time of a flora and no line of the
 *    closed list on it; the JSON holds no flowering count. A cactus's page is as it was.
 *
 * On b2741a37: every test FAILED (no such module, method or word: "Sow seed" and "from a cutting" for a fern).
 */
import { describe, it, expect, vi } from 'vitest';
import type { Change } from '$core/log';
import { materialise, live, readChanges, changeError, type Record_ } from '$core/log';
import * as old from './r87b-old/log-r86';

const mem: { changes: Change[]; meta: Map<string, unknown> } = { changes: [], meta: new Map() };
vi.mock('$lib/db/vault', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const m: any = { allChanges: async () => [...mem.changes], appendChanges: async (c: Change[]) => { mem.changes.push(...c); return { kept: c, replaced: [] }; }, getMeta: async (k: string) => mem.meta.get(k), setMeta: async (k: string, v: unknown) => void mem.meta.set(k, v), deviceId: async () => 'testdevice', requestPersistence: async () => true };
  m.appendChangesClaiming = async (_k: string, known: Set<string>, build: (s: Set<string>) => { changes: Change[]; result: unknown }) => { const b = build(new Set(known)); await m.appendChanges(b.changes); return b.result; };
  Object.assign(m, { onOtherTabWrite: () => () => {}, readFold: async () => undefined, writeFold: async () => false, foldGen: async () => 0, dropFold: async () => {}, parkStamps: async (st: string[]) => st, lastArrival: async () => 0, arrivalsAfter: async () => ({ changes: [...mem.changes], seq: 0, gen: 0 }), changeKeys: async () => mem.changes.map((c) => c.t), changesByKeys: async (ts: string[]) => mem.changes.filter((c) => ts.includes(c.t)), updateMeta: async (k: string, fn: (had: unknown) => unknown) => { const next = fn(mem.meta.get(k)); mem.meta.set(k, next); return next; }, changesOf: async (kind: string, id: string) => mem.changes.filter((c) => c.kind === kind && c.id === id), announceSyncForgotten: () => {} });
  return m;
});

/** The fixture's two plants, Copiapoa humilis standing for a fern. */
vi.mock('$lib/server/dossiers', async (real) => {
  const m = await real<typeof import('$lib/server/dossiers')>();
  return { ...m, getDossier: async (...a: Parameters<typeof m.getDossier>) => { const d = await m.getDossier(...a); return d?.slug === 'copiapoa-humilis' ? { ...d, name: { ...d.name, family: 'Aspleniaceae' }, flowering: { source: 'gbif', keys: [], months: Array(12).fill(0), doi: '10.15468/x', made: '2026-12-08', read: '2026-12-09' } } : d; } };
});

const { collection } = await import('$lib/db/collection.svelte');
const { isSporePlant, SPORE_FAMILIES } = await import('../../src/lib/core/spore-plant');
const { PROP_METHODS } = await import('$lib/db/types');
const { waysFor } = await import('$lib/ui/grow/ways');
const { firstUpWords } = await import('$lib/ui/grow/firsts');
const { raisedOf, fromRecord } = await import('$lib/growers/from-record');
const { raisedWords, aboutFacts } = await import('$lib/growers/card');
const { checkpointsOf } = await import('$lib/ui/grow/checkpoints');
const { batchesCsv } = await import('$lib/backup/backup');
const { batchMoments } = await import('$lib/growers/moments');
const { load } = await import('../../src/routes/species/[slug]/+page.server');
const { GET } = await import('../../src/routes/api/dossier/[key]/+server');

describe('1. the families', () => {
  it('the 25 of ferns and lycophytes, and none that flowers or bears cones', () => {
    expect(SPORE_FAMILIES.size).toBe(25);
    for (const f of ['Polypodiaceae', 'Aspleniaceae', 'Pteridaceae', 'Cyatheaceae', 'Equisetaceae', 'Psilotaceae', 'Ophioglossaceae', 'Marattiaceae', 'Selaginellaceae', 'Lycopodiaceae', 'Isoetaceae', 'Salviniaceae', 'Marsileaceae']) expect(isSporePlant(f), f).toBe(true);
    for (const f of ['Cactaceae', 'Cupressaceae', 'Zamiaceae', 'Cycadaceae', 'Ginkgoaceae', 'Welwitschiaceae', 'Ephedraceae', 'Asparagaceae', 'Gigaspermaceae', '', null, undefined]) expect(isSporePlant(f), String(f)).toBe(false);
  });
});

describe('2. a batch of spores', () => {
  it('is offered to every plant, beside seed', () => {
    expect(PROP_METHODS.find((m) => m.k === 'spore')).toEqual({ k: 'spore', label: 'Spores', unit: 'pots', veg: false });
  });
  it('counts pots: forty up from two pots, potted, with no share', async () => {
    await collection.load();
    const s = await collection.addSowing({ taxonName: 'Asplenium nidus', method: 'spore', sown: '2026-01-10', count: 2, provenance: 'wild', sourceFrom: 'a spore exchange' });
    await collection.addEvent({ acc: s.id, d: '2026-05-01', t: 'germinate', n: 40 });
    expect(collection.sowingStats(s.id)).toMatchObject({ germinated: 40, remaining: 40, rate: null, overdrawn: 0 });
    const made = await collection.potUp(s.id, 3, { date: '2026-08-01' });
    expect(made.map((a) => [a.sourceForm, a.provenance, a.sourceFrom])).toEqual(Array(3).fill(['sporeling', 'f1', 'a spore exchange']));
    expect(raisedOf(made[0], undefined)).toBe('spore');
    expect(batchesCsv([s as never], new Map())).toContain(',spore,');
    const seed = await collection.addSowing({ taxonName: 'Copiapoa cinerea', method: 'seed', sown: '2026-01-10', count: 50 });
    await collection.addEvent({ acc: seed.id, d: '2026-02-01', t: 'germinate', n: 40 });
    expect(collection.sowingStats(seed.id).rate).toBe(0.8);
  });
});

describe('3. the build before reads it', () => {
  it('folds the word as it stands, and keeps the batch', () => {
    let wall = 1789520000000;
    const rec = (kind: string, id: string, f: Record<string, unknown>) => Object.entries(f).map(([field, value]) => ({ t: `${wall++}-0000-aaaaaaaaaaaa`, kind, id, field, value }) as Change);
    const log = [...rec('sowing', 's1', { no: 'S2026-001', taxonName: 'Asplenium nidus', method: 'spore', sown: '2026-01-10', count: 2, status: 'active' }), ...rec('event', 'e1', { acc: 's1', d: '2026-05-01', t: 'germinate', n: 40 }), ...rec('accession', 'r1', { acc: '2026-0001', taxonName: 'Asplenium nidus', status: 'growing', sowingId: 's1', sourceForm: 'sporeling' })];
    for (const c of log) { expect((old as unknown as { changeError: typeof changeError }).changeError(c)).toBeNull(); expect(changeError(c)).toBeNull(); }
    const was = (old as unknown as { materialise: typeof materialise }).materialise(log).state, is = materialise(log).state;
    expect(live<Record_ & { method: string; count: number }>(was, 'sowing')).toMatchObject([{ method: 'spore', count: 2 }]);
    expect([...was.values()]).toEqual([...is.values()]);
    expect(readChanges(log as never)).toBeTruthy();
  });
});

describe('4. the words', () => {
  it('the way in from a species page', () => {
    const way = (spore: boolean) => waysFor({ name: 'Asplenium nidus', gbif: 1, spore }).find((w) => w.href.startsWith('/propagation'))!;
    expect([way(true).title, way(true).href]).toEqual(['Sow spores', '/propagation/new?species=Asplenium%20nidus&key=1&method=spore']);
    expect([way(false).title, way(false).href]).toEqual(['Sow seed', '/propagation/new?species=Asplenium%20nidus&key=1']);
  });
  it('the first count, and the moment', () => {
    expect(firstUpWords('spore')).toBe('First young plants up');
    const b = { veg: false, failed: false, restored: false, lossAsked: false };
    expect(batchMoments({ ...b, germinated: 3, potted: 1, pots: true } as never)[0].text).toBe('Young plants potted up. Write up how you raised them?');
    expect(batchMoments({ ...b, germinated: 3, potted: 0, pots: true } as never)[0].text).toBe('First young plants recorded. Write up how you sowed the spores?');
    expect(batchMoments({ ...b, germinated: 3, potted: 1 } as never)[0].text).toBe('Seedlings potted up. Write up how you raised them?');
  });
  it('a checkpoint has no share of the pots', () => {
    expect(checkpointsOf([{ id: 'e', acc: 's', d: '2026-05-01', t: 'germinate', n: 40 } as never], null)[0].pct).toBeNull();
  });
  it('a report', () => {
    const batch = { id: 's1', no: 'S2026-001', taxonName: 'Asplenium nidus', method: 'spore', sown: '2026-01-10', count: 2, status: 'active', germinated: 40, lost: 25 };
    expect(raisedOf(undefined, batch as never)).toBe('spore');
    expect(raisedWords('spore')).toBe('from spores');
    const x = { batch, events: [{ id: 'e', acc: 's1', d: '2026-05-01', t: 'germinate', n: 40 }], written: '2026-09-01', species: { key: 'k1', name: 'Asplenium nidus' }, hemisphere: 'north', draft: 'd' };
    const grew = fromRecord({ ...x, kind: 'growing' } as never), lost = fromRecord({ ...x, kind: 'loss' } as never);
    expect(grew.raised).toBe('spore');
    expect(grew.germination).toMatchObject({ up: 40 });
    expect(grew.germination).not.toHaveProperty('sown');
    expect(lost.count).toEqual({ lost: 25, of: 40 });
    expect(aboutFacts({ ...grew, setting: 'greenhouse' } as never).slice(0, 2)).toEqual(['from spores', 'sown Jan 2026, by their own log']); // round 458: among the facts
  });
});

describe('5. the server', () => {
  const cookies = { get: () => undefined, getAll: () => [], set: () => {}, delete: () => {}, serialize: () => '' };
  const page = async (slug: string) => { const url = new URL(`https://x/species/${slug}`); return (await load({ params: { slug }, platform: undefined, fetch: async () => new Response(null, { status: 404 }), setHeaders: () => {}, cookies, request: new Request(url), url, getClientAddress: () => '1.2.3.4', locals: {}, isDataRequest: false } as never)) as { spore?: true; flowerRows?: string; askedHtml?: string }; };
  it("a fern's page says it is one, with no flowering line; a cactus's as it was", async () => {
    const fern = await page('copiapoa-humilis'), cactus = await page('copiapoa-cinerea');
    expect([fern.spore, cactus.spore]).toEqual([true, undefined]);
    expect([fern.flowerRows, fern.askedHtml ?? ''].join()).not.toMatch(/flower/i);
  });
  it('the JSON has no flowering count for a fern', async () => {
    const get = async (key: string) => (await GET({ params: { key }, platform: undefined, fetch: async () => new Response(null, { status: 404 }), url: new URL(`https://x/api/dossier/${key}`), getClientAddress: () => '1.2.3.4' } as never)).json() as Promise<{ name: { family: string } }>;
    expect(await get('k2735990')).not.toHaveProperty('flowering');
    expect((await get('k2735990')).name.family).toBe('Aspleniaceae');
  });
});
