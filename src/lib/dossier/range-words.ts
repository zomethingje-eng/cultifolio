/**
 * Round 439 (an outside test of 28 December 2026: the snapdragon's hardiness was read in Normandy; the reviewer's replies 140 and 141): the
 * pages whose shown place, or a tenth or more of whose records, lies outside Kew's own words for the range. Kew gives those words and the
 * records are GBIF's; a garden plant long escaped is recorded where it was never wild, and nothing in a record says so.
 *
 * Which pages: `range-words.json`, made by scripts/dev/r439-range-words.py, whose rule is made to miss rather than to accuse, and by a list
 * read by hand. No figure is changed. An entry holds the words and the place it was read against, so a page whose words changed, whose
 * typical spot moved or whose records grew by more than a tenth loses the note until the rule is run again: a stale note is never shown.
 *
 * It stands in the food caution's place and in its stead, since it says more (reply 140, 3).
 */
import { fnv64 } from '$core/img';
import listed from './range-words.json';

/** The words' mark; the place's mark, or '' where the place is not outside; the share of the records outside, or 0; the records read. */
type Entry = [words: string, place: string, share: number, records: number];
export const mark = (s: string): string => fnv64(s).slice(0, 8);
export type RangeNote = { text: string; place: boolean };

/** "about 1 in 6"; from two fifths up, in tenths: "about 7 in 10". */
export const oneIn = (share: number): string => (share < 0.4 ? `about 1 in ${Math.round(1 / share)}` : `about ${Math.round(share * 10)} in 10`);

type Page = { key: unknown; distribution: { kew?: { area?: string } }; climate: { status: string; place?: string; records?: number; extremes?: unknown } };
export function rangeNote(d: Page, pages: Readonly<Record<string, unknown>> = listed.pages): RangeNote | null {
  const e = pages[String(d.key)] as Entry | undefined, area = d.distribution.kew?.area, c = d.climate;
  if (!e || !area || c.status !== 'ok' || e[0] !== mark(area)) return null;
  const place = !!e[1] && e[1] === mark(c.place ?? ''), records = e[2] > 0 && Math.abs((c.records ?? 0) - e[3]) <= e[3] / 10;
  if (!place && !records) return null;
  const gives = `Kew gives the range as “${area}”.`;
  if (!place) { const n = oneIn(e[2]); return { place, text: `${gives} ${n[0].toUpperCase()}${n.slice(1)} of the records here lie outside it. They may be of planted or escaped plants, or of wild ones those words do not cover, and they can widen the figures.` }; }
  return { place, text: `${gives} The place shown${c.extremes ? ', where the cold is read,' : ''} lies outside it. It may be of planted or escaped plants, or of wild ones those words do not cover.${records ? ` So do ${oneIn(e[2])} of the records.` : ''}` };
}
