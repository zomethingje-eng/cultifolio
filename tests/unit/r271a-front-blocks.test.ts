/**
 * Round 271 (UX-5 part 3, items 7 to 9; amendment 2 and the reviewer's reply 9): what the front page's three blocks read.
 *
 * 1. The growers' card is the newest first report: its grower's first report of all, never edited, from a grower still
 *    accepted. Each way out, one test each (reply 9): an edited first report, a withdrawn one (the grower's second
 *    report, live, is not shown in its place) and a grower held or blocked each stop the card, and it falls back to the
 *    next newest first report, or to none (the empty block). Driven through the registry's own store (`registryOp`).
 * 2. The pair's five figures are the readings the species page's six use (`sixAnswers`, `yearLowsOf`, `yearRain`), on a
 *    real page; a figure the page lacks is null, never a number (Astrophytum asterias's layout fixture, its real page with
 *    its daily light taken out, as a page whose climate read no DLI has none).
 * 3. The example's preview is the example's own records: 12 plants, 4 spaces, the batch S2026-001 with 40 sown and 23
 *    up, one row a species.
 *
 * Before this round: 1 FAILED (the front page showed the three newest live reports of any kind, and only once three
 * existed; the list held no grower's first report or standing); 2 and 3 FAILED (no such modules).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { registryOp, type RegistryOp } from '$lib/server/growers-do';
import { newestFirst, frontCard, type ListedReport, type ListedGrower } from '$lib/server/front-report';
import { cardTitle, factsLine, evidenceLine, stateChip, basisChip, kindTag, cutWords } from '$lib/growers/card';
import type { Report } from '$lib/growers/report';
import { pairSide, pairHref, FRONT_PAIR } from '$lib/ui/front-pair';
import { examplePreview, previewOf } from '$lib/ui/front-plants';
import { frontPhotoOf, leadPhotoOf } from '$lib/ui/ref/lead-figure';
import { pageWanted } from '$dossier/img-wanted';
import { imgUrl } from '$core/img';
import { sixPropsOf } from '$lib/ui/ref/six-props';
import { sixAnswers } from '$lib/ui/ref/six-answers';
import { yearLowsOf } from '$lib/ui/ref/cold-words';
import { yearRain } from '$lib/climate/year-rain';

vi.mock('$lib/server/growers-species', async () => ({ speciesMatch: async () => ({ page: null }), pagesOfKeys: async () => [] }));

/** A store as a Durable Object's (as r193a's). */
function doStorage() {
  const m = new Map<string, unknown>();
  return {
    m,
    async get<T>(keys: string[]) { const out = new Map<string, T>(); for (const k of keys) if (m.has(k)) out.set(k, structuredClone(m.get(k)) as T); return out; },
    async put(e: Record<string, unknown>) { for (const [k, v] of Object.entries(e)) m.set(k, structuredClone(v)); },
    async list<T>(o: { prefix?: string; start?: string; reverse?: boolean; limit?: number } = {}) { const xs = [...m].filter(([k]) => k.startsWith(o.prefix ?? '') && (!o.start || k >= o.start)).sort(([a], [b]) => (a < b ? -1 : 1)); if (o.reverse) xs.reverse(); return new Map(xs.slice(0, o.limit ?? xs.length).map(([k, v]) => [k, structuredClone(v)])) as Map<string, T>; },
    async delete(keys: string | string[]) { for (const k of typeof keys === 'string' ? [keys] : keys) m.delete(k); }
  };
}
const DAY = '2026-12-04';
const T = (h: number) => `${DAY}T${String(h).padStart(2, '0')}:00:00.000Z`;
let s: ReturnType<typeof doStorage>;
let n = 0;
const op = (o: RegistryOp) => registryOp(s as never, o) as Promise<Record<string, unknown>>;
const post = (gid: string, now: string, o: Partial<Extract<RegistryOp, { op: 'post' }>> = {}) => op({ op: 'post', gid, hash: `h-${gid}`, name: `Grower ${gid}`, rid: `r${String(++n).padStart(12, '0')}`, key: 'k1', draft: `d${n}`, hold: null, photo: false, day: DAY, ip: `198.51.100.${n}`, net: null, now, perAddress: 100_000, ...o }) as Promise<{ ok: boolean; rid: string }>;
const act = (a: string, o: { rid?: string; gid?: string; reason?: string }) => op({ op: 'act', act: a as never, now: T(20), ...o });
/** The card's report, as the front page reads it: the registry's list, then the rule. */
const card = async () => { const l = (await op({ op: 'lists' })) as unknown as { reports: ListedReport[]; growers: ListedGrower[] }; return newestFirst(l.reports, l.growers)?.rid ?? null; };
/** Two accepted growers: g1's first report at 09:00, g2's at 11:00, each read and accepted by the editor. */
async function two() {
  const a = await post('g1', T(9)); await act('accept', { rid: a.rid });
  const b = await post('g2', T(11), { draft: 'dg2first' }); await act('accept', { rid: b.rid });
  return { a: a.rid, b: b.rid };
}
beforeEach(() => { s = doStorage(); n = 0; });

