import type { Units } from '$core/units';

/**
 * A stored source sentence as the page prints it (round 182, the review hand-off's 68.33 (6) and (11)). The sentences are
 * written at build and kept in the dossier: "across the 1703 distinct grid cells holding 1145 of the 1875 in-range
 * records", "ETOPO 2022, 2013 m (cell mean)", which read beside "1,714 cells" as another style and, for the elevation,
 * as two years. A count of four figures or more followed by its noun gets its separators (never a year: a year is not
 * followed by a unit or a count's noun); in °F and inches the elevation is given in feet with the metres kept.
 */
const COUNTED = /\b(\d{4,})(?= (?:m\b|km\b|distinct\b|grid\b|cells?\b|areas?\b|records?\b|in-range\b|openly\b|of the\b))/g;

export function srcWords(s: string, u: Units = 'metric'): string {
  let out = s.replace(COUNTED, (n) => Number(n).toLocaleString('en-GB'));
  if (u === 'us') out = out.replace(/\b([\d,]+) m \(cell mean\)/g, (_, m: string) => `${Math.round(Number(m.replace(/,/g, '')) * 3.28084).toLocaleString('en-GB')} ft (${m} m, cell mean)`);
  return out;
}

/** A count in a sentence, with its separators: "1,703". */
export const count = (n: number) => n.toLocaleString('en-GB');
