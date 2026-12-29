/**
 * What the comparison box draws of a comparison (round 379; Design's reply 14, 5): the reader's own figure and the
 * habitat's, in the page's two inks, as two marks on one line. No hue says good or bad; where the marks stand does the
 * telling, the colder or darker at the left. The sentence says all of it, so the drawing is hidden from a screen reader.
 *
 * The line is never shorter than `WIDTH` units (°C, or mol/m²/day), so two figures a degree apart stand beside each other
 * and are not drawn at its two ends.
 */
import { FLORA_WORDS, type BesideAt, type BesideKind } from '$core/beside';

const WIDTH = 20;
/** Where each stands along the line, in per cent of it. */
export function besidePlaces(a: BesideAt): { yours: number; its: number; lo?: number; hi?: number } {
  const all = [a.yours, a.its, a.lo ?? a.its, a.hi ?? a.its];
  const lo = Math.min(...all), hi = Math.max(...all), w = Math.max(WIDTH, (hi - lo) * 1.1);
  const at = (v: number) => Math.round((50 + ((v - (lo + hi) / 2) / w) * 100) * 10) / 10;
  return { yours: at(a.yours), its: at(a.its), ...(a.lo != null && a.hi != null ? { lo: at(a.lo), hi: at(a.hi) } : {}) };
}

/**
 * The two marks' names under them (Design's reply 15): "your windowsill" and "its habitat", each kept within the line's own
 * width by its place along it. Round 442: beside a night the habitat's mark says which (`itsMark`). On one line where they stand clear of each other on the narrowest phone, else one above the other.
 */
export function besideNames(yours: string, at: { yours: number; its: number }, its = 'its habitat'): { yours: string; its: string; stack: boolean; said: string } {
  const LINE = 242, wide = (s: string) => s.length * 6.7;
  const span = (x: number, s: string) => { const l = (x / 100) * (LINE - wide(s)); return [l, l + wide(s)] as const; };
  const a = span(at.yours, yours), b = span(at.its, its);
  const order = at.yours === at.its ? `${yours} and ${its} at the same point` : at.yours < at.its ? `${yours} at the left, ${its} at the right` : `${its} at the left, ${yours} at the right`;
  return { yours, its, stack: a[0] < b[1] + 8 && b[0] < a[1] + 8, said: `Two marks on one line: ${order}` };
}

/** Round 442 (an outside review): the habitat's mark is its coldest month's average night beside a room's night or a location's, and its average coldest night of the year beside a space's lowest; both read "its habitat". */
export const itsMark = (k: BesideKind): string => (k === 'year' ? 'its coldest night' : k === 'night' || k === 'outdoors' ? 'its typical night' : 'its habitat');

/** The words that point to the flora's quotation, a part of their own: a link to it (round 436). */
const floraParts = (t: string): Array<{ t: string; k?: 'flora' }> => { const i = t.indexOf(FLORA_WORDS); return i < 0 ? [{ t }] : [{ t: t.slice(0, i) }, { t: FLORA_WORDS, k: 'flora' }, { t: t.slice(i + FLORA_WORDS.length) }]; };

/** The sentence in parts, the reader's figure and the habitat's each marked with its ink; the words are not changed. */
export function besideParts(text: string, a: BesideAt | undefined): Array<{ t: string; k?: 'yo' | 'its' | 'flora' }> {
  if (!a) return [{ t: text }];
  const y = text.indexOf(a.yoursS), from = y + a.yoursS.length;
  // The habitat's figure stands in brackets, or after "reads" where the reader's is inside the typical places' span, or after "gives" where it is light.
  const i = Math.max(text.indexOf(`(${a.itsS})`, from) + 1, text.indexOf(`reads ${a.itsS}`, from) + 6, text.indexOf(`gives ${a.itsS}`, from) + 6);
  if (y < 0 || !text.startsWith(a.itsS, i)) return [{ t: text }];
  return [{ t: text.slice(0, y) }, { t: a.yoursS, k: 'yo' as const }, { t: text.slice(from, i) }, { t: a.itsS, k: 'its' as const }, ...floraParts(text.slice(i + a.itsS.length))].filter((p) => p.t);
}
