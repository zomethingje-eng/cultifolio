/**
 * Round 396 (the outside reviews of 24 December 2026). Proves, by the functions the pages draw with:
 * 1. a row's rain says it is rain, and the line of sources is drawn only where a figure is (C 12);
 * 2. a town chosen is said with its region and country, never a postcode (B 10, C 25);
 * 3. Compare's height and record rows, and the rain chart's round lines in both units (C 29);
 * 4. the import offers an everyday name's species, and an older name's a letter out, and takes neither (C 10);
 * 5. Compare's pairs stand on weather cells read as land throughout, and the about page says so.
 * On af98cffc: 1 to 3 FAILED (no such functions), 4 FAILED ("missing" for both), 5 FAILED (the Canary pine).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { withRain, holdsFigure } from '$lib/browse/rain-words';
import { rowFigures } from '$lib/browse/row-words';
import { placeWords } from '$lib/weather/place';
import { heightFact, recordsFact, rainTicks, metres } from '$lib/ui/compare-facts';
import { readSearch, nameVerdict } from '$lib/import/check';
import { COMPARE_PAIRS } from '$lib/browse/compare-pairs';

const copiapoa = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
const NB = '\u00a0';

it('r396b 1: a row says what the figure is of, and the sources only where a figure is', () => {
  const row = withRain(rowFigures({ climate: 'ok', low: 4.4, rain: 1166, yr: 'winter' }, 'us'));
  expect(row).toBe(`record low 39.9${NB}°F · 45.9${NB}in of rain a year · wet winters`);
  expect(withRain(row)).toBe(row);
  expect(holdsFigure(row)).toBe(true);
  expect(holdsFigure('Cactaceae')).toBe(false);
  expect(holdsFigure(undefined)).toBe(false);
});

it('r396b 2: a town with its region and country', () => {
  expect(placeWords({ name: 'Melbourne, Victoria, Australia' })).toBe('Melbourne, Victoria, Australia');
  expect(placeWords({ name: 'Kew, London Borough of Richmond upon Thames, Greater London, England, TW9, United Kingdom' })).toBe('Kew, England, United Kingdom');
  expect(placeWords({ name: 'Singapore, Singapore' })).toBe('Singapore, Singapore');
  expect(placeWords({ name: 'Monaco' })).toBe('Monaco');
});

describe('r396b 3: Compare', () => {
  it('the height, with its spread, or the typical spot\'s alone; none with no climate', () => {
    const range = { ...copiapoa, climate: { ...copiapoa.climate, elevationRange: { p10: 120, p50: 610, p90: 1440, cells: 40 } } };
    expect(heightFact(range, 'metric')).toEqual({ v: `610${NB}m`, note: `the middle of 40 grid cells; most lie from 120${NB}m to 1,440${NB}m` });
    expect(heightFact(range, 'us')!.v).toBe(`2,001${NB}ft`);
    const one = { ...copiapoa, climate: { ...copiapoa.climate, elevationRange: undefined, src: { ...copiapoa.climate.src, elevation: 'ETOPO 2022, 777 m (cell mean)' } } };
    expect(heightFact(one, 'metric')).toEqual({ v: `777${NB}m`, note: 'at the typical spot alone' });
    expect(heightFact({ ...copiapoa, climate: { status: 'pending' } }, 'metric')).toBeNull();
    expect(metres(-3, 'metric')).toBe(`−3${NB}m`);
  });
  it('the records, their places, and few said as few', () => {
    const c = (records: number, cells: number, more = {}) => recordsFact({ ...copiapoa, climate: { ...copiapoa.climate, records, cells, ...more } });
    expect(c(127, 102)).toEqual({ v: 'from 127 records', note: 'in 102 grid cells' });
    expect(c(7, 6)!.note).toBe('in 6 grid cells · few records');
    expect(c(1, 1)).toEqual({ v: 'from 1 record', note: 'in 1 grid cell · few records' });
    expect(c(40, 20, { coarse: { km: 30, areas: 20, region: 'x' } })!.note).toBe(`in 20 areas, placed only to within 30${NB}km`);
    expect(recordsFact({ ...copiapoa, climate: { status: 'refused' } })).toBeNull();
  });
  it('the rain chart\'s lines are round figures in the reader\'s units, the top at or over the wettest month', () => {
    for (const u of ['metric', 'us'] as const) for (const mm of [0, 0.4, 7, 31, 120, 433, 980]) {
      const t = rainTicks(mm, u);
      expect(t[t.length - 1].mm, `${mm} ${u}`).toBeGreaterThanOrEqual(mm);
      expect(t.length, `${mm} ${u}`).toBeLessThanOrEqual(6);
      expect(t.every((x) => /^[\d,]+(\.\d)?$/.test(x.t)), t.map((x) => x.t).join()).toBe(true);
    }
    expect(rainTicks(120, 'metric').map((x) => x.t)).toEqual(['0', '50', '100', '150']);
    expect(rainTicks(120, 'us').map((x) => x.t)).toEqual(['0', '2', '4', '6']);
  });
});

it('r396b 4: the import offers what the search box finds, and files nothing by it', () => {
  const spider = [{ slug: 'chlorophytum-comosum', name: 'Chlorophytum comosum', gbif: 1, common: 'Spider plant' }];
  const got = readSearch('Spider plant', true, spider);
  expect(got).toEqual({ s: 'near', suggestion: 'Chlorophytum comosum', key: 1, why: 'similar', slug: 'chlorophytum-comosum' });
  expect(nameVerdict(got, 'Spider plant')).toBe('near');
  const ball = [{ slug: 'parodia-lenninghausii', name: 'Parodia lenninghausii', gbif: 2, syn: ['Notocactus lenninghausii'] }];
  expect(readSearch('Notocactus leninghausii', true, ball)).toEqual({ s: 'near', suggestion: 'Parodia lenninghausii', key: 2, why: 'spelling', slug: 'parodia-lenninghausii' });
  expect(readSearch('Spider plant', true, [{ slug: 'x', name: 'Ixora casei', common: 'Giant red' }])).toEqual({ s: 'missing' });
});

it('r396b 5: the pairs, and the rule the about page gives', () => {
  expect(COMPARE_PAIRS[1]).toEqual({ a: 'pinus-caribaea', b: 'pinus-sibirica', group: 'Two pines', by: 'low' });
  const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8');
  expect(how).toContain('a weather cell with land at all 25 points tested');
  expect(how).not.toContain('US units if you choose them');
  expect(readFileSync('src/routes/about/+page.svelte', 'utf8')).not.toMatch(/Not measured:[^.]*\bwind\b/);
});
