/**
 * r257b: the reference names no growing season, and a plant's season is offered as months (round 257; OUTSIDE 99 and
 * 103; rule 3).
 *
 * 1. The five leads (a summer-wet, a winter-wet, a frozen, a flat and an even year) say the wet season, its months and
 *    whether they are warmer or cooler than the year, and stop there; no row of the sheet for any of them, nor of an
 *    under-120 mm year or spread rain, says "growing season".
 * 2. `suggestSeason` offers months only for wet summers or winters: nothing under 120 mm, for spread rain, a flat curve,
 *    frozen wet months or a rainy season at the year's mean.
 * 3. A season is said as what the grower did: set from the habitat's rain (or, before round 257, its cooler half or
 *    spread rain), or chosen under "Set my own", which keeps its kind.
 *
 * Not run on 0606252e, which has no seasonSetWords or noOfferWords to import; its leads read "read as a summer growing
 * season" and its cooler half suggested a winter-grower.
 */
import { describe, it, expect } from 'vitest';
import { cultivationSheet, growingYear } from '$core/sheet';
import { suggestSeason, seasonSetWords, noOfferWords, ruleWords } from '$core/season';

const mk = (tmean: number[], pr: number[], frost = 0) => tmean.map((t, i) => ({ tmax: t + 7, tmin: t - 7 - frost, tmean: t, precipMm: pr[i], rh: 55 }));
const YEARS = {
  summer: { m: mk([12, 14, 18, 22, 26, 28, 28, 27, 25, 21, 16, 12], [8, 6, 5, 8, 20, 50, 80, 85, 70, 20, 8, 8]), lat: 25.5 },
  winter: { m: mk([24, 24, 22, 19, 16, 13, 12, 13, 15, 18, 21, 23], [5, 6, 8, 20, 40, 50, 48, 35, 15, 8, 5, 5]), lat: -30 },
  frozen: { m: mk([2, 3, 6, 10, 14, 18, 21, 20, 16, 11, 6, 3], [60, 55, 50, 20, 10, 5, 3, 4, 10, 30, 55, 65], 6), lat: 49 },
  flat: { m: mk([26, 26.5, 27, 27, 27.5, 27, 26.5, 26.5, 27, 27, 26.5, 26], [10, 10, 15, 80, 120, 130, 120, 90, 20, 10, 10, 10]), lat: 3 },
  even: { m: mk([10, 13, 16, 18.5, 22, 26, 27, 25, 22, 18.5, 14, 10], [5, 5, 5, 150, 5, 5, 5, 5, 5, 150, 5, 5]), lat: 35 } // the wet April and October at the year's mean, 18.5
};
const lead = (y: { m: ReturnType<typeof mk>; lat: number }) => cultivationSheet({ scientific: 'Testia made', months: y.m as never, lat: y.lat, readerLat: y.lat }).rows.find((r) => r.k === 'Its year')!;

describe('r257b 1: the five leads say the rain and stop there', () => {
  it('each year is read as its case, and its lead says the wet season and its months', () => {
    const s = lead(YEARS.summer).plain!.lead;
    expect(s).toMatch(/^Wet summers: the rain comes .+, warmer than the year\.$/);
    expect(lead(YEARS.winter).plain!.lead).toMatch(/^Wet winters: the rain comes .+, cooler than the year\.$/);
    expect(growingYear(YEARS.frozen.m as never, 49)!.frozen).toBe(true);
    expect(lead(YEARS.frozen).plain!.lead).toMatch(/^Wet winters: the rain comes .+, with nights below freezing\.$/);
    expect(growingYear(YEARS.flat.m as never, 3)!.flat).toBe(true);
    expect(lead(YEARS.flat).plain!.lead).toMatch(/^A sharp rainy season, .+, in a year of even temperature\.$/);
    expect(growingYear(YEARS.even.m as never, 35)!.grow).toBe('even');
    expect(lead(YEARS.even).plain!.lead).toMatch(/^A rainy season, .+, neither the cool nor the warm half of the year\.$/);
  });
  it('no row of the sheet says "growing season", for these or for a dry year or spread rain', () => {
    const dry = { m: mk([14, 15, 16, 17, 18, 19, 20, 20, 19, 17, 16, 15], [8, 6, 5, 8, 6, 5, 4, 4, 5, 6, 7, 8]), lat: -24 };
    const spread = { m: mk([24, 24, 22, 19, 16, 13, 12, 13, 15, 18, 21, 23], [30, 32, 40, 30, 22, 18, 16, 20, 25, 30, 35, 30]), lat: -32 };
    expect(growingYear(dry.m as never, -24)!.fog).toBe(true);
    expect(growingYear(spread.m as never, -32)!.spread).toBe(true);
    for (const y of [...Object.values(YEARS), dry, spread]) {
      const { rows } = cultivationSheet({ scientific: 'Testia made', months: y.m as never, lat: y.lat, readerLat: 52 });
      for (const r of rows) expect(`${r.s} ${r.short ?? ''} ${r.plain?.lead ?? ''}`, r.k).not.toMatch(/growing season|growing-season|-grower/);
    }
  });
});

