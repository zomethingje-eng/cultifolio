/**
 * The words of the span beside the cold figure (round 374; the reviewer's replies 85 and 86 give each case its words), in one
 * place: the card, the sheet, the zone, Compare and "Set it beside where you grow" read them from here. "Most" is said where
 * the span leaves the two ends out. No case is ever said as no spread.
 */
import type { Alike } from '../climate/alike';
import { tempN, tempUnit, UNIT_SPACE, type Units } from './units';
import { usdaOfMean } from '../dossier/hardiness';

type A = Alike | null | undefined;
/**
 * A span to print: two or more other weather cells, two or more of them read. `meanC`, the figure shown: the ends are held to a
 * tenth of a degree and it is not, so an end that differs from it by that rounding alone is written as the figure itself (round
 * 426: "Typical places: 34.9 to 36.9 °F" under a place read at 34.8, which is one of them). A figure truly outside (`outside`) moves no end.
 */
export function spanOf(a: A, meanC?: number | null): { lo: number; hi: number; most: boolean } | null {
  if (!a || !(a.squares > 1) || !(a.read > 1) || a.lo == null || a.hi == null) return null;
  const c = meanC == null || !Number.isFinite(meanC) || side(a.lo, a.hi, meanC) ? null : meanC;
  return { lo: c == null ? a.lo : Math.min(a.lo, c), hi: c == null ? a.hi : Math.max(a.hi, c), most: a.min != null };
}
/** Which side of the two ends a figure falls, held to the tenth they are held to. */
const side = (lo: number, hi: number, meanC: number): 'colder' | 'milder' | null => { const c = Math.round(meanC * 10) / 10; return c < lo ? 'colder' : c > hi ? 'milder' : null; };
export const oneOther = (a: A): number | null => (a && a.squares === 1 && a.read === 1 && a.lo != null ? a.lo : null);

/** "−31 to −23 °C": whole degrees, or a tenth where whole ones would say one figure twice or all but. */
export function rangeText(lo: number, hi: number, u: Units, digits: 0 | 1 = 0): string {
  const d = digits || Math.abs(hi - lo) < 2 ? 1 : 0, a = tempN(lo, u, d), b = tempN(hi, u, d);
  return `${a === b ? a : `${a} to ${b}`}${UNIT_SPACE}${tempUnit(u)}`;
}
/** A span's two ends in whole degrees, or in tenths where whole ones would put the figure shown on the wrong side of an end (4.8 over 4.7 to 7.6 is not over "5 to 8"). */
export function spanText(s: { lo: number; hi: number }, meanC: number | null | undefined, u: Units): string {
  const at = (c: number, d: 0 | 1) => Number(tempN(c, u, d).replace('\u2212', '-'));
  const m = meanC == null ? null : at(meanC, 1), moved = m != null && ((m >= at(s.lo, 1)) !== (m >= at(s.lo, 0)) || (m <= at(s.hi, 1)) !== (m <= at(s.hi, 0)));
  return rangeText(s.lo, s.hi, u, moved ? 1 : 0).replaceAll(' ', UNIT_SPACE);
}
const oneText = (c: number, u: Units, digits: 0 | 1 = 0) => `${tempN(c, u, digits)}${UNIT_SPACE}${tempUnit(u)}`;

/** The card's one line. `meanC`: the figure over it. */
export function cardLine(a: A, u: Units, meanC?: number | null): string {
  if (!a) return 'Typical places not worked out yet';
  const s = spanOf(a, meanC), one = oneOther(a);
  if (s) return `${s.most ? 'Most typical places' : 'Typical places'}: ${spanText(s, meanC, u)}`; // whole on its line
  if (one != null) return `Other typical place: ${oneText(one, u, 1)}`;
  if (a.squares) return 'Other typical places not read yet';
  if (a.same) return 'Typical places share this weather cell';
  return a.unread ? 'Other typical places not read' : 'No other place is as typical';
}

