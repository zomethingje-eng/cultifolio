/**
 * `--fill wild-extinct --bulk <dir> [--dry-run]` (round 429; the owner's choice of 27 December 2026, the reviewer's reply 131,
 * 2): a plant IUCN's Red List gives as Extinct in the Wild is given no habitat climate. Its records are of planted plants, or
 * of places where it no longer grows, and a climate read from them was shown as a habitat's on ten pages.
 *
 * Offline: which pages, from the matched read the site already holds (<bulk>/redlist-out, `scripts/redlist-build.ts`), so
 * only those pages are opened. IUCN's permission is for the page's own line alone, so the species file says only that no
 * climate is given, and names no list: the index, the lists, the CSV and the feeds have none, with no reason that is IUCN's.
 * The page itself, beside IUCN's category, says why (`wildExtinctWhy`). Pure: the step reads and writes the dossiers.
 */
import type { RedListEntry, RedListShown } from './redlist';

/** The climate's reason in the species file, naming no list. */
export const NOT_READ_AS_WILD = 'this plant’s records are not read as wild ones, so no habitat climate is given';
/** IUCN's words for the category, as the read's own table gives them. */
export const EXTINCT_IN_THE_WILD = 'Extinct in the Wild';
/** The page's words (the reviewer's reply 131, 2). */
export const WILD_EXTINCT_WHY = "IUCN's Red List gives this plant as Extinct in the Wild, so no habitat climate is given. Records of it may be of planted ones, or of places where it no longer grows.";

export const extinctInWild = (e: RedListEntry | null | undefined): boolean => !!e && typeof e === 'object' && e.w === EXTINCT_IN_THE_WILD;

/** The page's sentence, where its file leaves the climate out for this and the list says so still; else null (the file's own words stand). */
export const wildExtinctWhy = (climate: { status: string; detail?: string }, r: RedListShown | null): string | null =>
  climate.status === 'none' && climate.detail === NOT_READ_AS_WILD && extinctInWild(r?.entry) ? WILD_EXTINCT_WHY : null;

export type WildExtinctPage = {
  key: string;
  climate: { status: string; detail?: string };
  hardiness?: unknown;
  koppen?: unknown;
  upstream: Record<string, { status: string; at: string; detail?: string } | undefined>;
};
/** One page: its habitat climate, and what is worked out from it, taken off. True when it changed (or, dry, would). */
export function applyWildExtinct(d: WildExtinctPage, at: string, dry = false): boolean {
  if (d.climate.status !== 'ok') return false; // a page with none already gives its own reason
  if (dry) return true;
  d.climate = { status: 'none', detail: NOT_READ_AS_WILD };
  d.upstream.climate = { status: 'none', at, detail: NOT_READ_AS_WILD };
  delete d.upstream['climate.extremes'];
  delete d.hardiness;
  delete d.koppen;
  return true;
}
