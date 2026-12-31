/**
 * Round 427, a part (the reviewer's reply 131 on entry 107, items 1, 3 and 6; the owner's yes of 27 December 2026). Proves:
 *
 * 1. CHELSA's crossings of freezing: no line where half the range's cells or more hold no figure; where fewer are blank, how many
 *    hold one and the median there; where every cell does, the line as it was. Where the page's own nights show no frost, the line
 *    stays and says those nights are another source's, at one spot.
 *
 * 3. On a page with rounded points, Kew's words for the range leave out a place narrower than a province, "(…)" in its stead: a bracket
 *    whole, a place outside one by itself; a state, a province, a country or an island as large stays. The same in the page, its data
 *    and the export, for the subspecies too. On a page whose points are exact the words are whole. The places here are invented.
 * 6. In the tropics a cooler wet season is "wet winters" only where the month of the coldest nights is in it; else a rainy season, by the
 *    page, the filter's key, the lists' word and the offer alike.
 *
 * On ba8b8312 (round 425) the file does not load: two of the modules it reads are this round's.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { chelsaCold } from '$lib/ui/ref/chelsa-cold';
import { growingYear, cultivationSheet } from '$core/sheet';
import { seasonKey, SEASON_HEAD } from '$core/season-key';
import { seasonWords, seasonStrip } from '$lib/ui/ref/season';
import { suggestSeason, seasonAsk, ruleWords, seasonSetWords } from '$core/season';
import { habitatYearOf } from '$dossier/index-entry';
import { yearHalves } from '$climate/year-halves';
import { kewWordsShown } from '$core/kew-words';
import { asServed } from '$core/cites-points';
import { buildBundle } from '../../scripts/export-corpus-lib';

const says = (s: string | null) => s?.replace(/\u00a0/g, ' ').replace(/[\u2018\u2019]/g, "'").replace(/\u2013/g, '-') ?? null;
const six = (p10: number, p50: number, p90: number, cells: number) => ({ p10, p50, p90, cells });

describe('r427a: the crossings of freezing', () => {
  const at = (o: object) => says(chelsaCold({ cells: 20, frost: true, units: 'metric', ...o }));
  it('half the cells or more hold no figure: no line, of whatever else it says', () => {
    expect(at({ freeze: six(1, 12, 20, 10) })).toBeNull();
    expect(at({ freeze: six(1, 12, 20, 3) })).toBeNull();
    expect(at({ freeze: six(1, 12, 20, 3), snow: six(0, 4, 9, 20) })).toBe("Snow covers the ground 4 days a year (10th to 90th percentile 0 to 9). These are the medians across the range's 20 cells (CHELSA V2.1, 1981-2010); the frost nights above are counted at one spot. Set beside 2,283 weather stations, CHELSA counted 38 days of snow cover a year too many on average.");
  });
  it('fewer than half: how many hold one, and the median there', () => {
    expect(at({ freeze: six(1, 12, 20, 14) })).toBe("In 14 of the range's 20 cells CHELSA counts crossings of 0 °C, freezing or thawing: 12.0 a year there, the median. CHELSA V2.1, 1981-2010; the frost nights above are counted at one spot.");
    expect(at({ freeze: six(1, 12, 20, 11), units: 'us' })).toContain("In 11 of the range's 20 cells CHELSA counts crossings of 32 °F, freezing or thawing: 12.0 a year there, the median.");
    // The snow's figure is of every cell and the crossings' is not, so each says its own.
    expect(at({ freeze: six(1, 12, 20, 14), snow: six(0, 4, 9, 20) })).toBe("Snow covers the ground 4 days a year (10th to 90th percentile 0 to 9), the median across the range's 20 cells. In 14 of the range's 20 cells CHELSA counts crossings of 0 °C, freezing or thawing: 12.0 a year there, the median. CHELSA V2.1, 1981-2010; the frost nights above are counted at one spot. Set beside 2,283 weather stations, CHELSA counted 38 days of snow cover a year too many on average.");
  });
  it('every cell: as it was', () => {
    expect(at({ freeze: six(1, 12, 20, 20) })).toBe("The temperature crosses 0 °C, freezing or thawing, 12.0 times a year (10th to 90th percentile 1.0 to 20.0). These are the medians across the range's 20 cells (CHELSA V2.1, 1981-2010); the frost nights above are counted at one spot.");
    expect(at({ freeze: six(0, 0, 3, 20) })).toBeNull();
    expect(at({})).toBeNull();
  });
  it('no frost night on the page: the line stays, and says the nights are read apart', () => {
    expect(at({ freeze: six(1, 12, 20, 20), frost: false })).toMatch(/20 cells \(CHELSA V2\.1, 1981-2010\)\. The nights above are read at one spot, by another source\.$/);
    expect(at({ freeze: six(1, 12, 20, 14), frost: false })).toBe("In 14 of the range's 20 cells CHELSA counts crossings of 0 °C, freezing or thawing: 12.0 a year there, the median. CHELSA V2.1, 1981-2010. The nights above are read at one spot, by another source.");
  });
  it('/about/how says the rule', () => {
    expect(readFileSync('src/routes/about/how/+page.svelte', 'utf8')).toContain('where half or more have none, it gives no line');
  });
});

/** A made-up tropical year: rain from June to September, hot before it, its coldest nights in January. */
const T = [24, 26, 29, 31, 30, 26, 25, 24.5, 25, 25, 24.5, 24], R = [2, 2, 5, 15, 40, 180, 260, 280, 220, 120, 20, 5];
const NIGHT = [13, 15, 18, 21, 22, 21, 20, 20, 20, 19, 16, 14];
const year = (night = NIGHT) => T.map((tmean, i) => ({ tmean, tmin: night[i], tmax: tmean + 6, precipMm: R[i] }));

