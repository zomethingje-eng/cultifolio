/**
 * Round 431 (an outside review of growers' reports): a report says only what is recorded or what its writer said.
 *
 * 1. "Bought as a plant" is said from the record only where the plant has a price; a seed, a cutting and a graft as recorded;
 *    a bulbil is not called a cutting. What a grower from memory chose stays theirs.
 * 2. The waterings by month: the months the log covers alone are named, the others said once to have no log; one month in
 *    its own words; the same in the card, its label and the copied text. A log over the whole year reads as it did.
 * 3. `nativeTo` shortened where two regions are long; the results page says it on each of several plants that share an
 *    everyday name, and its line of the figures' days counts only the rows with a figure.
 * 4. A report must say something: one rule for the form's Preview and the server's post.
 * 5. The card's three reports are among those the section opens with, a loss among them.
 * 6. A writer's news: up is said once; a line needed, a slip and a take-down are kept until it is posted again, withdrawn or
 *    put away, and one sent back again after that is said again.
 *
 * On b2741a37: FAILED (a gift titled "bought as a plant"; "Jan 0, Feb 0" of months with no log; no native range beside a
 * shared everyday name; a report of a month and a count accepted; no `cardThree`, no `keptOf`).
 */
import { describe, it, expect, vi } from 'vitest';
import type { Accession, PlantEvent, Sowing } from '$lib/db/types';
import { fromRecord, raisedOf } from '$lib/growers/from-record';
import { cardTitle, reportText, wateringMonths, wateringsWords } from '$lib/growers/card';
import { nativeTo } from '$lib/browse/row-words';
import { saysSomething, SAY_ONE } from '$lib/growers/says';
import { cardThree, orderReports } from '$lib/growers/sort';
import { glanceLines } from '$lib/growers/latest-rows';
import { answered, keptOf, newsOf, putAway, seenAs } from '$lib/growers/news';
import { SLIP, TOO_LITTLE } from '$lib/growers/slip';
import { deriveGrowerKeys, newGrowerKey } from '$lib/growers/key';
import { checkReport, type Report } from '$lib/growers/report';

vi.mock('$app/navigation', () => ({ beforeNavigate: () => {}, afterNavigate: () => {}, goto: async () => {}, invalidateAll: async () => {} }));
vi.mock('$lib/server/growers-species', () => ({ speciesMatch: async () => ({ page: null }), pagesOfKeys: async () => [] }));