describe('r257b 2: months are offered only for wet summers or winters', () => {
  it('the offer for wet summers is the months outside the rain, said as the habitat\'s', () => {
    const o = suggestSeason(growingYear(YEARS.summer.m as never, 25.5), 40)!;
    expect(o.rule).toBe('rain');
    expect(o.season).toBe('summer');
    expect(o.grow).toEqual([6, 7, 8, 9]);
    expect(o.rest).toEqual([1, 2, 3, 4, 5, 10, 11, 12]);
    expect(ruleWords(o)).toBe("At its habitat 77% of the twelve typical months' rain falls in June to September, here: wet summers, by the rain rule of its page.");
  });
  it('nothing under 120 mm, for spread rain, a flat curve, frozen wet months or an even year; and why, in the habitat\'s terms', () => {
    const dry = growingYear(mk([14, 15, 16, 17, 18, 19, 20, 20, 19, 17, 16, 15], [8, 6, 5, 8, 6, 5, 4, 4, 5, 6, 7, 8]) as never, -24)!;
    const spread = growingYear(mk([24, 24, 22, 19, 16, 13, 12, 13, 15, 18, 21, 23], [30, 32, 40, 30, 22, 18, 16, 20, 25, 30, 35, 30]) as never, -32)!;
    for (const y of [dry, spread, growingYear(YEARS.flat.m as never, 3), growingYear(YEARS.frozen.m as never, 49), growingYear(YEARS.even.m as never, 35)]) expect(suggestSeason(y, 52)).toBeNull();
    expect(noOfferWords(dry)).toBe(`Its habitat has no rainy season to read: ${Math.round(dry.annualMm)} mm of rain in the median year, and one is named only from 120 mm. No months are offered from it.`);
    expect(noOfferWords(spread)).toMatch(/^At its habitat 70% of the rain takes \d+ months, so no short rainy season is read\. No months are offered from it\.$/);
    expect(noOfferWords(growingYear(YEARS.summer.m as never, 25.5))).toBeNull();
  });
});

describe('r257b 3: a season is said as what the grower did', () => {
  it('from the habitat, the months and the act; chosen under "Set my own", its kind', () => {
    expect(seasonSetWords({ season: 'summer', rest: [10, 11, 12, 1, 2, 3, 4, 5].sort((a, b) => a - b), from: 'rain' })).toBe("Resting October to May, as you set it from its habitat's rain");
    expect(seasonSetWords({ season: 'winter', rest: [6, 7, 8], from: 'cool' })).toBe("Resting June to August, as you set it from its habitat's cooler six months");
    expect(seasonSetWords({ season: 'none', rest: [], from: 'spread' })).toBe("No rest months, as you set it from its habitat's spread rain");
    expect(seasonSetWords({ season: 'winter', rest: [6, 7, 8], from: 'grower' })).toBe('A winter-grower resting June to August');
    expect(seasonSetWords({ season: 'none', rest: [], from: 'grower' })).toBe('No rest');
  });
});
