/**
 * Round 182 (docs/REVIEW-ROUND-182.md; the review hand-off's round 68, its year, units, words and map): the bugs every
 * visitor meets on a species page, the half of them a sentence or a chart prints.
 *
 * - 68.6, 68.14, 68.22: a half of the year is written as its runs, across the new year ("November to April") and in two
 *   runs where it has a gap; never "Jan to Dec".
 * - 68.1 (the page's part; the pipeline's is round 180): a page whose map marker is north of the equator and whose climate
 *   cells are south of it has its months said for the southern hemisphere.
 * - 68.16: every axis's step in the reader's unit, 1, 2 or 5 times a power of ten, at most six ticks.
 * - 68.21, 68.26, 68.40: "inches" in full in a sentence; a rule's threshold in the reader's unit with its own figure.
 * - 68.32, 68.36, 68.39, 68.42: one formatter, the true minus; "X to Y" for a range with a negative end; frost a year;
 *   the halves' difference worked from the figures as printed.
 * - 68.34: the Seasons card prints the share its two figures give.
 * - 68.15, 68.24: one figure for a year's rain in the Outdoors lens; the card names the monthly sum where it differs.
 * - 68.5: the world map's window slides to hold the range and the marker.
 * - 68.19: flowering's empty state, no "from few records: 0".
 * - 68.17, 68.25, 68.20, 68.33: the section's heading with no wild range, Kew's extinct at the top, one "Compare with" on a
 *   phone, and the small text faults.
 *
 * On ac7a199: FAILED (no axis module or tempRangeN, trueMinus, rainSay or srcWords; a hyphen from tempN; "Kew places it in";
 * "7 months bring under 5 mm" in °F; "70% of the median year's rain (1,249 mm of 1,738 mm)"; Japan's marker outside the
 * world map's frame; "from few records: 0"; no worldWindow).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { render } from 'svelte/server';
import { temp, tempN, tempRangeN, fixed, rainSay, ruleRain, MINUS } from '$core/units';
import { niceAxis, niceAxisStep, tickText } from '$climate/axis';
import { monthRunsText, outdoorsLines } from '$climate/lens-outdoors';
import { lowsScale } from '$lib/ui/ref/year-lows';
import { habitatBrief, type BriefIn } from '$lib/ui/ref/brief';
import { cultivationSheet } from '$core/sheet';
import { habitatLatOf } from '$core/hemisphere';
import { noOfferWords } from '$core/season';
import { worldWindow, worldSvg, WORLD_WINDOW } from '$lib/map/still';
import { srcWords } from '$lib/ui/ref/src-words';
import { floweringZero } from '$lib/ui/ref/links-words';
import Flowering from '$lib/ui/ref/Flowering.svelte';
import YearPanel from '$lib/ui/ref/YearPanel.svelte';
import Hardiness from '$lib/ui/ref/Hardiness.svelte';

const COP = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
const F = JSON.parse(readFileSync('tests/unit/fixtures/r114b-k339841.json', 'utf8'));
const W: BriefIn = { name: F.name, months: F.months, annualRain: F.annualRain, extremes: F.extremes, hardiness: F.hardiness, kewClimate: F.kewClimate, native: F.native, src: F.src };
const flat = (h: string) => h.replace(/<!--[^]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('68.6, 68.14, 68.22: the two halves of the year in words', () => {
  it('a half across the new year is one run, a half with a gap two', () => {
    expect(monthRunsText([10, 11, 0, 1, 2, 3])).toBe('November to April'); // Acer palmatum's dry months
    expect(monthRunsText([2, 3, 4, 5, 8, 9])).toBe('March to June; September and October');
  });
  it("Copiapoa cinerea's halves, rendered, never read \"Jan to Dec\", in its months and the reader's", () => {
    const c = COP.climate;
    for (const shift of [0, 6]) {
      const h = flat(render(YearPanel, { props: { months: c.months, p10: c.p10, p90: c.p90, lat: c.at.lat, shift, units: 'metric', dossierKey: COP.key, name: COP.name.scientific, src: 'CHELSA' } }).body);
      expect(h).toMatch(/The (warmer|cooler) six months|The (wet|dry) months/);
      expect(h).not.toMatch(/Jan to Dec|January to December/);
      // The difference is the two figures as printed: "days of 23 °C and nights of 15 °C, 8 °C apart".
      for (const m of h.matchAll(/days of (−?\d+) °C and nights of (−?\d+) °C, (−?\d+) °C apart/g)) {
        const n = (x: string) => Number(x.replace(MINUS, '-'));
        expect(n(m[3])).toBe(n(m[1]) - n(m[2]));
      }
      // The half's rain as its share of the year, never a second year's total.
      expect(h).not.toMatch(/of the year's \d/);
      expect(h).toMatch(/\d+% of the twelve typical months' rain/);
    }
  });
});

describe("68.1: the habitat's hemisphere is its climate's", () => {
  it('a marker north of the equator and cells south of it: the months are said for the southern hemisphere', () => {
    const d = { centroid: { lat: 10.586 }, climate: COP.climate };
    const lat = habitatLatOf(d);
    expect(lat).toBeLessThan(0);
    const sh = cultivationSheet({ scientific: 'X', climateStatus: 'ok', months: COP.climate.months, p10: COP.climate.p10, p90: COP.climate.p90, lat, readerLat: 50, units: 'metric' });
    expect(sh.year!.south).toBe(true);
    expect(sh.rows.map((r) => r.s).join(' ')).not.toMatch(/Months are the habitat's, northern hemisphere/);
  });
});

describe('68.16: axes in the reader\'s unit', () => {
  it('a monsoon month gets at most six rain ticks, 1, 2 or 5 times a power of ten', () => {
    const a = niceAxis([0, 1679], true);
    expect(a.ticks.length).toBeLessThanOrEqual(6);
    expect(a.ticks).toEqual([0, 500, 1000, 1500, 2000]);
    expect(niceAxisStep(1679)).toBe(500);
  });
  it('inches are round in inches, not converted millimetre steps', () => {
    const a = niceAxis([0, 600 / 25.4], true, 6, 0.1); // 23.6 in
    expect(a.ticks).toEqual([0, 5, 10, 15, 20, 25]);
    expect(a.ticks.map((t) => tickText(t, a.step))).not.toContain('3.9');
  });
  it('the lowest nights in °F read on round °F ticks, with the true minus in °C', () => {
    const f = lowsScale([-7.8, -1.7, -4.4], 'us'); // 18 to 29 °F
    expect(f.labels.every((l) => Number(l.replace(MINUS, '-')) % 2 === 0 || Number(l.replace(MINUS, '-')) % 5 === 0)).toBe(true);
    expect(f.labels).not.toContain('21');
    expect(lowsScale([-25, -3]).labels[0]).toBe(`${MINUS}25`);
  });
});

describe('68.32, 68.36, 68.39, 68.42: the true minus, and ranges with a negative end', () => {
  it('temp and tempN write U+2212; fixed stays ASCII for a figure read back', () => {
    expect(temp(-10.9, 'metric', 1)).toBe(`${MINUS}10.9\u00a0°C`);
    expect(tempN(-2.9, 'metric', 1)).toBe(`${MINUS}2.9`);
    expect(fixed(-2.9, 1)).toBe('-2.9');
    expect(temp(-0.2, 'metric')).toBe('0\u00a0°C');
  });
  it('"−12 to 1", "−17 to −9", and "3–12" where neither end is negative', () => {
    expect(tempRangeN(-12, 1, 'metric')).toBe(`${MINUS}12 to 1`);
    expect(tempRangeN(-17, -9, 'metric')).toBe(`${MINUS}17 to ${MINUS}9`);
    expect(tempRangeN(3, 12, 'metric')).toBe('3–12');
  });
});

describe('68.21, 68.26, 68.36, 68.40: the brief in the reader\'s units', () => {
  it('"inches" in full, the dry-month rule in inches with its 5\u00a0mm, Kew\'s field quoted', () => {
    const us = habitatBrief(W, 'us')!.text;
    expect(us).toContain('Rain is 3.1\u00a0inches a year');
    expect(us).toContain('7 months bring under 0.20\u00a0in (5\u00a0mm)');
    expect(us).not.toMatch(/ in a year| in in |under 5\u00a0mm/);
    expect(us).toContain('Kew gives its climate as “desert or dry shrubland”');
    expect(us).not.toContain('Kew places it in');
  });
  it('frost said a year where it comes every year, never a 44-year total read as a year\'s', () => {
    const e = { ...W.extremes!, frostNights: 6279, frostDaysPerYear: 142.7, years: 44 };
    const t = habitatBrief({ ...W, extremes: e }, 'metric')!.text;
    expect(t).toContain('Frost on about 143 nights a year');
    expect(t).not.toContain('6,279');
  });
  it('a rule in °F: the season rule in inches with its own figure', () => {
    // Round 257 (OUTSIDE 103): the temperature rule offers nothing; why is said in the reader's units.
    expect(noOfferWords({ fog: true, annualMm: 80 } as never, 'us')).toContain('only from 4.7\u00a0in (120\u00a0mm)');
    expect(rainSay(80, 'us')).toBe('3.1\u00a0inches');
    expect(rainSay(80, 'metric')).toBe('80\u00a0mm');
    expect(ruleRain(5, 'us')).toBe('0.20\u00a0in (5\u00a0mm)');
  });
});

describe('68.34: the Seasons card prints the share its two figures give', () => {
  it('the percentage equals the two figures\' ratio, rounded, and the rule\'s 70% is named as the rule\'s', () => {
    const sh = cultivationSheet({ scientific: 'X', climateStatus: 'ok', months: COP.climate.months, p10: COP.climate.p10, p90: COP.climate.p90, lat: COP.climate.at.lat, units: 'metric' });
    const s = sh.rows.find((r) => r.k === 'Its year')!.s;
    const m = s.match(/(\d+)% of the median year's rain \(([\d,]+)\u00a0mm of ([\d,]+)\u00a0mm; the rule asks for 70%\)/);
    if (m) expect(Number(m[1])).toBe(Math.round((Number(m[2].replace(/,/g, '')) / Number(m[3].replace(/,/g, ''))) * 100));
    expect(s).not.toMatch(/\b70% of the median year's rain \(/);
  });
});

describe('68.15: one figure for a year\'s rain in the Outdoors lens', () => {
  it('the habitat\'s year is the card\'s figure where the page holds one', () => {
    const site = COP.climate.months.map((m: { tmin: number; precipMm: number }) => ({ tmin: m.tmin + 2, precipMm: 70 }));
    const lines = outdoorsLines({ site, siteLat: 50, habitat: COP.climate.months, habitatLat: -25, floorC: null, temp: (c) => temp(c, 'metric', 1), mm: (n) => `${Math.round(n)} mm`, habitatYearMm: 123 });
    expect(lines.find((l) => l.k === 'rain')!.text).toContain("its habitat's: 123 mm");
  });
});

describe('68.5: the world map\'s window holds the range', () => {
  const inFrame = (svg: string, lon: number) => {
    const [x0] = svg.match(/viewBox="([-\d.]+) /)!.slice(1).map(Number);
    const cx = x0 + 180;
    return Math.abs(((lon - cx + 540) % 360) - 180) <= WORLD_WINDOW / 2;
  };
  it('a species of Japan and one of New Zealand: the marker inside the drawn frame', () => {
    const japan = [{ s: 30, w: 129, n: 45.5, e: 146 }];
    const nz = [{ s: -47, w: 166, n: -34, e: 179 }];
    expect(inFrame(worldSvg(japan, { lat: 35.4, lon: 138.7 }), 138.7)).toBe(true);
    expect(inFrame(worldSvg(nz, { lat: -41, lon: 174.8 }), 174.8)).toBe(true);
    expect(worldSvg(japan, { lat: 35.4, lon: 138.7 })).toMatch(/xMidYMid slice/);
  });
  it('a range across the date line draws the world again beyond it; a range of southern Africa keeps the window on 0°', () => {
    const fiji = worldSvg([{ s: -21, w: 177, n: -12, e: -178 }], { lat: -17, lon: 178 });
    expect(fiji).toContain('translate(360 0)');
    expect(worldWindow([{ s: -35, w: 17, n: -28, e: 33 }]).cx).toBe(0);
  });
  it('a range wider than the window: the whole world, letterboxed', () => {
    const w = worldWindow([{ s: 30, w: -120, n: 45, e: -70 }, { s: 30, w: 129, n: 45, e: 146 }, { s: -35, w: 17, n: -28, e: 33 }]);
    expect(w.whole).toBe(true);
    expect(worldSvg([{ s: 30, w: -120, n: 45, e: -70 }, { s: 30, w: 129, n: 45, e: 146 }, { s: -35, w: 17, n: -28, e: 33 }])).toContain('xMidYMid meet');
  });
});

describe('68.19: flowering\'s empty state', () => {
  it('one line that says what it counted and from where; no "from few records: 0"', () => {
    expect(floweringZero('gbif')).toMatch(/^No flowering observation counted \(iNaturalist research grade, via GBIF\)/);
    const d = { ids: { gbif: 1 }, climate: COP.climate, occurrences: { keys: [1] }, flowering: { source: 'gbif', status: 'ok', months: Array(12).fill(0), read: '2026-11-20', doi: '10.15468/x', made: '2026-11-20' } };
    const h = flat(render(Flowering, { props: { dossier: d as never } }).body);
    expect(h).not.toContain('from few records: 0');
  });
});

describe('68.33 (6), (11): the stored source sentences as printed', () => {
  it('counts get their separators, a year does not; in °F the elevation in feet with the metres kept', () => {
    expect(srcWords('across the 1703 distinct grid cells holding 1145 of the 1875 in-range records')).toBe('across the 1,703 distinct grid cells holding 1,145 of the 1,875 in-range records');
    expect(srcWords('ETOPO 2022, 2013 m (cell mean)')).toBe('ETOPO 2022, 2,013\u00a0m (cell mean)');
    expect(srcWords('ETOPO 2022, 2218 m (cell mean)', 'us')).toBe('ETOPO 2022, 7,277\u00a0ft (2,218\u00a0m, cell mean)');
  });
});

describe('the page and the about pages', () => {
  const sp = readFileSync('src/routes/species/[slug]/+page.svelte', 'utf8');
  it('68.17, 68.25: "Where it is recorded" with no wild range; Kew\'s extinct said at the top in Kew\'s terms', () => {
    expect(sp).toContain("'Where it is recorded'");
    expect(sp).toContain("Kew's World Checklist records it as extinct in");
  });
  // 68.20, one "Compare with" on a phone, is r182b 1's, measured in a browser.
  it('68.33: the small faults', () => {
    expect(sp).not.toContain('after the slash');
    expect(sp).not.toContain('see under the name');
    expect(sp).not.toContain('id="regions-fold"');
    const hard = flat(render(Hardiness, { props: { hardiness: null, extremesShown: true, units: 'metric', extremes: W.extremes as never, cells: 486 /* round 427: the range's cells, which the crossings are held against */, snowDays: { p50: 12, p10: 0, p90: 150, cells: 486 } as never, freezeThaw: { p50: 40.2, p10: 10, p90: 120.8, cells: 486 } as never } }).body);
    expect(hard).not.toMatch(/\)\.The /); // "(10th to 90th percentile 0 to 150).The temperature crosses 0 °C"
    expect(hard).toContain('. The temperature crosses 0');
    expect(readFileSync('src/lib/ui/ref/HabitatLine.svelte', 'utf8')).not.toContain('>Habitat in short<');
    expect(readFileSync('src/lib/ui/ref/YearLows.svelte', 'utf8')).toContain('of them.</p>');
  });
  it('/about/how says the rules', () => {
    const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8');
    for (const id of ['year-runs', 'axis-steps', 'world-window']) expect(how, id).toContain(`id="${id}"`);
  });
});