const sp = { key: 'k1', name: 'Aloe ferox' };
const plant = (o: Partial<Accession> = {}): Accession => ({ id: 'p', acc: '1', taxonName: sp.name, status: 'growing', acquired: '2020-05-02', sourceForm: 'plant', ...o }) as Accession;
const ev = (d: string, t = 'water'): PlantEvent => ({ id: t + d, acc: 'p', d, t }) as PlantEvent;
const rec = (events: PlantEvent[], o: Partial<Accession> = {}) => fromRecord({ kind: 'growing', draft: 'dbppppppppp', written: '2026-12-26', species: sp, plant: plant(o), events, setting: 'greenhouse', hemisphere: 'north' });
const r = (o: Partial<Report> = {}): Report => ({ format: 5, draft: 'dbppppppppp', kind: 'growing', basis: 'memory', subject: 'plant', species: sp, written: '2026-12-26', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive' }, licence: 'CC-BY-4.0', ...o });
const temp = (c: number) => `${c} °C`;

describe('r431a 1: how a plant came, as recorded', () => {
  it('a plant got as a plant is not said to be bought; with a price it is', () => {
    expect(raisedOf(plant(), undefined)).toBeNull();
    expect(raisedOf(plant({ sourceFrom: 'A friend' }), undefined)).toBeNull();
    for (const price of ['', ' ', '0', '0.00', 'gift', 'free', 'swap for 2 offsets']) expect(raisedOf(plant({ price }), undefined), price).toBeNull();
    for (const price of ['£12', '4.50', '12 EUR']) expect(raisedOf(plant({ price }), undefined), price).toBe('bought');
    const x = rec([], { sourceFrom: 'A friend' });
    expect('raised' in x).toBe(false);
    expect(cardTitle(x).rest).not.toContain('bought');
  });
  it('the other forms as recorded, and no more', () => {
    expect(['seed', 'seedling', 'cutting', 'graft', null].map((sourceForm) => raisedOf(plant({ sourceForm }), undefined))).toEqual(['seed', 'seed', 'cutting', 'graft', null]);
    expect(['offset', 'division', 'leaf', 'cutting', 'bulbil'].map((motherHow) => raisedOf(plant({ motherHow }), undefined))).toEqual(['offset', 'division', 'cutting', 'cutting', null]);
    expect(raisedOf(undefined, { method: 'bulbil' } as Sowing)).toBeNull();
  });
});

describe('r431a 2: the waterings of the months the log covers', () => {
  it('one month, in its own words', () => {
    const x = rec([ev('2026-12-03'), ev('2026-12-20', 'repot')]);
    expect(wateringMonths(x)).toEqual([{ m: 11, n: 1 }]);
    expect(wateringsWords(x)).toBe('One watering recorded in December 2026');
  });
  it('several, in the order they came, the rest said once; a month of the log with none is none', () => {
    const x = rec([ev('2026-10-02', 'repot'), ev('2026-11-03'), ev('2026-11-20'), ev('2026-12-10')]);
    expect(checkReport(x).ok).toBe(true);
    expect(wateringsWords(x)).toBe('waterings by month, in a log from Oct 2026 to Dec 2026: Oct 0, Nov 2, Dec 1; none logged in the other months');
    const t = reportText({ ...x, words: 'Dry.' }, { name: 'A', posted: '2026-12-26T10:00:00Z', url: 'https://x/', temp });
    expect(t).toContain('Oct 0, Nov 2, Dec 1; none logged in the other months');
    expect(t).not.toContain('Jan 0');
    expect(wateringMonths(rec([ev('2025-11-03'), ev('2026-02-20')])).map((y) => y.m)).toEqual([10, 11, 0, 1]); // over a year's end
  });
  it("with the log's counts left out its reach is not known, so it is not named; the months are said as any other's (round 458)", () => {
    const { evidence: _e, ...x } = rec([ev('2026-11-03'), ev('2026-12-10')]);
    expect(wateringsWords(x as Report)).toBe('waterings by month, Nov 2026 to Dec 2026: Nov 1, Dec 1; none logged in the other months');
  });
  it('a whole year reads as it did', () => {
    expect(wateringsWords(rec([ev('2025-01-03'), ev('2026-12-10')]))).toBe('waterings by month, Jan 2025 to Dec 2026: Jan 1, Feb 0, Mar 0, Apr 0, May 0, Jun 0, Jul 0, Aug 0, Sep 0, Oct 0, Nov 0, Dec 1');
  });
});

describe('r431a 3: where each grows wild, beside a name several share', () => {
  it('two long regions are cut to the first and a count', () => {
    expect(nativeTo({ origin: ['Northwest Territories', 'Northwest European Russia', 'Peru', 'Chile'] })).toBe('native to Northwest Territories and 3 more');
    expect(nativeTo({ origin: ['Venezuela', 'Bolivia', 'Peru', 'Chile'] })).toBe('native to Venezuela, Bolivia and 2 more');
  });
  it('the results page says it on each', async () => {
    const hit = (slug: string, name: string, origin: string[], grown: number) => ({ key: slug, slug, name, family: 'Asteraceae', common: 'Curry plant', origin, grown, climate: 'ok', low: 1, rain: 500, rd: '2026-12-01' });
    const hits = [hit('helichrysum-italicum', 'Helichrysum italicum', ['Italy', 'Spain'], 90), hit('murraya-koenigii', 'Murraya koenigii', ['India'], 80), hit('helichrysum-thianschanicum', 'Helichrysum thianschanicum', ['Kazakhstan'], 70)];
    const { render } = await import('svelte/server');
    const page = (await import('../../src/routes/search/+page.svelte')).default;
    const html = (hs: typeof hits) => render(page, { props: { data: { q: 'curry plant', at: 0, page: 30, state: 'answered', wait: 0, browse: [], answer: { hits: hs, total: hs.length } } } as never }).body.replace(/<!--.*?-->/g, '');
    const three = html(hits);
    for (const w of ['native to Italy and Spain', 'native to India', 'native to Kazakhstan']) expect(three).toContain(`<b>Curry plant</b> · ${w}</span>`);
    expect(three).not.toContain('id="read-line"'); // no row shows a figure of a day
    expect(html(hits.slice(0, 1))).toContain('90 observations marked cultivated on iNaturalist');
  });
});

describe('r431a 4: a report says one thing at least', () => {
  it('words in any one box; not a loss or a time alone (round 458), nor what the log alone fills', async () => {
    const thin = rec([ev('2026-11-03'), ev('2026-12-10')], { sourceForm: 'seed' });
    expect(checkReport(thin).ok).toBe(true); // the document is a report's still (r406a)
    expect(saysSomething(thin)).toBe(false);
    for (const o of [{ words: 'Dry.' }, { wrong: 'Rot.' }, { waterWords: 'Weekly.' }, { lightWords: 'A south window.' }, { winterWords: 'Dry.' }, { tips: 'Go slow.' }] as Array<Partial<Report>>) expect(saysSomething({ ...thin, ...o }), JSON.stringify(o)).toBe(true);
    for (const o of [{ stoodMonths: 12 }, { kind: 'loss', status: { state: 'lost' } }] as Array<Partial<Report>>) expect(saysSomething({ ...thin, ...o }), JSON.stringify(o)).toBe(false);
    expect(saysSomething(r({ words: '  ', raised: 'seed', since: '2020-01' }))).toBe(false);
  });
  it('the server refuses it in the same words, and takes a loss with none', async () => {
    const { handlePost } = await import('$lib/server/growers');
    const k = await deriveGrowerKeys(newGrowerKey());
    const platform = { env: { COUNTERS: {}, STORE: {}, EDITOR_KEY_HASH: 'f'.repeat(64) } } as never;
    const send = async (report: Report) => { const a = await handlePost(platform, fetch, () => '203.0.113.9', new TextEncoder().encode(JSON.stringify({ gid: k.id, token: k.token, name: 'J. Grower', report }))); return { status: a.status, body: await a.json() }; };
    expect(await send(r({ raised: 'seed', since: '2020-01' }))).toMatchObject({ status: 400, body: { field: 'words', error: SAY_ONE } });
    expect(await send(r({ kind: 'loss', status: { state: 'lost' } }))).toMatchObject({ status: 400, body: { field: 'species' } }); // past the rule, stopped at the species this test has none of
  });
});

describe('r431a 5: the card and the section', () => {
  it("the card's three are `cardThree`, a loss among them", () => {
    const c = (rid: string, who: string, o: Partial<Report>, posted: string) => ({ rid, posted, updated: null, report: r({ words: 'Dry.', ...o }), grower: { id: who, name: who } });
    const xs = [c('a', 'a', { stoodMonths: 90 }, '2026-12-01'), c('b', 'b', { stoodMonths: 80 }, '2026-12-02'), c('c', 'c', { stoodMonths: 70 }, '2026-12-03'), c('lost', 'd', { kind: 'loss', status: { state: 'lost' } }, '2026-11-01')];
    expect(orderReports(xs, 'record').slice(0, 3).map((x) => x.rid)).toEqual(['a', 'b', 'c']);
    expect(cardThree(xs).map((x) => x.rid)).toEqual(['a', 'b', 'lost']);
    expect(glanceLines(xs).map((x) => x.rid)).toEqual(['a', 'b', 'lost']);
  });
});

describe("r431a 6: a writer's news", () => {
  const m = (rid: string, state: string, reason: string | null = null, updated: string | null = null) => ({ rid, state, reason, posted: '2026-12-20T10:00:00Z', updated, report: { species: { name: 'Aloe ferox' } } });
  const down = [m('up', 'live'), m('line', 'down', TOO_LITTLE), m('slip', 'down', SLIP), m('off', 'down', 'not about this plant')];
  it('up is news once; the others are kept, each in its kind', () => {
    expect(newsOf(down, {}).map((n) => n.rid)).toEqual(['up']);
    const rec = answered(down, { states: { line: 'waiting' } })!;
    expect(Object.fromEntries(keptOf(rec).map((n) => [n.rid, n.kind]))).toEqual({ line: 'line', slip: 'slip', off: 'down' });
    expect(keptOf(rec).every((n) => n.species === 'Aloe ferox' && n.href === '/growers/mine')).toBe(true);
    expect(rec.states.up).toBeUndefined(); // not yet said on a screen
    expect(answered(down, rec)).toBeNull(); // the same answer again writes nothing
    expect(keptOf(null)).toEqual([]);
  });
  it('until it is put away, posted again or withdrawn; sent back again it is said again', () => {
    const rec = answered(down, null)!;
    const away = { ...rec, ...putAway(rec) };
    expect(keptOf(away)).toEqual([]);
    expect(answered(down, away)).toBeNull();
    expect(keptOf(answered([m('line', 'down', TOO_LITTLE, '2026-12-24T10:00:00Z')], away)).map((n) => n.rid)).toEqual(['line']);
    expect(keptOf({ ...rec, ...seenAs(rec, 'line', 'waiting') }).map((n) => n.rid).sort()).toEqual(['off', 'slip']);
    expect(keptOf(answered([m('slip', 'withdrawn'), m('off', 'live')], rec))).toEqual([]);
  });
});
