/**
 * The scale of each small chart under "The year at the habitat" (rounds 165 and 166; the charts hand-off's 59 and 60).
 *
 * Until round 164 each measure had one fixed span for every species, and a month beyond it was drawn at the span's edge:
 * a figure the page does not hold (12,725 pages on 2 December 2026). Now each chart is scaled to the species:
 *  1. low and high: the lowest and highest of everything the chart draws (the twelve months, the 10th and 90th
 *     percentiles where the spread is drawn, and the reader's figures where "Compare with" lays them on);
 *  2. the span: the larger of the measure's minimum span and that range with 6% room;
 *  3. centred on the middle of the range;
 *  4. slid back inside what is possible (nothing below zero; humidity and cloud cover not above 100%; day length 0 to
 *     24 h) without changing its span, or the whole of what is possible where the span is wider than it.
 * A chart whose range with its room is wider than the minimum span says "wider scale".
 *
 * The minimum spans were worked out on 2 December 2026 from every page with a climate (45,156; scripts/dev/r165-scales.ts):
 * day length, the 90th percentile of the line's swing over the year (6.8 h); the others, the 75th percentile of the range
 * with the shaded spread (humidity 20 points, dryness 1.17 kPa, wind 3.5 m/s, cloud cover 47 points), each rounded to a
 * plain number. /about/how names them from this table.
 */
export type SmallKey = 'day' | 'rh' | 'vpd' | 'wind' | 'cloud';
export const MIN_SPAN: Readonly<Record<SmallKey, number>> = { day: 7, rh: 20, vpd: 1.2, wind: 3.5, cloud: 50 };
export const LIMITS: Readonly<Record<SmallKey, readonly [number, number]>> = { day: [0, 24], rh: [0, 100], vpd: [0, Infinity], wind: [0, Infinity], cloud: [0, 100] };
export const ROOM = 0.06;

/** The minimum spans in words, from the table above: what the species page's "How this section is made" and /about/how say. */
export const SPAN_WORDS = `${MIN_SPAN.day}\u00a0h for day length, ${MIN_SPAN.rh} points of humidity, ${MIN_SPAN.vpd}\u00a0kPa for the dryness of the air, ${MIN_SPAN.wind}\u00a0m/s of wind and ${MIN_SPAN.cloud} points of cloud cover`;

export type SmallScale = { lo: number; hi: number; wider: boolean };

export function smallScale(k: SmallKey, values: ReadonlyArray<number | null | undefined>): SmallScale {
  const ok = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const [floor, ceil] = LIMITS[k];
  const min = MIN_SPAN[k];
  if (!ok.length) return { lo: Math.max(floor, 0), hi: Math.max(floor, 0) + min, wider: false };
  const a = Math.min(...ok), b = Math.max(...ok);
  const room = (b - a) * (1 + ROOM);
  const wider = room > min;
  let span = Math.max(min, room);
  if (span >= ceil - floor) return { lo: floor, hi: ceil, wider };
  const mid = (a + b) / 2;
  let lo = mid - span / 2, hi = mid + span / 2;
  if (lo < floor) { hi += floor - lo; lo = floor; }
  if (hi > ceil) { lo -= hi - ceil; hi = ceil; }
  span = hi - lo;
  return { lo, hi, wider };
}
