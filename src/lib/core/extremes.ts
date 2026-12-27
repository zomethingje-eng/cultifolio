/**
 * Reduce a multi-decade daily series (NASA POWER, MERRA-2, 0.5° × 0.625°) to the
 * extremes a grower cares about, and correct them to the elevation of the
 * finer climate cell the normals came from.
 *
 * Lapse rate: 6.5 °C per 1000 m is the environmental standard; the correction
 * is applied to temperatures only and stated in the provenance.
 */

export interface DailySeries {
  /** ISO dates, parallel arrays; -999 is POWER's fill value and is dropped. */
  dates: string[];
  tmin: number[];
  tmax: number[];
  precip?: number[];
}

export interface Extremes {
  years: number;
  days: number;
  minAbs: number;
  minP01: number;
  minP05: number;
  maxAbs: number;
  maxP99: number;
  frostDaysPerYear: number;
  /** Nights at or below 0 °C over the whole series: the count the rate is made from, so one night in forty years is one night, not 0.0. */
  frostNights: number;
  /** Elevation delta applied, metres (target − source). 0 if none. */
  lapseAppliedM: number;
}

export const LAPSE_C_PER_M = 0.0065;

/** Linear-interpolated percentile of a sorted array; q in [0, 1]. The one quantile: the climate provider imports it too. */
export function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return NaN;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos),
    hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export function reduceExtremes(s: DailySeries, elevDeltaM = 0): Extremes {
  const corr = -LAPSE_C_PER_M * elevDeltaM;
  const tmin: number[] = [],
    tmax: number[] = [];
  const years = new Set<string>();
  let frost = 0;
  for (let i = 0; i < s.dates.length; i++) {
    const a = s.tmin[i],
      b = s.tmax[i];
    if (a == null || b == null || a <= -900 || b <= -900) continue;
    const mn = a + corr,
      mx = b + corr;
    tmin.push(mn);
    tmax.push(mx);
    years.add(s.dates[i].slice(0, 4));
    if (mn <= 0) frost++;
  }
  tmin.sort((p, q) => p - q);
  tmax.sort((p, q) => p - q);
  const ny = Math.max(1, years.size);
  return {
    years: years.size,
    days: tmin.length,
    minAbs: tmin[0],
    minP01: quantile(tmin, 0.01),
    minP05: quantile(tmin, 0.05),
    maxAbs: tmax[tmax.length - 1],
    maxP99: quantile(tmax, 0.99),
    frostDaysPerYear: frost / ny,
    frostNights: frost,
    lapseAppliedM: elevDeltaM
  };
}

/** A series is usable when it covers at least 20 years at 95% completeness. */
export function extremesUsable(e: Extremes): boolean {
  return e.years >= 20 && e.days >= e.years * 365 * 0.95;
}

/**
 * The one wording of frost frequency, from the count: the page and the sheet both use it, so they cannot disagree.
 * A series without the count (an older dossier) recovers it from the rate; the rederive writes the count.
 */
/** One formatter, made once: a count with its thousands separator, "16,071" as the rain figures print theirs (round sixty; words 20). */
const COUNT = new Intl.NumberFormat('en-US');
/** Under this share of land a weather cell part sea reads its nights warmer, and the page says so (round 178). */
export const PART_SEA = 0.8;
export const isPartSea = (land: number | null | undefined): boolean => land != null && land < PART_SEA;
/** The share of land as said of a cell part sea: whole, and never "80%", which is not one. */
const landPct = (land: number): number => Math.min(PART_SEA * 100 - 1, Math.round(land * 100));
/** Round 376 (the reviewer's reply 92, 2): on the card and Compare; on the sheet and after every comparison; and why there is no zone. */
export const readsWarm = (land: number): string => `Reads warm: cell ${landPct(land)}% land`;
export const seaWarning = (land: number): string => `This weather cell is ${landPct(land)}% land. The sea keeps its nights warmer than the land's, so this figure is likely too mild.`;
export const NO_ZONE_SEA = 'Its weather cell is part sea, so its nights read too mild for a zone.';
/** The frost nights of the whole series, as every surface counts them. */
export const frostNightsOf = (ex: { frostDaysPerYear: number; frostNights?: number; years: number }): number => ex.frostNights ?? Math.round(ex.frostDaysPerYear * ex.years);

/** Round 376 (the reviewer's reply 91, 4): no frost read there is not no frost at the plant, on a coast. */
export const NO_FROST_READ = 'no frost read in this weather cell';
export function frostWording(ex: { frostDaysPerYear: number; frostNights?: number; years: number }, land?: number | null): string {
  const nights = frostNightsOf(ex);
  if (nights === 0) return isPartSea(land) ? NO_FROST_READ : `no frost in ${ex.years} years`;
  if (nights < ex.years) return `${nights} frost night${nights === 1 ? '' : 's'} in ${ex.years} years`;
  // The count and its rate, not "about N a year": a rounding the rule does not make (round fifty-nine; the round forty-one review, 2).
  return `${COUNT.format(nights)} frost nights in ${ex.years} years, ${(nights / ex.years).toFixed(1)} a year`;
}

/** Which of a row's figures read warm: why Compare does not mark it (round 409; the reviewer's reply 107). `of` counts the row's figures. */
export const readWarmIn = (n: number, of: number, word: 'warm' | 'high' = 'warm'): string => `${n === 1 ? 'one of these reads' : n < of ? 'some of these read' : of === 2 ? 'both of these read' : 'all of these read'} ${word}`;