describe('r427a: a tropical rainy season cooler than the dry months', () => {
  const m = year() as never;
  it('is a rainy season, not wet winters, on the page, in the index and beside the chart', () => {
    const y = growingYear(m, 14)!;
    expect(y.grow).toBe('rainy');
    expect(y.growMonths).toEqual([6, 7, 8, 9]);
    expect(SEASON_HEAD[seasonKey(y)]).toBe('Rainy season');
    expect(seasonWords(y, 40).head).toBe('Rainy season');
    expect(seasonStrip(y, year(), 40)!.shadeIs).toBe('the rainy season');
    expect(habitatYearOf({ status: 'ok', months: year(), at: { lat: 14 } }).yr).toBe('even');
    expect(habitatYearOf({ status: 'ok', months: year() }, { lat: -14 }).yr).toBe('even');
    const row = cultivationSheet({ scientific: 'Planta testi', months: m, lat: 14, readerLat: 40 } as never).rows.find((r) => r.k === 'Its year')!;
    expect(row.plain!.lead).toBe('A rainy season, June to September, on average cooler than the dry months.');
    expect(row.plain!.closed).toBe('A rainy season, June to September');
    expect(row.s).toContain('falls in June to September, on average cooler than the dry months');
    for (const w of [row.s.replace('so it is not called wet winters', ''), row.short, row.plain!.lead]) expect(w).not.toMatch(/wet winter/i); // round 436: the sentence says why the word is not used
    expect(yearHalves(year() as never, y)!.map((h) => h.kind)).toEqual(['wet', 'dry']);
  });
  it('stays wet winters outside the tropics where most of the rain is in the winter half (round 436), and in them where the coldest month is a wet one', () => {
    expect(growingYear(m, 23.4)!.grow).toBe('rainy');
    // The page's latitude is given to a tenth where its points are rounded: the same word either way.
    expect([23.44, 23.46, 23.5, -23.46, 30, null].map((lat) => growingYear(m, lat)!.grow)).toEqual(['rainy', 'rainy', 'rainy', 'winter', 'rainy', 'winter']);
    const wetCold = NIGHT.map((n, i) => (i === 7 ? 9 : n));
    expect(growingYear(year(wetCold) as never, -14)!.grow).toBe('winter');
    expect(growingYear(year(wetCold) as never, 14)!.grow).toBe('rainy'); // round 436: the rain is the summer half's there
    expect(growingYear(year(NIGHT.map((n, i) => (i === 7 ? 13 : n))) as never, -14)!.grow).toBe('winter'); // a tie holds a wet month
  });
  it('offers the months outside the rain as before, and calls them no winter', () => {
    const y = growingYear(m, 14)!, s = suggestSeason(y, 40)!;
    expect(s.rest).toEqual([1, 2, 3, 4, 5, 10, 11, 12]);
    expect(s.season).toBe('summer'); // the half of the reader's year the rain falls in, which "Change" ticks
    expect(suggestSeason(y, -30)!.season).toBe('summer');
    expect(ruleWords(s)).toMatch(/falls in June to September, here: a rainy season, by the rain rule of its page\.$/);
    expect(seasonAsk(y, null)).toMatch(/\(northern hemisphere\): a rainy season, by the rain rule/);
    expect(seasonSetWords({ season: s.season, rest: s.rest, from: 'rain' })).toBe("Resting October to May, as you set it from its habitat's rain");
  });
});

