/**
 * What a cold figure carries where the reason to doubt it is out of sight: a browse tile, a search row, a related species,
 * the front page's tiles, a comparison, Today's list. "from 3 wild spots" where the climate rests on too few for a zone (round
 * 395), "reads warm" where the weather cell is part sea (round 398; the reviewer's reply 103): the species page says both in
 * full, and a figure printed away from it stood bare.
 */
import { fromRecords } from './few-records';
import { isPartSea } from './extremes';

export const READS_WARM = 'reads warm';
/** "from 3 wild spots", "reads warm", or both; empty where neither holds. */
export const lowNote = (records: number | null | undefined, sea: boolean, planted = false): string => [fromRecords(records, planted), sea ? READS_WARM : ''].filter(Boolean).join(', ');
/** The same, of a dossier's climate. */
export const lowNoteOf = (c: { records?: number | null; landFraction?: number | null; planted?: boolean }): string => lowNote(c.records, isPartSea(c.landFraction), c.planted);
/** After a low in a row or a tile: " from 3 wild spots, reads warm" or ", reads warm"; nothing where neither holds. */
export const lowTail = (records: number | null | undefined, sea?: boolean | 1, planted = false): string => `${fromRecords(records) ? ` ${fromRecords(records, planted)}` : ''}${sea ? `, ${READS_WARM}` : ''}`;

/** Round 425 (the reviewer's reply 128): where a page has a habitat climate and no record low; Compare says the same. */
export const NO_LOW = 'no record low on this page';
/**
 * Round 425 (Design's replies 30 and 31, the reviewer's 128 and 129): the cold a tile and a list's row say, a line each: the same
 * figure first on every one, the coldest month's nights, an average, which every page with a habitat climate has; under it the
 * record low, always, or that the page has none. The figure leads its line, so the numbers stand one under the other. Before, a
 * tile gave the low where there was one and the month's nights where there was not: two kinds of cold side by side. An index
 * written before it held the nights gives the low alone. "reads warm" is of the weather cell the low is read in, so it stands
 * after the low only; "from 3 wild spots" is of both. A search row, for finding a plant, gives the low alone (`rowFigures`).
 */
export function coldLines(e: { night?: number | null; low?: number | null; rec?: number | null; sea?: boolean | 1 }, t: (c: number) => string, after = ''): string[] {
  const said = (c: number, what: string, note: string) => `${t(c)} · ${what}${note ? `, ${note}` : ''}`;
  const low = e.low != null ? `${said(e.low, 'record low', lowNote(e.rec, !!e.sea))}${after}` : '';
  return e.night != null ? [said(e.night, "coldest month's nights, average", lowNote(e.rec, false)), low || NO_LOW] : low ? [low] : [];
}
/**
 * Round 433 (an outside review): the same two figures as a tile and a row show them, in one line: "59.0 °F average, 53.1 °F record low". What the first
 * is, is said once over the list (`FIRST_FIGURE`), and in full on each tile for a reader who hears the page (`coldLines`, unseen).
 * The low's words follow it as before; few spots are of both figures, so they are said once, of both.
 */
export const FIRST_FIGURE = "Average: of the coldest month's nights.";
export function coldShort(e: { night?: number | null; low?: number | null; rec?: number | null; sea?: boolean | 1 }, t: (c: number) => string, after = '', none = NO_LOW): string {
  if (e.night == null) return coldLines(e, t, after)[0] ?? '';
  const few = fromRecords(e.rec);
  const whole = (s: string) => s.replace(/ /g, '\u00a0'), night = whole(`${t(e.night)} average`); // a line breaks between the two figures, never in one
  if (e.low == null) return `${night}${few ? `, ${few}` : ''}, ${none}`;
  return `${night}, ${whole(`${t(e.low)} record low`)}${e.sea ? `, ${READS_WARM}` : ''}${after}${few ? `; both ${few}` : ''}`;
}
