/**
 * Round 414 (docs/REVIEW-ROUND-414.md; the reviewer's replies 109 to 111): CHELSA's rain beside the gauges of northern
 * Chile. Proves:
 *
 * 1. The rule: half or more of the cells in the strip is `high`, and nothing else is; the strip ends at 27.15° S; the map's
 *    own region is asked, so a town over the border is not in it.
 * 2. A search row, a Related tile, a browse row, the CSV, the genus sheet and the tracker's sheet say "reads high" after the
 *    rain, and a page without the mark says it in none of them.
 * 3. The brief, the descriptions, the shared card, the season's sentences, "Another species", the reader's own location,
 *    a hybrid's parents and Compare's opening pairs say it too, and nothing of it on another page.
 * 4. A marked page has no place among the others' rain, and is not counted in it.
 * 5. The species page, drawn: the card's line and the sheet's sentences where it reads high, and neither elsewhere. Compare:
 *    under the marked plant's rain alone.
 *
 * On 7af2fb4f: 1 to 5 FAILED (no `$climate/rain-gauges`; the rain alone in each).
 */
import { describe, it, expect, afterAll } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { _forgetIndex } from '$lib/server/dossiers';
import { gaugesOf } from '$climate/rain-gauges';
import { gaugeLandOf } from '$dossier/build';
import { regionTester, SHAPES_FILE, type ShapesFile } from '$dossier/tdwg-shapes';
import { gaugeWords, HIGH_CARD, HIGH_SHEET } from '$core/rain-gauge-words';
import { rowFigures } from '$lib/browse/row-words';
import { rowRun } from '$lib/browse/row-run';
import { pairLine } from '$lib/browse/compare-pairs';
import { figuresOf } from '$dossier/lookups';
import { figuresOf as placesOf } from '$dossier/positions';
import { sheetOf } from '$dossier/sheet';
import { speciesLines } from '$climate/lens-spaces';
import { outdoorsLines } from '$climate/lens-outdoors';
import { habitatMonth } from '$climate/habitat-month';
import { climateCardSvg } from '$lib/share/card';
import { parentPage } from '$lib/ui/ref/links-words';
import { briefDescription, habitatBrief } from '$lib/ui/ref/brief';
import { speciesDescription, climateOnlyDescription } from '$lib/ui/ref/head';
import { cultivationSheet } from '$core/sheet';
import { noOfferWords } from '$core/season';
import { parseDossier } from '$dossier/schema';
import { browseView } from '$lib/browse/load.server';
import { browseCsv } from '$lib/browse/csv';
import { browseTableOf } from '$lib/browse/table';
import { prepared, allRows, EMPTY } from '$lib/browse/engine';
import { load as sheetLoad } from '../../src/routes/genus/[slug]/sheet/+page.server';
import { load as speciesLoad } from '../../src/routes/species/[slug]/+page.server';
import { fixtureWithout, platform, noStatic, eventFor } from './helpers/index-of-before';
import { mount, stopMounting } from './helpers/mount';

const INDEX = JSON.parse(readFileSync('fixtures/dossiers/index.json', 'utf8')) as Array<{ key: string; slug: string }>;
const raw = (slug: string) => JSON.parse(readFileSync(`fixtures/dossiers/s/v3/${INDEX.find((e) => e.slug === slug)!.key}.json`, 'utf8'));
const dossier = (slug: string, gauges?: 'high') => { const d = raw(slug); return parseDossier({ ...d, climate: { ...d.climate, ...(gauges ? { gauges } : {}) } }); };
const temp = (c: number) => `${c.toFixed(1)} °C`, mm = (n: number) => `${Math.round(n)} mm`;
type C = { months: never; p10: never; p90: never; cells: number; records: number; extremes: never; annualRain: { p50: number } | null; at: { lat: number } };