describe("r427a: Kew's words where the points are rounded", () => {
  const at = (...codes: string[]) => codes.map((code) => ({ code, name: code }));
  const CN = at('CHC'), ZA = at('CPP');
  it('a bracket that names a place narrower than a province goes whole', () => {
    for (const [was, now, on] of [
      ['Cape Prov. (Testville Distr.)', 'Cape Prov. (…)', ZA],
      ['SW. Cape Prov. (near Testville)', 'SW. Cape Prov. (…)', ZA],
      ['Cape Prov. (Testberg Mts.)', 'Cape Prov. (…)', ZA],
      ['China (Yunnan: Mt. Test)', 'China (…)', CN],
      ['China (Sichuan, Testshan) to Indo-China', 'China (…) to Indo-China', CN],
      ['Mexico (Oaxaca), Colombia (Sierra de Testa)', 'Mexico (Oaxaca), Colombia (…)', at('MXS', 'CLM')],
      ['Philippines (Testan I.)', 'Philippines (…)', at('PHI')],
      ['Italy (I. d’Testa)', 'Italy (…)', at('ITA')],
      ['Texas (Cameroun Co.)', 'Texas (…)', at('TEX')], // a county one letter from a country's name
      ['Cape Prov. (Testville', 'Cape Prov. (…)', ZA] // never closed
    ] as const) expect(kewWordsShown(was, on), was).toBe(now);
  });
  it('and a place so narrow outside the brackets, by itself', () => {
    expect(kewWordsShown('Testa I. to Trinidad-Tobago, N. Venezuela', at('TRT', 'VEN'))).toBe('(…) to Trinidad-Tobago, N. Venezuela');
    expect(kewWordsShown('Italy, Testa, Testino (Mt. Test)', at('ITA'))).toBe('Italy, (…)');
    expect(kewWordsShown('Testa I.', at('PIT'))).toBeUndefined();
    expect(kewWordsShown('SW. & SSW. Testland', at('TUR'))).toBeUndefined();
  });
  it('a state, a province, a country, a wider part of the world and a large island stay, a letter wrong or no', () => {
    for (const [t, on] of [
      ['China (Yunnan)', CN], ['Japan (Honshu)', at('JAP')], ['China (NW. Yunnan, S. Sichuan) to N. Myanmar', CN], ['Mexico (Oaxaca to Veracruz)', at('MXS')],
      ['Philippines (N. & C. Luzon)', at('PHI')], ['Pen. Malaysia (Pahang)', at('MLY')], ['Trop. & Subtrop. America', at('MXS')], ['W. Himalaya to Indo-China', at('WHM')],
      ['C. Asia (Pamir Mts.)', at('TZK')], ['Iran (Luristan Prov.)', at('IRN')], ['New Zealand (incl. Stewart I.)', at('NZS')], ['China (Sichaun)', CN], ['Cultigen from Mexico', at('MXC')],
      ['Hawaiian Is. (O‘ahu)', at('HAW')], ['Kriti (C. Mts.)', at('KRI')], ['China (SE. Yunnan) to N. Vietnam', at('CHS', 'VIE')]
    ] as const) expect(kewWordsShown(t, on), t).toBe(t);
  });
  it('a province is one where its country is the page’s, and not elsewhere', () => {
    expect(kewWordsShown('Turkey (Van)', at('TUR'))).toBe('Turkey (Van)');
    expect(kewWordsShown('Peru (Van)', at('PER'))).toBe('Peru (…)');
  });
  const BASE = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
  const area = 'N. Chile (S. Antofagasta: Quebrada Testa)', sub = 'N. Chile (Testal)';
  const page = (cells: number) => ({ ...BASE, cites: { status: 'none' }, climate: { ...BASE.climate, cells, records: 9 }, distribution: { ...BASE.distribution, kew: { lifeform: 'cactus', area } }, infra: { ...(BASE.infra ?? {}), of: [{ name: 'a', area: sub }, { name: 'b', area: 'N. Chile' }] } });
  it('so in the page’s data and the export, for the subspecies too; the stored page is as it was', () => {
    const d = page(3), was = JSON.stringify(d), s: any = asServed(d);
    expect(JSON.stringify(d)).toBe(was);
    expect(s.distribution.kew).toEqual({ lifeform: 'cactus', area: 'N. Chile (…)' });
    expect(s.infra.of.map((x: any) => x.area)).toEqual(['N. Chile (…)', 'N. Chile']);
    expect(JSON.stringify(s)).not.toContain('Testa');
    const b = buildBundle({ index: [{ key: 'k2735933', slug: 'copiapoa-cinerea', name: 'Copiapoa cinerea' }] as never, dossiers: new Map([['k2735933', d]]) as never }, { version: 't', homepage: 'h', repo: 'r', today: '2026-12-27' });
    expect(JSON.stringify(b.files)).not.toContain('Testa');
    // Where CITES lists the plant the points are rounded too, and the words with them.
    expect((asServed({ ...page(9), cites: { status: 'ok', appendix: 'II' } }) as any).distribution.kew.area).toBe('N. Chile (…)');
    // A reason that quotes the words gives them as the page does; and with nothing left there is no line.
    const q: any = asServed({ ...d, climate: { status: 'none', detail: `Kew says “${area}”.` }, occurrences: { ...BASE.occurrences, fewPlaces: true } });
    expect(q.climate.detail).toBe('Kew says “N. Chile (…)”.');
    expect('area' in (asServed({ ...d, distribution: { ...d.distribution, kew: { lifeform: 'cactus', area: 'Testa I.' } } }) as any).distribution.kew).toBe(false);
  });
  it('and whole where the points are exact', () => {
    const d = page(9); expect((asServed(d) as any).distribution.kew.area).toBe(area);
  });
});