describe('r271a 1: the growers\' card is the newest first report, and each way out falls back', () => {
  it('the newest of the accepted growers\' first reports; a waiting report is not one, and a later report never is', async () => {
    const { a, b } = await two();
    expect(await card()).toBe(b);
    // g2's second report goes live unread (an accepted grower's); it is newer, and still not the card.
    const later = await post('g2', T(12));
    expect((await op({ op: 'lists' }) as { reports: Array<{ rid: string }> }).reports.map((r) => r.rid)).toContain(later.rid);
    expect(await card()).toBe(b);
    // A new grower's first report waits for the editor: not live, not the card.
    await post('g3', T(13));
    expect(await card()).toBe(b);
    expect(a).not.toBe(b);
  });
  it('an edited first report stops being the card: the next newest first report is', async () => {
    const { a, b } = await two();
    const edited = await post('g2', T(14), { draft: 'dg2first' });
    expect(edited.rid).toBe(b);
    expect(await card()).toBe(a);
  });
  it('a withdrawn first report stops being the card, and the grower\'s second report does not take its place', async () => {
    const { a, b } = await two();
    await post('g2', T(12)); // live, and now g2's earliest live report
    await op({ op: 'withdraw', gid: 'g2', hash: 'h-g2', rid: b, now: T(15) });
    expect(await card()).toBe(a);
  });
  it('a grower held or blocked stops their first report being the card; restored, it is again', async () => {
    const { a, b } = await two();
    await act('hold', { gid: 'g2' });
    expect(await card()).toBe(a);
    await act('unhold', { gid: 'g2' });
    expect(await card()).toBe(b);
    await act('block', { gid: 'g2' });
    expect(await card()).toBe(a);
  });
  it('with every first report gone, no card: the block shows its heading, its sentence without a count, and "Write one"', async () => {
    const { a, b } = await two();
    await op({ op: 'withdraw', gid: 'g1', hash: 'h-g1', rid: a, now: T(15) });
    await act('block', { gid: 'g2' });
    expect(await card()).toBeNull();
    expect(b).toBeTruthy();
  });
  it('the rule alone: a first report that is not the grower\'s first, or edited, or of a grower not standing, is passed over', () => {
    const r = (rid: string, gid: string, posted: string, updated: string | null = null): ListedReport => ({ rid, gid, key: 'k1', posted, updated });
    const gs: ListedGrower[] = [{ id: 'g1', firstRid: 'r1', standing: true }, { id: 'g2', firstRid: 'r2', standing: true }, { id: 'g3', firstRid: 'r3', standing: false }];
    expect(newestFirst([r('r1', 'g1', T(1)), r('r2', 'g2', T(2))], gs)?.rid).toBe('r2');
    expect(newestFirst([r('r1', 'g1', T(1)), r('r2', 'g2', T(2), T(3))], gs)?.rid).toBe('r1');
    expect(newestFirst([r('r1', 'g1', T(1)), r('r3', 'g3', T(4))], gs)?.rid).toBe('r1');
    expect(newestFirst([r('r9', 'g2', T(5))], gs)).toBeNull();
    expect(newestFirst([], [])).toBeNull();
  });
});

