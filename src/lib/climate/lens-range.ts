/**
 * Where the reader's figure sits in the recorded range (round 148; GROWERS 42 d, the owner's decision of 30 November
 * 2026): for each measure the lens compares, one fixed phrase by where the reader's figure falls against the habitat's
 * 10th to 90th percentile across its cells for the same months (the same season, as the year panel moves them):
 *
 * - "inside the range it is recorded in"
 * - "below it: colder than nine in ten of the cells it is recorded in" (drier, dimmer, cooler for the others)
 * - "above it: warmer than nine in ten of the cells it is recorded in" (wetter, brighter)
 *
 * A position, stated. It never says "too", "will", "needs", "safe" or "risk", and nothing about the plant: the range is
 * where its records are, not the limit of where it can grow (RANGE_NOTE). A figure on an edge is inside. A month whose
 * figure is missing is left out, never guessed.
 */
import { monthRunsText } from './lens-outdoors';

export type RangeWords = { label: string; below: string; above: string };
export const NIGHTS: RangeWords = { label: 'Your nights', below: 'colder', above: 'warmer' };
export const DAYS: RangeWords = { label: 'Your days', below: 'cooler', above: 'warmer' };
export const RAIN: RangeWords = { label: 'Your rain', below: 'drier', above: 'wetter' };
export const LIGHT: RangeWords = { label: 'Its light', below: 'dimmer', above: 'brighter' };
/**
 * The room's night, where no thermometer stands at the plant (round 359). The one figure of a space's cold read against the
 * months' average nights: a coldest night, or the temperature a space is held at, is an extreme, and was read against
 * them until round 364 (the reviewer's reply 77, 1).
 */
export const ROOM_NIGHT: RangeWords = { label: 'Your room at night', below: 'colder', above: 'warmer' };

export const RANGE_NOTE = 'The range is where its records are, not the limit of where it can grow.';
/** Words a range line never holds (the owner's decision; tests/unit/r148a-lens-range.test.ts reads every line for them). */
export const NEVER_SAID = ['too', 'will', 'needs', 'need', 'safe', 'risk'];

export type Where = 'below' | 'in' | 'above';
export const whereOf = (v: number, lo: number, hi: number): Where => (v < lo ? 'below' : v > hi ? 'above' : 'in');

/**
 * One measure's line. `yours`, `lo` and `hi` are twelve values in the reader's months (index 0 is the reader's January),
 * the habitat's already moved to the same season; null where the month has no figure.
 */
export function rangeLine(w: RangeWords, yours: ReadonlyArray<number | null | undefined>, lo: ReadonlyArray<number | null | undefined>, hi: ReadonlyArray<number | null | undefined>): string | null {
  const by: Record<Where, number[]> = { below: [], in: [], above: [] };
  for (let k = 0; k < 12; k++) {
    const v = yours[k], a = lo[k], b = hi[k];
    if (v == null || a == null || b == null || !Number.isFinite(v) || !Number.isFinite(a) || !Number.isFinite(b)) continue;
    by[whereOf(v, Math.min(a, b), Math.max(a, b))].push(k);
  }
  const when = (ms: number[]) => (ms.length === 12 ? 'Every month' : monthRunsText(ms).replace(/^./, (c) => c.toUpperCase()));
  const parts: string[] = [];
  if (by.below.length) parts.push(`${when(by.below)}: below it, ${w.below} than nine in ten of the cells it is recorded in`);
  if (by.in.length) parts.push(`${when(by.in)}: inside the range it is recorded in`);
  if (by.above.length) parts.push(`${when(by.above)}: above it, ${w.above} than nine in ten of the cells it is recorded in`);
  return parts.length ? `${w.label}. ${parts.join('; ')}.` : null;
}
