/**
 * Round 398 (docs/REVIEW-ROUND-398.md; the reviewer's reply 103): a low read in a weather cell part sea says "reads warm"
 * wherever it is printed away from its species' page. Proves:
 *
 * 1. The words: "reads warm", after "from 3 records" where both hold; nothing from 80% land or 12 records on.
 * 2. A search row, a Related tile (the card carries the mark), a browse row and tile, the genus sheet's data, the CSV.
 * 3. "Another species" in The year, a hybrid's parents, the shared card, the line a search engine prints.
 * 4. Compare: one mark under each of its three cold figures; the front page's Compare tile. Mounted.
 * 5. No plant of the day has a part-sea low.
 *
 * On af0df28a: 1 to 5 FAILED ("record low 6.7 °C" alone in each; Compare marked its first cold row and no other).
 */
import { describe, it, expect, afterAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { lowNote, lowNoteOf, lowTail } from '$core/low-note';
import { rowFigures } from '$lib/browse/row-words';
import { rowRun } from '$lib/browse/row-run';
import { figuresOf } from '$dossier/lookups';
import { todayPool } from '$dossier/todays-plant';
import { speciesLines } from '$climate/lens-spaces';
import { climateCardSvg } from '$lib/share/card';
import { parentPage } from '$lib/ui/ref/links-words';
import { briefDescription } from '$lib/ui/ref/brief';
import { pairSide } from '$lib/ui/front-pair';
import { sixPropsOf } from '$lib/ui/ref/six-props';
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
const dossier = (slug: string, land?: number) => {
  const d = JSON.parse(readFileSync(`fixtures/dossiers/s/v3/${INDEX.find((e) => e.slug === slug)!.key}.json`, 'utf8'));
  return parseDossier(land == null ? d : { ...d, climate: { ...d.climate, landFraction: land } });
};
/** The other plant: a page of another place, its cell given as all land. */
const other = () => { const d = JSON.parse(readFileSync('fixtures/dossiers/layout/k2360467.json', 'utf8')); return parseDossier({ ...d, climate: { ...d.climate, landFraction: 1 } }); };
const temp = (c: number) => `${c.toFixed(1)} °C`, mm = (n: number) => `${Math.round(n)} mm`;

describe('r398a 1: the words', () => {
  it('each alone, both, and neither', () => {
    expect([lowNote(3, false), lowNote(40, true), lowNote(3, true), lowNote(12, false), lowNote(null, false)]).toEqual(['from 3 wild spots', 'reads warm', 'from 3 wild spots, reads warm', '', '']);
    expect([lowNoteOf({ records: 40, landFraction: 0.79 }), lowNoteOf({ records: 40, landFraction: 0.8 }), lowNoteOf({ records: 40 })]).toEqual(['reads warm', '', '']);
    expect([lowTail(3, 1), lowTail(40, true), lowTail(40), lowTail(3)]).toEqual([' from 3 wild spots, reads warm', ', reads warm', '', ' from 3 wild spots']);
  });
});

describe('r398a 2: rows and tiles', () => {
  it('a search row and a Related tile; the card keeps the mark only with a low', () => {
    expect(rowFigures({ climate: 'ok', low: 6.7, sea: 1, rain: 50 }, 'metric')).toBe('record low 6.7\u00a0°C, reads warm · 50\u00a0mm of rain a year');
    expect(figuresOf({ low: 6.7, sea: 1 } as never)).toEqual({ low: 6.7, sea: 1 });
    expect(figuresOf({ sea: 1 } as never)).toEqual({});
  });
  it('a browse row on a phone', () => {
    const w = { lows: true, low: temp, rain: mm, fmt: String, yours: false };
    const at = { climateKnown: true, climateCell: '', low: 2, night: 3, rain: 62, yr: 'winter' as const, grown: null };
    expect(rowRun({ ...at, sea: true }, w)).toEqual([expect.stringMatching(/^3\.0.°C · coldest month's nights, average$/), expect.stringMatching(/^2\.0.°C · record low, reads warm$/), expect.any(String)]);
    expect(rowRun(at, w).join(' ')).not.toContain('warm');
  });
  it('every reader of the index hands it on: browse, the CSV, the genus sheet, a species page\'s nearest climates', async () => {
    const c = fixtureWithout([]);
    c.idx!.find((e) => e.slug === 'copiapoa-cinerea')!.sea = 1;
    const v = (await browseView(c, platform, noStatic, new URL('https://cultifolio.com/browse'))).view;
    expect(v.items.filter((x) => x.sea).map((x) => x.slug)).toEqual(['copiapoa-cinerea']);
    const p = prepared(browseTableOf(c.idx as never));
    const lines = browseCsv(p, allRows(p, { ...EMPTY, sort: 'az' }), '2026-12-25').slice(1).split('\r\n').filter(Boolean).map((l) => l.split(','));
    const at = lines[0].indexOf('record_low_reads_warm');
    expect(lines.slice(1).filter((l) => l[at] === 'yes').map((l) => l[0])).toEqual(['Copiapoa cinerea']);
    const sheet = (await sheetLoad(eventFor(c, '/genus/copiapoa/sheet', { slug: 'copiapoa' }))) as { rows: Array<{ slug: string; sea?: true }> };
    expect(sheet.rows.map((r) => [r.slug, !!r.sea]).sort()).toEqual([['copiapoa-cinerea', true], ['copiapoa-humilis', false]]);
    // The nearest climates' tiles print a low (a genus's own tiles print none); a search hit's figures come from the same card.
    c.idx!.find((e) => e.slug === 'copiapoa-humilis')!.near = [c.bySlug!.get('copiapoa-cinerea')!];
    const page = (await speciesLoad(eventFor(c, '/species/copiapoa-humilis', { slug: 'copiapoa-humilis' }))) as unknown as { near: Array<{ slug: string; low?: number; sea?: 1 }> };
    expect(page.near.map((s) => [s.slug, s.low, s.sea])).toEqual([['copiapoa-cinerea', 4, 1]]);
  });
});

describe('r398a 3: set beside another plant, shared, and in a search engine', () => {
  const C = other().climate as unknown as { months: Array<{ tmax: number; tmin: number; precipMm: number }> };
  it('Another species: each floor with its own words', () => {
    const l = speciesLines({ name: 'A', other: 'B', habitat: C.months, theirs: C.months, yearMm: 62, theirYearMm: 300, floorC: 1, theirFloorC: 2, theirFrom: 'reads warm', temp, mm });
    expect(l.find((x) => x.k === 'floor')!.text).toBe('Cold floors: 2.0 °C for B, reads warm; 1.0 °C for A.');
  });
  it("a hybrid's parents", () => {
    expect(parentPage(dossier('copiapoa-cinerea', 0.58)).figures.lowNote).toBe('reads warm');
    expect(parentPage(dossier('copiapoa-cinerea', 1)).figures.lowNote).toBeUndefined();
  });
  it('the shared card and the page description', () => {
    const d = dossier('copiapoa-cinerea', 0.58), c = d.climate as never as { months: never; p10: never; p90: never; cells: number; records: number; extremes: never };
    const svg = (land: number) => climateCardSvg({ name: 'Copiapoa cinerea', origin: ['Chile North'], slug: d.slug, cells: c.cells, records: c.records, landFraction: land, climate: { months: c.months, p10: c.p10, p90: c.p90, cells: c.cells, extremes: c.extremes } });
    expect(svg(0.58)).toContain('reads warm');
    expect(svg(1)).not.toContain('reads warm');
    const line = (land: number) => briefDescription({ name: 'Copiapoa cinerea', months: c.months, annualRain: null, extremes: c.extremes, hardiness: null, noZone: true, landFraction: land } as never, 'metric')!;
    expect(line(0.58)).toContain('no hardiness zone, nights read warm');
    expect(line(0.58).length).toBeLessThanOrEqual(160);
    expect(line(1)).toContain('no hardiness zone derived');
  });
});

describe('r398a 4: Compare and the front page, mounted', () => {
  afterAll(() => stopMounting(), 60_000);
  it('one mark under each cold figure of the part-sea plant, and none under the other', async () => {
    const m = await mount('src/routes/compare/+page.svelte', { data: { items: [dossier('copiapoa-cinerea', 0.58), other()], missing: [], units: 'metric' } });
    try {
      const cells = (n: number) => m.page.locator(`.row > .cell.fig:nth-child(${n + 2})`).filter({ hasText: 'Reads warm: cell 58% land' });
      await expect.poll(() => cells(0).count()).toBe(3);
      expect(await cells(1).count()).toBe(0);
    } finally { await m.close(); }
  });
  it('the front page: the Compare tile', async () => {
    const pair = [other(), dossier('copiapoa-cinerea', 0.58)].map((d) => pairSide(d.slug, d.name.scientific, sixPropsOf(d)));
    const m = await mount('src/lib/ui/front/Doors.svelte', { today: null, total: 5, withClimate: 3, nights: null, regions: 3, families: 2, groups: [], pair, example: null });
    try {
      const t = (await m.page.locator('#front-pair-compare .pic').innerText()).replace(/\s+/g, ' ');
      expect(t.match(/record low, reads warm/g)).toHaveLength(1);
      expect(t.indexOf('Copiapoa')).toBeLessThan(t.indexOf('reads warm'));
    } finally { await m.close(); }
  });
});

describe('r398a 5: the plant of the day', () => {
  it('none with a part-sea low', () => {
    const e = (i: number, x = {}) => ({ key: `k${i}`, gbif: i, slug: `testia-s${i}`, name: `Testia s${i}`, family: 'Cactaceae', origin: ['Mexico'], climate: 'ok', photos: 3, open: 3, thumb: 't', common: `Plant ${i}`, grown: 5, low: 4, rec: 40, ...x });
    expect(todayPool([e(1), e(2, { sea: 1 })] as never).map((p) => p.slug)).toEqual(['testia-s1']);
  });
});