describe('r414a 1: the rule', () => {
  const at = (...lats: number[]) => lats.map((lat) => ({ lat, lon: -69 }));
  const all = () => true;
  it('half or more, up to the last gauge that agrees', () => {
    expect(gaugesOf(at(-20, -21, -30, -31), all)).toEqual({ gauges: 'high' });
    expect(gaugesOf(at(-20, -30, -31), all)).toBeNull();
    expect([gaugesOf(at(-27.125), all), gaugesOf(at(-27.175), all), gaugesOf(at(-16.9), all)]).toEqual([{ gauges: 'high' }, null, null]);
    // The stretch with no gauge: counted where the mark rests on it, and not where the page has half or more of its cells beside gauges.
    expect([gaugesOf(at(-24.5), all), gaugesOf(at(-20, -24.5, -24.6, -30), all), gaugesOf(at(-20, -24.5), all)]).toEqual([{ gauges: 'high', gaugeGap: 1 }, { gauges: 'high', gaugeGap: 2 }, { gauges: 'high' }]);
    expect([gaugesOf(at(-20), () => false), gaugesOf([], all)]).toEqual([null, null]);
  });
  it("the map's own region: the stations' towns in, a town of Peru, of Bolivia and of Argentina out", () => {
    const land = gaugeLandOf(regionTester(JSON.parse(readFileSync(SHAPES_FILE, 'utf8')) as ShapesFile)).gaugeLand!;
    const says = (lat: number, lon: number) => gaugesOf([{ lat, lon }], land)?.gauges ?? null;
    expect([says(-18.35, -70.33), says(-22.5, -68.9), says(-23.45, -70.44), says(-23.68, -68.07), says(-25.4, -70.48)]).toEqual(['high', 'high', 'high', 'high', 'high']); // Arica, Calama, Antofagasta, Peine, Taltal
    expect([says(-18.01, -70.25), says(-20.46, -66.83), says(-24.79, -65.41), says(-27.37, -70.33)]).toEqual([null, null, null, null]); // Tacna, Uyuni, Salta, Copiapó
    expect(gaugeLandOf(undefined)).toEqual({});
  });
  it('the words: a line on the card and the words on its sheet where it reads high', () => {
    expect(gaugeWords({ gauges: 'high', cells: 25 })).toMatchObject({ card: HIGH_CARD, sheet: HIGH_SHEET });
    const gap = gaugeWords({ gauges: 'high', gaugeGap: 13, cells: 25 })!.sheet;
    expect(gap).toContain('behind Arica. 13 of the 25 grid cells here lie in a stretch of about 190 km where none of them stands; the nearest are to its north and to its south. So the rain here');
    expect(gaugeWords({ gauges: 'high', gaugeGap: 8, cells: 8 })!.sheet).toContain('Arica. All 8 grid cells here lie');
    expect(gaugeWords({ cells: 8 })).toBeNull();
  });
});

describe('r414a 2: rows, tiles, files', () => {
  it('a search row, a Related tile, a browse row', () => {
    expect(rowFigures({ climate: 'ok', low: 6.7, rain: 50, wet: 1 }, 'metric')).toBe('record low 6.7\u00a0°C · 50\u00a0mm of rain a year, reads high');
    expect(figuresOf({ rain: 50, wet: 1 } as never)).toEqual({ rain: 50, wet: 1 });
    expect(figuresOf({ wet: 1 } as never)).toEqual({});
    const w = { lows: true, low: temp, rain: mm, fmt: String, yours: false }, r = { climateKnown: true, climateCell: '', low: 2, night: 3, rain: 62, yr: 'winter' as const, grown: null };
    expect(rowRun({ ...r, wet: true }, w).join(' ')).toContain('62 mm of rain a year, reads high · ');
    expect(rowRun(r, w).join(' ')).not.toContain('high');
  });
  it('every reader of the index hands it on: browse, the CSV, the genus sheet, the nearest climates', async () => {
    const c = fixtureWithout([]);
    (c.idx!.find((e) => e.slug === 'copiapoa-cinerea') as { wet?: 1 }).wet = 1;
    const v = (await browseView(c, platform, noStatic, new URL('https://cultifolio.com/browse'))).view;
    expect(v.items.filter((x) => x.wet).map((x) => x.slug)).toEqual(['copiapoa-cinerea']);
    const p = prepared(browseTableOf(c.idx as never));
    const lines = browseCsv(p, allRows(p, { ...EMPTY, sort: 'az' }), '2026-12-26').slice(1).split('\r\n').filter(Boolean).map((l) => l.split(','));
    const at = lines[0].indexOf('rain_reads_high');
    expect(lines[0][at - 1]).toBe('rain_mm_year');
    expect(lines.slice(1).filter((l) => l[at] === 'yes').map((l) => l[0])).toEqual(['Copiapoa cinerea']);
    const sheet = (await sheetLoad(eventFor(c, '/genus/copiapoa/sheet', { slug: 'copiapoa' }))) as { rows: Array<{ slug: string; wet?: true }> };
    expect(sheet.rows.map((r) => [r.slug, !!r.wet]).sort()).toEqual([['copiapoa-cinerea', true], ['copiapoa-humilis', false]]);
    c.idx!.find((e) => e.slug === 'copiapoa-humilis')!.near = [c.bySlug!.get('copiapoa-cinerea')!];
    const page = (await speciesLoad(eventFor(c, '/species/copiapoa-humilis', { slug: 'copiapoa-humilis' }))) as unknown as { near: Array<{ slug: string; wet?: 1 }> };
    expect(page.near.map((s) => [s.slug, s.wet])).toEqual([['copiapoa-cinerea', 1]]);
  });
  it("the tracker's sheet of the species, and its month", () => {
    const s = (g?: 'high') => sheetOf(dossier('copiapoa-cinerea', g));
    expect((['high', undefined] as const).map((g) => (s(g).climate as { gauges?: string }).gauges)).toEqual(['high', undefined]);
    expect([habitatMonth(s('high'), 6, -30)!.high, habitatMonth(s(), 6, -30)!.high]).toEqual([true, undefined]);
  });
});