/** The sheet's sentences. `meanC`: the figure shown. */
export function sheetLines(a: A, meanC: number, u: Units): string[] {
  if (!a) return ['The other typical places are not worked out for this page yet.'];
  const s = spanOf(a, meanC), one = oneOther(a);
  if (one != null) return [`The other typical place reads ${oneText(one, u, 1)}.`];
  if (!s) return [a.squares ? 'What the other typical places read is not on this page yet.' : a.same ? 'The other typical places share this weather cell.' : a.unread ? 'The other typical places stand in weather cells that are mostly sea, or far above or below them, so their nights are not read.' : 'No other place is as typical.'];
  const out: string[] = [];
  const so = a.read < a.squares ? `${a.read} of the ${a.squares} other weather cells are read so far. In those, ` : '';
  if (s.most) out.push(`${so ? `${so}eight` : 'Eight'} in ten of the typical places read from ${rangeText(s.lo, s.hi, u, 1)}; all of them, from ${rangeText(Math.min(a.min!, s.lo), Math.max(a.max!, s.hi), u, 1)}.`);
  else out.push(`${so ? `${so}the` : 'The'} typical places, this one among them, read from ${rangeText(s.lo, s.hi, u, 1)}.`);
  const off = outside(a, meanC);
  if (off) out.push(`The place shown is ${off} than most.`);
  return out;
}
/** Where the figure shown falls outside its own span. */
export function outside(a: A, meanC: number): 'colder' | 'milder' | null {
  const s = spanOf(a);
  return s && side(s.lo, s.hi, meanC);
}

/** Whose the zone under the name is, and the run of the typical places': on its tap, for a screen reader, and in "How cold it gets". */
export function zoneWords(a: A, zone: string, u: Units, meanC?: number | null): string {
  const here = `${zone} at the place shown.`, run = zoneRun(a, zone, meanC);
  return run ? `${here} ${run}` : `${here} ${cardLine(a, u)}.`;
}
export function zoneRun(a: A, zone: string, meanC?: number | null): string | null {
  const s = spanOf(a, meanC), one = oneOther(a), z = (c: number) => usdaOfMean(c).zone;
  if (one != null) return `The other typical place is in ${z(one)}${z(one) === zone ? ' too' : ''}.`;
  if (!s) return null;
  const who = s.most ? 'Most typical places' : 'The typical places', lo = z(s.lo), hi = z(s.hi);
  return lo !== hi ? `${who} run from ${lo} to ${hi}.` : `${who} are in ${lo}${lo === zone ? ' too' : ''}.`;
}

/** Whether a grower's figure falls within the span, its ends in it, as both are printed. `meanC`: the figure shown, as `spanOf` takes it. */
export function within(a: A, c: number, u: Units, meanC?: number | null): boolean {
  const s = spanOf(a, meanC), p = (x: number) => Number(tempN(x, u, 1).replace('\u2212', '-'));
  return !!s && p(c) >= p(s.lo) && p(c) <= p(s.hi);
}
/** Under the comparison's sentence where the figure falls outside the span, and where there is none. */
export function besideLine(a: A, u: Units, meanC?: number | null): string | null {
  const s = spanOf(a, meanC);
  if (s) return `${s.most ? 'Most' : 'The'} typical places read from ${rangeText(s.lo, s.hi, u, 1)}.`;
  return a ? sheetLines(a, NaN, u)[0] : null;
}
/** Compare marks its row only where the two spans do not meet and the figures are over 2 °C apart; a page with no span stands as its one figure. */
export function spansApart(xs: ReadonlyArray<{ meanC: number; a: A }>): boolean {
  const r = xs.map((x) => { const s = spanOf(x.a); return { m: x.meanC, lo: Math.min(s?.lo ?? x.meanC, x.meanC), hi: Math.max(s?.hi ?? x.meanC, x.meanC) }; });
  return r.some((p, i) => r.some((q, j) => j > i && Math.abs(p.m - q.m) > 2 && (p.hi < q.lo || q.hi < p.lo)));
}

/** The one-time move of the built pages (the reviewer's reply 90): a figure outside its span, or more than 2 °C from the middle, with every weather cell read. */
export const farFromMiddle = (a: A, meanC: number): boolean => !!a && a.squares > 0 && a.read === a.squares && (outside(a, meanC) != null || (a.mid != null && Math.abs(meanC - a.mid) > 2));