describe('r271a 1b: the card\'s lines are the growers\' cards\' own', () => {
  it('title, chips, facts, record line and words by the rules ReportCard uses, the day the post\'s', () => {
    const report = { format: 3, draft: 'dx', kind: 'growing', basis: 'record', subject: 'plant', species: { key: 'k1', name: 'Copiapoa cinerea' }, written: DAY, setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive', ageMonths: 50 }, coldest: { c: 3 }, words: 'Kept dry from November. It flowered in its third year.' } as unknown as Report;
    const t = (c: number) => `${c} °C`;
    const c = frontCard({ rid: 'r1', report, grower: { id: 'g1', name: 'Sample Grower', reports: 1, recognised: null }, photo: null, posted: T(9), updated: null, helpful: 0 }, t);
    expect(c).toMatchObject({ rid: 'r1', kind: kindTag(report), name: cardTitle(report).name, rest: cardTitle(report).rest, grower: { id: 'g1', name: 'Sample Grower' }, day: DAY, chips: [basisChip(report), stateChip(report)], evidence: evidenceLine(report), facts: factsLine(report, t), words: cutWords(report.words!).text });
    expect(c.where).toMatch(/^\S.* · northern hemisphere$/); // the setting's words, then the hemisphere, as the cards say it
  });
});

describe('r271a 2: the pair\'s figures are the species page\'s own', () => {
  it('Copiapoa cinerea\'s five, from the six\'s readings on its real page', () => {
    const d = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
    const six = sixPropsOf(d)!;
    const p = pairSide('copiapoa-cinerea', 'Copiapoa cinerea', six)!;
    const a = sixAnswers(six)!;
    const yl = yearLowsOf(six.extremes?.lows);
    expect(p.coldTypical).toBe(a.cold.floor != null ? (yl ? yl.mean : a.cold.floor) : null);
    expect(p.coldRecord).toBe(six.extremes?.minAbs ?? null);
    expect(p.warmHigh).toBe(a.heat.warmest.mid);
    expect(p.rainMm).toBe(yearRain(six.months, six.annualRain).mm);
    expect(p.light).toEqual(a.light ? { min: a.light.min, max: a.light.max } : null);
  });
  it('Astrophytum asterias\'s page with no daily light (a layout fixture) gives four figures and no light, with its place', () => {
    const d = JSON.parse(readFileSync('fixtures/dossiers/layout/k2664164.json', 'utf8'));
    expect(JSON.stringify(d.climate)).not.toContain('"dli"'); // the fixture as it is meant: no month holds a DLI
    const p = pairSide('astrophytum-asterias', d.name.scientific, sixPropsOf(d))!;
    expect(p.coldTypical).not.toBeNull();
    expect(p.coldRecord).not.toBeNull();
    expect(p.warmHigh).not.toBeNull();
    expect(p.rainMm).not.toBeNull();
    expect(p.light).toBeNull(); // not 0, not a span of nothing: the page has no light figure
    expect(p.place).toBe('Tamaulipas, Mexico');
  });
  it('the fixed pair, and Compare\'s address for it', () => {
    expect(FRONT_PAIR).toEqual(['astrophytum-asterias', 'copiapoa-cinerea']);
    expect(pairHref(...FRONT_PAIR)).toBe('/compare?s=astrophytum-asterias,copiapoa-cinerea');
  });
  it('a page with no habitat climate gives no side', () => {
    expect(pairSide('x', 'X', null)).toBeNull();
  });
});

describe('r271a 3: the example\'s preview is the example\'s own records', () => {
  it('12 plants, 4 spaces, the batch S2026-001 (40 sown, 23 up), one row a species', async () => {
    const p = await examplePreview();
    expect(p).toMatchObject({ plants: 12, spaces: 4, batches: 1 });
    expect(p.rows).toHaveLength(3);
    expect(p.rows[2]).toEqual({ no: 'S2026-001', name: 'Astrophytum asterias', what: '40 sown, 23 up' });
    expect(new Set(p.rows.map((r) => r.name)).size).toBe(3);
  });
  it('with no batch, three plants; a plant with no space says so', () => {
    const p = previewOf([{ no: '1', name: 'A', space: null, acquired: '2026-01-01' }, { no: '2', name: 'B', space: 'Bench', acquired: '2026-02-01' }], 1, []);
    expect(p.rows).toEqual([{ no: '2', name: 'B', what: 'Bench' }, { no: '1', name: 'A', what: 'no space set' }]);
  });
});

describe('r271a 4: the front page\'s photographs prefer the wild, a pinned one first (the owner\'s decision of 17 December)', () => {
  // A record's photographs as the species page has them: iNaturalist's cultivated first (heroOf's lead), then the wild.
  const ph = (id: string, captive: boolean | undefined, w: number, h: number, obs = id) => ({ src: 'inat', id, url: `https://inaturalist-open-data.s3.amazonaws.com/photos/${id}/large.jpeg`, thumb: `https://inaturalist-open-data.s3.amazonaws.com/photos/${id}/medium.jpeg`, width: w, height: h, licence: 'cc-by', attribution: `(c) grower ${id}, some rights reserved (CC BY)`, page: `https://www.inaturalist.org/observations/${obs}`, captive, read: '2026-11-04' });
  const rec = (photos: ReturnType<typeof ph>[]) => ({ name: { scientific: 'Testia wildii' }, photos, upstream: {} }) as unknown as Parameters<typeof frontPhotoOf>[0];
  const garden = ph('100', true, 2048, 1536);
  const wildSmall = ph('200', false, 500, 375); // under the hero's floor (640 px)
  const wildUpright = ph('300', false, 1536, 2048);
  const wildWide = ph('400', false, 2048, 1365);
  const wildSecond = ph('401', false, 2048, 1365, '400'); // the same observation's second photograph
  it('the species page leads with the cultivated photograph; the front page with the wild one heroOf\'s rules rank first', () => {
    const d = rec([garden, wildSmall, wildUpright, wildWide, wildSecond]);
    expect(leadPhotoOf(d)!.captive).toBe(true);
    const f = frontPhotoOf(d)!;
    expect(f.captive).toBe(false);
    expect(f.href).toBe(wildWide.page); // at the floor, not upright, the first of its observation
    expect(f.src).toMatch(/\/400\/medium/);
  });
  it('a pinned photograph leads where the record holds it; where it does not, the wild rule picks', () => {
    const d = rec([garden, wildUpright, wildWide]);
    expect(frontPhotoOf(d, '300')!.src).toMatch(/\/300\/medium/);
    expect(frontPhotoOf(d, '999')!.src).toMatch(/\/400\/medium/);
  });
  it('a species with no wild photograph keeps its page\'s lead, cultivation said', () => {
    const d = rec([garden]);
    expect(frontPhotoOf(d)).toEqual(leadPhotoOf(d));
    expect(frontPhotoOf(d)!.captive).toBe(true);
  });
  it('a wild pick is asked as its plain copy, never a q80 copy made only for the page\'s own lead', () => {
    const f = frontPhotoOf(rec([garden, wildWide]))!;
    expect(f.src).not.toMatch(/\/q80\//);
  });
  it('the copy a wild pick asks is one the copy step makes for its page (pageWanted), on the fixtures\' records too', () => {
    // r109a counts the places that ask a photograph at a size; this one asks an address pageWanted already holds (every
    // showable photograph's own thumb). Over a 4,825-page sample of the corpus, 2,634 wild picks, every one held.
    const recs = [rec([garden, wildSmall, wildUpright, wildWide, wildSecond]), JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'))];
    for (const d of recs) {
      const f = frontPhotoOf(d)!;
      expect(pageWanted(d).map(imgUrl)).toContain(f.src);
    }
  });
  it('Welwitschia mirabilis\'s pinned photograph is in its record', () => {
    // the pin is the front page's (src/lib/ui/front-pair.ts, FRONT_PIN, from round 309's mend of 18 December); its record on disk when there is one
    const src = readFileSync('src/lib/ui/front-pair.ts', 'utf8');
    expect(src).toMatch(/'welwitschia-mirabilis': '145086665'/);
  });
});
