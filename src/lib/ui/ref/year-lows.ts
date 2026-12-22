import { niceAxis, tickText, MAX_TICKS } from '../../climate/axis';
import { meanOfLows } from '../../dossier/hardiness';
import { cToF, fToC, type Units } from '../../core/units';
/**
 * "How cold it gets" (round 113; SPECIES 21): the habitat's lowest night of each year, drawn. The page held the 44 yearly
 * lows its USDA zone is the mean of (`climate.extremes.lows`, round eighty-seven) without drawing them. This reads them for
 * the chart: one bar a year with a low (a year the series holds too few days of is a gap, never a zero), their mean, and
 * the coldest year. The figures are the series' own; nothing is worked out here that the hardiness section does not state.
 */
export interface YearLow { year: number; c: number }
export interface YearLows {
  bars: Array<YearLow | { year: number; c: null }>;
  /** Years with a low. */
  n: number;
  meanC: number;
  coldest: YearLow;
  warmest: YearLow;
  from: number;
  to: number;
}

export function yearLows(lows: { from: number; t: ReadonlyArray<number | null> } | null | undefined): YearLows | null {
  if (!lows || !lows.t.length) return null;
  const bars = lows.t.map((c, i) => ({ year: lows.from + i, c: typeof c === 'number' && Number.isFinite(c) ? c : null }));
  const held = bars.filter((b): b is YearLow => b.c !== null);
  if (!held.length) return null;
  const meanC = meanOfLows(lows)!;
  // The first year of the coldest low: a tie names the earlier year.
  const coldest = held.reduce((a, b) => (b.c < a.c ? b : a));
  const warmest = held.reduce((a, b) => (b.c > a.c ? b : a));
  return { bars, n: held.length, meanC, coldest, warmest, from: bars[0].year, to: bars[bars.length - 1].year };
}

/**
 * How often a year fell below a line (round 144; GROWERS 42 b): of the years with a low, those whose lowest night fell
 * below the lower edge of the habitat's own USDA half zone (1a from −60 °F, each half zone 5 °F). A count of the bars
 * drawn: no curve is fitted and no return period stated. Null where there is no zone (the series too short for one, or
 * a mean below 1a or above 13b, which have no lower edge of their own).
 */
export function belowZone(y: YearLows, zone: string | null | undefined): { k: number; n: number; edgeF: number; edgeC: number; zone: string } | null {
  const m = zone ? /^(\d{1,2})([ab])$/.exec(zone) : null;
  if (!m) return null;
  const steps = (Number(m[1]) - 1) * 2 + (m[2] === 'b' ? 1 : 0);
  if (steps < 0 || steps > 25) return null;
  const edgeF = -60 + steps * 5;
  const edgeC = ((edgeF - 32) * 5) / 9;
  const held = y.bars.filter((b): b is YearLow => b.c !== null);
  return { k: held.filter((b) => b.c < edgeC).length, n: held.length, edgeF, edgeC, zone: m[0] };
}

/**
 * A scale for the chart: round ticks covering the lows, the mean and the cold floor. Round 182 (the review hand-off's
 * 68.16): the step is chosen in the reader's unit (1, 2 or 5 times a power of ten, at most six ticks), so a chart in °F
 * reads "0, 5, 10" and not the converted Celsius steps "18, 21, 25, 28". `min`, `max` and `ticks` are in °C, for the
 * drawing; `labels` are the ticks in the reader's unit, the true minus.
 */
export function lowsScale(values: number[], units: Units = 'metric'): { min: number; max: number; ticks: number[]; labels: string[] } {
  const us = units === 'us';
  const ax = niceAxis(values.map((c) => (us ? cToF(c) : c)), false, MAX_TICKS, 1);
  const back = (v: number) => (us ? fToC(v) : v);
  return { min: back(ax.lo), max: back(ax.hi), ticks: ax.ticks.map(back), labels: ax.ticks.map((t) => tickText(t, ax.step)) };
}
