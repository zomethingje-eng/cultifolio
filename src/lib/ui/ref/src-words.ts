import type { Units } from '$core/units';

/**
 * A stored source sentence as the page prints it (round 182, the review hand-off's 68.33 (6) and (11)). The sentences are
 * written at build and kept in the dossier: "across the 1703 distinct grid cells holding 1145 of the 1875 in-range
 * records", "ETOPO 2022, 2013 m (cell mean)", which read beside "1,714 cells" as another style and, for the elevation,
 * as two years. A count of four figures or more followed by its noun gets its separators (never a year: a year is not
 * followed by a unit or a count's noun); in °F and inches the elevation is given in feet with the metres kept.
 */
const COUNTED = /\b(\d{4,})(?=\s(?:m\b|km\b|distinct\b|grid\b|cells?\b|areas?\b|records?\b|in-range\b|openly\b|of the\b))/g;
/**
 * A figure and its unit in a stored sentence (round 246): the dossiers were written with a plain space, so the page joins
 * them with the no-break space as it prints them, and "2,013" never ends a line with "m" on the next. A compound unit
 * is joined too ("6.5 °C/km", "4 m²"; round 247: the lapse rate's "°C/km" was left plain); a word after the letters
 * ("5 months") is not a unit.
 */
const FIGURE_UNIT = /(\d) (m|km|mm|°C)(?![\p{L}\d])/gu;

export function srcWords(s: string, u: Units = 'metric'): string {
  let out = s.replace(COUNTED, (n) => Number(n).toLocaleString('en-GB'));
  if (u === 'us') out = out.replace(/\b([\d,]+)\sm \(cell mean\)/g, (_, m: string) => `${Math.round(Number(m.replace(/,/g, '')) * 3.28084).toLocaleString('en-GB')}\u00a0ft (${m}\u00a0m, cell mean)`);
  return out.replace(FIGURE_UNIT, '$1\u00a0$2');
}

/** A stored line's figures joined to their units, and nothing else changed (round 248: the sources list's details). */
export const unitJoin = (s: string) => s.replace(FIGURE_UNIT, '$1\u00a0$2');

/** A count in a sentence, with its separators: "1,703". */
export const count = (n: number) => n.toLocaleString('en-GB');