describe('r414a 3: every sentence with the year of rain', () => {
  const texts = (g?: 'high') => {
    const d = dossier('copiapoa-cinerea', g), c = d.climate as never as C;
    const brief = { name: 'Copiapoa cinerea', months: c.months, annualRain: c.annualRain, gauges: g ?? null, extremes: null, hardiness: null } as never;
    const head = { name: d.name, common: null, climate: { status: 'ok', months: c.months, records: c.records, extremes: null, annualRain: { p50: 72 }, gauges: g ?? null }, native: 1, photos: 0, summary: false } as never;
    const sheet = cultivationSheet({ scientific: 'Copiapoa cinerea', months: c.months, lat: c.at.lat, readerLat: null, gauges: g ?? null });
    return {
      brief: habitatBrief(brief, 'metric')!.text,
      search: briefDescription({ ...(brief as object), annualRain: { p50: 72 } } as never, 'metric')!,
      head: speciesDescription(head), only: climateOnlyDescription(head)!,
      card: climateCardSvg({ name: 'Copiapoa cinerea', origin: ['Chile North'], slug: d.slug, cells: c.cells, records: c.records, gauges: g ?? null, annualRain: { p50: 72 }, climate: { months: c.months, p10: c.p10, p90: c.p90, cells: c.cells, extremes: c.extremes } }),
      sheet: sheet.rows.filter((r) => r.k === 'Rain' || r.k === 'Its year').map((r) => `${r.s} ${r.short} ${r.plain?.lead ?? ''}`).join(' '),
      offer: noOfferWords(sheet.year)!
    };
  };
  it('marked where it reads high, and in no other page', () => {
    const high = texts('high');
    for (const [k, t] of Object.entries(high)) expect(t, k).toContain('reads high');
    expect(high.search.length).toBeLessThanOrEqual(160);
    expect(high.brief).toMatch(/ gets \d+\smm of rain a year[^.]* \(reads high\)/);
    expect(high.offer).toMatch(/mm of rain in the median year \(reads high\), and one is named/);
    for (const [k, t] of Object.entries(texts())) expect(t, k).not.toContain('reads high');
  });
  it('beside another plant and beside where the reader grows', () => {
    const c = dossier('copiapoa-cinerea').climate as never as { months: Array<{ tmax: number; tmin: number; precipMm: number }> };
    const two = (x: object) => speciesLines({ name: 'A', other: 'B', habitat: c.months, theirs: c.months, yearMm: 62, theirYearMm: 300, floorC: null, theirFloorC: null, temp, mm, ...x }).find((l) => l.k === 'rain')!.text;
    expect([two({}), two({ high: true }), two({ theirHigh: true })]).toEqual(['Rain a year: 300 mm for B; 62 mm for A.', 'Rain a year: 300 mm for B; 62 mm for A, reads high.', 'Rain a year: 300 mm for B, reads high; 62 mm for A.']);
    const mine = (high?: boolean) => outdoorsLines({ site: c.months as never, siteLat: 40, habitat: c.months, habitatLat: -25, floorC: null, habitatYearMm: 62, high, temp, mm }).find((l) => l.k === 'rain')!.text;
    expect(mine(true)).toMatch(/its habitat's: 62 mm, reads high\.$/);
    expect(mine()).toMatch(/its habitat's: 62 mm\.$/);
  });
  it("a hybrid's parents and Compare's opening pairs", () => {
    expect([parentPage(dossier('copiapoa-cinerea', 'high')).figures.rainHigh, parentPage(dossier('copiapoa-cinerea')).figures.rainHigh]).toEqual([true, undefined]);
    const p = (high?: true) => pairLine({ group: 'Two cacti', by: 'rain', a: { slug: 'a', name: 'A', v: 650 }, b: { slug: 'b', name: 'B', v: 50, ...(high ? { high } : {}) } }, 'metric').replaceAll('\u00a0', ' ');
    expect([p(), p(true)]).toEqual(['Two cacti: 650 mm of rain a year beside 50 mm', 'Two cacti: 650 mm of rain a year beside 50 mm (reads high)']);
  });
});

describe('r414a 4: among the others', () => {
  it('a marked page has no place in rain, and keeps its others', () => {
    const f = (g?: 'high') => { const d = dossier('copiapoa-cinerea', g); return placesOf({ climate: { ...(d.climate as object), records: 40 } as never, upstream: d.upstream })!; };
    expect(f('high').rain).toBeNull();
    expect(f('high').heat).toEqual(f().heat);
    expect(f().rain).not.toBeNull();
  });
});

/** The page's own load, its dossier's climate changed as `x` says. */
async function page(x: object) {
  _forgetIndex();
  const COP = raw('copiapoa-cinerea');
  const get = (async (u: string | URL) => {
    const p = new URL(String(u), 'http://x').pathname;
    const f = p === '/s/v3/index.json' ? 'fixtures/dossiers/index.json' : p.startsWith('/s/v3/') ? `fixtures/dossiers${p}` : '';
    if (!f || !existsSync(f)) return new Response('{}', { status: 404 });
    return new Response(p.endsWith('/k2735933.json') ? JSON.stringify({ ...COP, climate: { ...COP.climate, ...x } }) : readFileSync(f, 'utf8'), { headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  const url = new URL('http://x/species/copiapoa-cinerea');
  const data = await speciesLoad({ params: { slug: 'copiapoa-cinerea' }, platform: undefined, fetch: get, setHeaders: () => {}, cookies: { get: () => undefined }, request: new Request(url), url, getClientAddress: () => '192.0.2.1', locals: {} } as never);
  return JSON.parse(JSON.stringify(data));
}

describe('r414a 5: drawn', () => {
  afterAll(() => stopMounting(), 60_000);
  for (const g of ['high', undefined] as const) it(`the species page, ${g ?? 'not marked'}`, async () => {
    const data = await page(g ? { gauges: g } : {});
    expect(data.gauge?.card ?? null).toBe(g === 'high' ? HIGH_CARD : null);
    const m = await mount('src/routes/species/[slug]/+page.svelte', { data }, { answer: (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }) });
    try {
      await m.page.locator('#target h1').first().waitFor();
      expect(await m.page.locator('#rain-high').allTextContents()).toEqual(g === 'high' ? [HIGH_CARD] : []);
      await m.page.locator('#six-btn-rain').click();
      await m.page.locator('dialog[open]').waitFor();
      expect(await m.page.locator('#rain-gauges').allTextContents()).toEqual(g === 'high' ? [HIGH_SHEET] : []);
      expect(((await m.page.locator('section.brief .brieftext').first().textContent()) ?? '').includes('(reads high)')).toBe(g === 'high');
    } finally { await m.close(); }
  }, 240_000);
  it('Compare: under the marked plant alone', async () => {
    const m = await mount('src/routes/compare/+page.svelte', { data: { items: [dossier('copiapoa-humilis', 'high'), dossier('copiapoa-cinerea')], missing: [], units: 'metric' } });
    try {
      await expect.poll(() => m.page.locator('.pairrow.m-rain > .cell.fig:nth-child(2) .alk').allTextContents()).toEqual([HIGH_CARD]);
      expect(await m.page.locator('.pairrow.m-rain > .cell.fig:nth-child(3)').innerText()).not.toMatch(/high|gauge/i);
      expect((await m.page.locator('#cmp-rain figcaption').innerText()).match(/reads high/g)).toHaveLength(1);
    } finally { await m.close(); }
  }, 240_000);
});
