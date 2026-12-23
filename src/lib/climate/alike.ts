/**
 * The span beside the cold figure (round 374; the reviewer's replies 84 to 86, Design's reply 11). A page reads its nights at
 * one typical place; others are as typical, and theirs can be several degrees apart. This keeps what those places read.
 *
 * - The places: the climate cells whose coldest month is within `TYPICAL_TIE_C` of the nearest to the median, the shown one apart.
 * - They are counted by NASA POWER cell (a "weather cell"), since forty places in one are one reading: a weather cell's
 *   reading is the middle of its places', each the mean of the yearly lowest nights corrected to that place's height.
 * - A weather cell that is mostly sea, or a place more than `MAX_LAPSE_M` from its height, is not read, as for the shown place.
 * - The span takes the shown place in, since it is one of them: the lowest and highest; from `MANY` others up the 10th and 90th
 *   percentile, with the two ends kept beside it. The shown figure can then stand outside its span, and the page says so.
 */
import { quantile, LAPSE_C_PER_M } from '$core/extremes';
import { r1 } from '$core/num';

/** From this many other weather cells the span is the middle eight in ten. */
export const MANY = 10;

export interface Alike {
  /** The other weather cells the typical places stand in, and how many of them were read. */
  squares: number;
  read: number;
  /** Other typical places that share the shown one's weather cell, or stand where none is read: said where `squares` is 0. */
  same?: number;
  unread?: number;
  /** °C, one decimal. One other: `lo` and `hi` are its reading. */
  lo?: number;
  hi?: number;
  /** The middle of the typical places, the median of the weather cells' readings, the shown place's own among them where it is as typical. */
  mid?: number;
  /** The two ends of the whole list, from `MANY` others read up. */
  min?: number;
  max?: number;
}
/** A weather cell's mean yearly lowest night at its own height; null where it has no usable series. */
export interface SquareLow { meanC: number; elevationM?: number }
/** One of the other typical places: its weather cell, its height, and whether that weather cell is mostly land. */
export interface TypicalPlace { square: string; elevationM?: number; land: boolean }

/** The figure at a place's height, or null where the correction is over `maxM`. */
export const atHeight = (q: SquareLow, elevationM: number | undefined, maxM: number): number | null => {
  const d = elevationM != null && elevationM >= 0 && q.elevationM != null ? Math.round(elevationM - q.elevationM) : 0;
  return Math.abs(d) > maxM ? null : q.meanC - LAPSE_C_PER_M * d;
};

/** `low`: null, no series for it; undefined, not read yet. */
export function alikeSpan(o: { shown: { square: string; meanC: number }; others: TypicalPlace[]; low: (square: string) => SquareLow | null | undefined; maxM: number }): Alike {
  const by = new Map<string, TypicalPlace[]>();
  let same = 0, unread = 0;
  for (const p of o.others) {
    if (p.square === o.shown.square) same++;
    else if (!p.land) unread++;
    else by.set(p.square, [...(by.get(p.square) ?? []), p]);
  }
  let squares = 0;
  const at: number[] = [];
  for (const [square, places] of by) {
    const q = o.low(square);
    if (q === undefined) { squares++; continue; }
    const reads = q ? places.map((p) => atHeight(q, p.elevationM, o.maxM)).filter((x): x is number => x != null).sort((a, b) => a - b) : [];
    if (!reads.length) { unread += places.length; continue; }
    squares++;
    at.push(quantile(reads, 0.5));
  }
  const out: Alike = { squares, read: at.length, ...(same ? { same } : {}), ...(unread ? { unread } : {}) };
  if (!at.length) return out;
  if (squares === 1) return { ...out, lo: r1(at[0]), hi: r1(at[0]) };
  const all = [...at, o.shown.meanC].sort((a, b) => a - b), ends = { lo: r1(all[0]), hi: r1(all[all.length - 1]) };
  return at.length < MANY ? { ...out, ...ends } : { ...out, lo: r1(quantile(all, 0.1)), hi: r1(quantile(all, 0.9)), min: ends.lo, max: ends.hi };
}

/**
 * Of the equally typical places, the one that best stands for them (the reviewer's reply 89): the middle is the median of the
 * weather cells' readings, as the span counts them; the place whose own reading is nearest it, to a tenth of a degree, is
 * taken, then the one with the most records, then the first by its cell. Null with fewer than two weather cells read.
 */
export function mostTypical<P extends { square: string; meanC: number; n: number; id: string }>(places: readonly P[]): { place: P; middle: number } | null {
  const by = new Map<string, number[]>();
  for (const p of places) by.set(p.square, [...(by.get(p.square) ?? []), p.meanC]);
  if (by.size < 2) return null;
  const up = (a: number, b: number) => a - b, middle = quantile([...by.values()].map((x) => quantile(x.sort(up), 0.5)).sort(up), 0.5), off = (p: P) => r1(Math.abs(p.meanC - middle));
  return { middle, place: [...places].sort((a, b) => off(a) - off(b) || b.n - a.n || (a.id < b.id ? -1 : 1))[0] };
}
