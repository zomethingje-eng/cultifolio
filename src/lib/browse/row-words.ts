/**
 * The words of a species row in the search panel (round 104; the second hand-off's round 9): figures, never "climate
 * known". Each figure is the index's, read from the dossier as the species page shows it (`low`, `rain`, `yr`).
 *
 * - With a habitat climate: "record low 4.4 °C · 941 mm of rain a year", in the reader's units. Round 425 (the reviewer's reply
 *   129, the owner's yes): one cold figure and the rain, since a row is for finding a plant; a page with no record low gives the
 *   rain alone, never the nights' average in its place. The average and the season are on the tile, the list and the page. A figure the
 *   index does not hold (an index built before round 104 has no `rain` or `yr`) is left out, never said as none.
 * - With none: what the page has, its first native region and its photographs ("Cape Provinces and 2 more · 36
 *   photographs"). It does not say "no habitat climate" on every row; a genus with none says so once, on its own row.
 */
import { temp, rain, type Units } from '$core/units';
import { SEASON_HEAD, isSeasonKey } from '$core/season-key';
import { coldLines, lowTail } from '$core/low-note';
import { rainTail } from '$core/rain-note';

export interface RowEntry { climate?: string; /** Round 425: the coldest month's nights, their average (`IndexEntry.night`). */ night?: number; low?: number; /** Round 395: the records its climate rests on, said after the low where they are too few for a zone. */ rec?: number; /** Round 398: its weather cell is part sea (`IndexEntry.sea`), so the low reads warm. */ sea?: boolean | 1; rain?: number; /** Round 414: stations show that rain far too high (`IndexEntry.wet`). */ wet?: boolean | 1; yr?: unknown; origin?: readonly string[]; photos?: number }

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export function rowFigures(e: RowEntry, u: Units): string {
  if (e.climate === 'ok') {
    return [
      typeof e.low === 'number' ? `record low ${temp(e.low, u, 1)}${lowTail(e.rec, e.sea)}` : '',
      typeof e.rain === 'number' ? `${rain(e.rain, u)} of rain a year${rainTail(e.wet)}` : ''
    ].filter(Boolean).join(' · ');
  }
  const o = e.origin ?? [];
  const where = o.length ? `${o[0]}${o.length > 1 ? ` and ${o.length - 1} more` : ''}` : '';
  const ph = typeof e.photos === 'number' ? `${e.photos.toLocaleString('en-GB')} photograph${e.photos === 1 ? '' : 's'}` : '';
  return [where, ph].filter(Boolean).join(' · ');
}

/** Round 425: a related species' tile, a line each: the cold as every tile says it (`coldLines`), then the rain and the season. Empty with no figure. */
export function tileLines(e: RowEntry, u: Units): string[] {
  if (e.climate !== 'ok') return [];
  const rest = [typeof e.rain === 'number' ? `${rain(e.rain, u)} of rain a year${rainTail(e.wet)}` : '', isSeasonKey(e.yr) ? lower(SEASON_HEAD[e.yr]) : ''].filter(Boolean).join(' · ');
  return [...coldLines(e, (c) => temp(c, u, 1)), ...(rest ? [rest] : [])];
}

/**
 * Round 422 (the fourth outside review): where the words typed are an older name of two species, what tells them apart is where
 * each grows wild and not its rain: "native to Venezuela, Bolivia and 3 more". Empty where the index holds no region of it.
 * Round 431: and where an everyday name is several plants' alike. Two long regions are cut to the first, so no row grows by a line.
 */
export function nativeTo(e: RowEntry): string {
  const o = e.origin ?? [];
  if (!o.length) return '';
  const said = o.length > 3 ? `${o[0]}, ${o[1]} and ${o.length - 2} more` : o.length === 1 ? o[0] : `${o.slice(0, -1).join(', ')} and ${o[o.length - 1]}`;
  return `native to ${o.length > 1 && said.length > 40 ? `${o[0]} and ${o.length - 1} more` : said}`;
}

/**
 * Round 311 (the coordinator's D76): the cards of a strip whose tiles print habitat figures, as `tileLines` draws them.
 * A strip's line says the day its tiles' figures were read (`RelRead`), so it spans these alone; a strip none of whose
 * tiles prints a figure (the genus strip, whose catalogue rows carry none) has no line.
 */
export function figuredRows<T extends { climate?: string }>(cs: readonly T[], u: Units): T[] {
  return cs.filter((c) => tileLines(c as unknown as RowEntry, u).length > 0);
}
