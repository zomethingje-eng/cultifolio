/**
 * Round 421: `--fill few-places` (the reviewer's reply 125). Whether a plant's records fall in few places is counted over every in-range
 * record, and a dossier keeps no position of a restricted one. So the fill derives each page named again as the dry run does (offline, from
 * the download, sending nothing) and writes only `occurrences.fewPlaces`, the mark a build writes (`markFewPlaces`), and only where the
 * derivation holds the records the page counts. No figure moves, and no position is written or printed.
 *
 * With `--count` it writes no page: a list instead (`PLACES_LIST`), a page a line, its mark and the records the page counts. `--fill few-places
 * --from <list>` then writes those marks, on the pages that still count the same, reading no download: the pass takes over an hour, the list a minute.
 */
import { FEW_PLACES, fewPlaces, markFewPlaces, type InRangePlaces } from '$core/cites-points';
import type { Dossier } from './schema';

type Page = Pick<Dossier, 'occurrences' | 'climate'>;
export type PlacesFillWhy = 'few wild places' | 'kept rounded' | 'exact again' | 'as it was' | 'not derived' | 'records differ';
export const placesFillCounts = (): Record<PlacesFillWhy, number> => ({ 'few wild places': 0, 'kept rounded': 0, 'exact again': 0, 'as it was': 0, 'not derived': 0, 'records differ': 0 });

export const PLACES_LIST = 'few-places.tsv';
const counted = (p: Page): string => `${p.occurrences.nOpenInRange}\t${p.occurrences.nRestrictedInRange}`;
/** A line of the list: the page, its mark (yes, no, or - for none) and its records, open and restricted. */
export const placesLine = (key: string, page: Page): string => `${key}\t${page.occurrences.fewPlaces === undefined ? '-' : page.occurrences.fewPlaces ? 'yes' : 'no'}\t${counted(page)}`;
/** The page with the list's mark, or null where it holds it already; 'moved' where the page no longer counts the records the list does. */
export function withListedMark<D extends Page>(page: D, line: string): D | 'moved' | null {
  const [, mark, ...n] = line.split('\t'), to = mark === 'yes' ? true : mark === 'no' ? false : undefined;
  if (n.join('\t') !== counted(page)) return 'moved';
  if (page.occurrences.fewPlaces === to) return null;
  const { fewPlaces: _was, ...o } = page.occurrences;
  return { ...page, occurrences: { ...o, ...(to === undefined ? {} : { fewPlaces: to }) } };
}

/** The page with its mark, or why it is left: `page` only where the mark is another than the one stored. */
export function placesFillOf<D extends Page>(prev: D, derived: Page, all: InRangePlaces | undefined): { why: PlacesFillWhy; page?: D } {
  if (!all) return { why: 'not derived' };
  const a = prev.occurrences, b = derived.occurrences;
  if (a.nOpenInRange !== b.nOpenInRange || a.nRestrictedInRange !== b.nRestrictedInRange) return { why: 'records differ' };
  const page = { ...prev, occurrences: { ...a } }, was = fewPlaces(prev);
  markFewPlaces(prev, page, all);
  const is = fewPlaces(page), why = is === was ? 'as it was' : is ? (all.squares <= FEW_PLACES.squares ? 'few wild places' : 'kept rounded') : 'exact again';
  return page.occurrences.fewPlaces === a.fewPlaces ? { why } : { why, page };
}
export const placesFillLine = (c: Record<PlacesFillWhy, number>, written: number, dry: boolean): string =>
  `--fill few-places: ${Object.values(c).reduce((n, x) => n + x, 0)} pages read, ${written} ${dry ? 'would be written' : 'written'} with a mark; ${Object.entries(c).map(([k, n]) => `${n} ${k}`).join(', ')}.`;
