/**
 * The browse table (round eighty-seven, C1): every species of the index, by its place in the index, with what the
 * browse pages filter, count, list and export, and nothing else. No photograph: a page's tiles read their entries for
 * that (the show blocks, or the index held whole), and nothing of the table goes to the browser.
 *
 * Under a manifest that names `browse.json`, the build's product is read (the corpus build writes it with
 * `browseTableOf`, in the same pass as the index, so its places are the index's); otherwise the server derives it from
 * the index it holds (the fixture's, a static corpus's) once per index. A manifest that names no `browse.json` and no
 * index the Worker may read is said as such by the page (`BROWSE_UNBUILT`), never shown as no species.
 *
 * Columns, not rows, so the file is about 4 MB for 48,375 species rather than 7, and parsed in one pass.
 */
import type { SeasonKey } from '$core/season-key';
import { slugify, genusOf } from '$core/names';
import type { IndexEntry } from '$dossier/index-entry';
import { GROUP_LETTER } from './habitat-filters';
import type { Rd } from '$dossier/read-day';

export interface BrowseTable {
  v: 1;
  /** How many species: every column's length. */
  n: number;
  name: string[];
  /** The page id: a number for Kew's `k<plant_name_id>`, the id itself otherwise. */
  key: Array<number | string>;
  /** The page's own GBIF key, 0 where it has none. */
  gbif: number[];
  /** The address, by place, only where it is not `slugify(name)`. */
  slug: Record<string, string>;
  /** The headline English name, '' for none. */
  common: string[];
  families: string[];
  /** Index into `families`, -1 for none. */
  family: number[];
  /** Every origin name the index writes (TDWG level-3 names, and the few wider ones). */
  origins: string[];
  /** Each species' origins, as indexes into `origins`. */
  origin: number[][];
  /** One letter a species: `o` habitat climate known, `n` none, `p` pending, `r` refused, `?` anything else. */
  climate: string;
  /** iNaturalist's observations marked captive or cultivated (`IndexEntry.grown`), -1 where the list does not count it. */
  grown: number[];
  /** The day the page last changed in substance, as days since 1970 (`IndexEntry.changed`), 0 where the index has none. */
  changed: number[];
  /**
   * The record low, °C to one decimal (`IndexEntry.low`; round eighty-seven, derived agent, C5), null where the index has
   * none (no record low shown, or an index built before). Absent in a table written before: read as none known.
   */
  low?: Array<number | null>;
  /** Round 376: the places whose record low was read in a weather cell part sea (`IndexEntry.sea`). Absent in a table written before. */
  sea?: number[];
  /** Round 414: the places whose rain a year stations show to be far too high (`IndexEntry.wet`). Absent in a table written before. */
  wet?: number[];
  /**
   * Round 412: where each record low was read (`IndexEntry.spot`): every state or province once, and each species' place in
   * it, -1 where none is held. Absent in a table written before, or of an index that holds none: the page says nothing of it.
   */
  spots?: string[];
  spot?: number[];
  /**
   * Round 180 (the review hand-off's 82.2), for the genus sheet and the CSV, kept small (about 10 bytes a species): the
   * records the habitat climate rests on (`IndexEntry.rec`, 0 where none), the rain a year in whole mm (`rain`, -1 where
   * none) and the season, one letter a species (`yr`, `SEASON_LETTER`; '-' where none). Absent in a table written
   * before: read as none known.
   */
  rec?: number[];
  rain?: number[];
  yr?: string;
  /**
   * Round 202 (the review hand-off's 77.2 and 77.3): the habitat's coldest month's mean night, °C to one decimal
   * (`IndexEntry.night`, null where none); the care group, one letter a species (`GROUP_LETTER`, '-' where the page
   * states none); Kew's life form, each distinct description once (`lifes`) and each species' place in it (`life`, -1 where
   * Kew's file gives none). Absent in a table written before: no such filter is offered.
   */
  night?: Array<number | null>;
  /**
   * Round 311 (the owner's D52): the day the habitat figures were read (`IndexEntry.rd`), days since 1 January 2026, null
   * where none; where a species' sources were read on different days, its first day here and its last in `rdTo`, by row.
   * Absent in a table written before: the page says the day read is not held for its rows.
   */
  rd?: Array<number | null>;
  rdTo?: Record<number, number>;
  /**
   * Round 351 (Design's hand-off of 21 December 2026): one digit a species, 1 where its page has a photograph
   * (`IndexEntry.photos` above 0), 0 where not: what "A species at random" draws by (`randomPool`). Absent in a table
   * written before.
   */
  ph?: string;
  grp?: string;
  lifes?: string[];
  life?: number[];
  /*
   * No `first` column (round eighty-seven's review of stage 2): the day a page was first seen was written here as
   * days since 1970 and read by nothing, +526 kB of browse.json's growth; the index keeps it (`IndexEntry.first`). A
   * table written with it is still a table (the column is not read).
   */
}

/** One letter a season (`SeasonKey`), for the table's `yr`. */
export const SEASON_LETTER: Record<SeasonKey, string> = { summer: 's', spread: 'p', winter: 'w', flat: 'f', frozen: 'z', even: 'e', fog: 'g', none: 'n' };
const LETTER_SEASON = Object.fromEntries(Object.entries(SEASON_LETTER).map(([k, l]) => [l, k])) as Record<string, SeasonKey>;
/** Round 311: row `i` as the rows `spanOf` reads: its climate, and its `rd` where the table holds one. */
export function readRowAt(t: Pick<BrowseTable, 'climate' | 'rd' | 'rdTo'>, i: number): { climate: string; rd?: Rd } {
  const climate = climateOfLetter(t.climate[i]);
  const lo = t.rd?.[i];
  if (typeof lo !== 'number' || !Number.isInteger(lo)) return { climate };
  const hi = t.rdTo?.[i];
  return { climate, rd: typeof hi === 'number' ? [lo, hi] : lo };
}

/** The records, the rain a year and the season of row `i`, each null where the table holds none. */
export function habitatAt(t: Pick<BrowseTable, 'rec' | 'rain' | 'yr'>, i: number): { rec: number | null; rain: number | null; yr: SeasonKey | null } {
  const rec = t.rec?.[i], rain = t.rain?.[i], l = t.yr?.[i];
  return { rec: typeof rec === 'number' && rec > 0 ? rec : null, rain: typeof rain === 'number' && rain >= 0 ? rain : null, yr: (l && LETTER_SEASON[l]) || null };
}

export const BROWSE_FILE = 'browse.json';
/** The page's words when a corpus is read through its files and its manifest names no browse table. */
export const BROWSE_UNBUILT = 'This build of the reference has no browse table yet. Search and the species pages work as before.';

const CLIMATE: Record<string, string> = { ok: 'o', none: 'n', pending: 'p', refused: 'r' };
export const climateOfLetter = (c: string): string => ({ o: 'ok', n: 'none', p: 'pending', r: 'refused' })[c] ?? '';

/** The table of an index, in its order. Pure: the build and the Worker write the same table of the same index. */
export function browseTableOf(index: ReadonlyArray<Pick<IndexEntry, 'key' | 'gbif' | 'slug' | 'name' | 'common' | 'family' | 'origin' | 'climate' | 'grown' | 'changed' | 'low' | 'sea' | 'wet' | 'spot' | 'rec' | 'rain' | 'yr' | 'night' | 'group' | 'life' | 'rd'> & Partial<Pick<IndexEntry, 'photos'>>>): BrowseTable {
  const families: string[] = [], famAt = new Map<string, number>();
  const origins: string[] = [], orAt = new Map<string, number>();
  const t: BrowseTable = { v: 1, n: index.length, name: [], key: [], gbif: [], slug: {}, common: [], families, family: [], origins, origin: [], climate: '', grown: [], changed: [], low: [], sea: [], wet: [], rec: [], rain: [], yr: '', night: [], rd: [], rdTo: {}, grp: '', lifes: [], life: [] };
  let yr = '', grp = '', ph = '';
  const lifeAt = new Map<string, number>();
  const spots: string[] = [], spot: number[] = [], spAt = new Map<string, number>();
  let climate = '';
  index.forEach((e, i) => {
    t.name.push(e.name);
    t.key.push(/^k[1-9]\d{0,9}$/.test(e.key) ? Number(e.key.slice(1)) : e.key);
    t.gbif.push(typeof e.gbif === 'number' && e.gbif > 0 ? e.gbif : 0);
    if (e.slug !== slugify(e.name)) t.slug[i] = e.slug;
    t.common.push(e.common ?? '');
    if (e.family) { let f = famAt.get(e.family); if (f === undefined) { famAt.set(e.family, (f = families.length)); families.push(e.family); } t.family.push(f); } else t.family.push(-1);
    t.origin.push([...new Set(e.origin ?? [])].map((o) => { let k = orAt.get(o); if (k === undefined) { orAt.set(o, (k = origins.length)); origins.push(o); } return k; }));
    climate += CLIMATE[e.climate] ?? '?';
    ph += (e.photos ?? 0) > 0 ? '1' : '0';
    t.grown.push(typeof e.grown === 'number' && Number.isFinite(e.grown) && e.grown >= 0 ? e.grown : -1);
    t.changed.push(typeof e.changed === 'number' && Number.isInteger(e.changed) && e.changed > 0 ? e.changed : 0);
    t.low!.push(typeof e.low === 'number' && Number.isFinite(e.low) ? Math.round(e.low * 10) / 10 : null);
    if (e.sea) t.sea!.push(i);
    if (e.wet) t.wet!.push(i);
    if (e.spot) { let k = spAt.get(e.spot); if (k === undefined) { spAt.set(e.spot, (k = spots.length)); spots.push(e.spot); } spot.push(k); } else spot.push(-1);
    t.rec!.push(typeof e.rec === 'number' && Number.isInteger(e.rec) && e.rec > 0 ? e.rec : 0);
    t.rain!.push(typeof e.rain === 'number' && Number.isFinite(e.rain) && e.rain >= 0 ? Math.round(e.rain) : -1);
    yr += (e.yr && SEASON_LETTER[e.yr]) || '-';
    t.night!.push(typeof e.night === 'number' && Number.isFinite(e.night) ? Math.round(e.night * 10) / 10 : null);
    if (Array.isArray(e.rd)) { t.rd!.push(e.rd[0]); t.rdTo![i] = e.rd[1]; } else t.rd!.push(typeof e.rd === 'number' && Number.isInteger(e.rd) ? e.rd : null);
    grp += (e.group && GROUP_LETTER[e.group]) || '-';
    const lf = typeof e.life === 'string' ? e.life.trim() : '';
    if (lf) { let k = lifeAt.get(lf); if (k === undefined) { lifeAt.set(lf, (k = t.lifes!.length)); t.lifes!.push(lf); } t.life!.push(k); } else t.life!.push(-1);
  });
  if (spots.length) { t.spots = spots; t.spot = spot; }
  t.grp = grp;
  t.climate = climate;
  t.ph = ph;
  t.yr = yr;
  return t;
}

/**
 * The front page's count of the browse pages' "grown" filter (round eighty-seven, the integration): the species with
 * observations in cultivation on iNaturalist, as /browse?grown=1 counts them; null where the table counts none at all
 * (an index whose entries carry no such count: not counted, never "none grown"). Written by the build beside the table
 * (`BROWSE_COUNTS_FILE`), so the front page reads a file of a few bytes and never the table.
 */
export const BROWSE_COUNTS_FILE = 'browse-counts.json';
export interface BrowseCounts { grown: number | null }
export function browseCountsOf(t: Pick<BrowseTable, 'grown'>): BrowseCounts {
  let counted = false, grown = 0;
  for (const g of t.grown) { if (g >= 0) counted = true; if (g > 0) grown++; }
  return { grown: counted ? grown : null };
}

/**
 * What `--index` says of the two files (round eighty-seven's review, the stage-1 plan): the table's species, which are
 * the index's, and the count beside it, as read back from what was written; a file that does not parse as one is said so.
 */
export function browseWords(table: string | undefined, counts: string | undefined, how = 'written'): string {
  let t: unknown = null, c: unknown = null;
  try { t = table ? JSON.parse(table) : null; } catch { /* said below */ }
  try { c = counts ? JSON.parse(counts) : null; } catch { /* said below */ }
  const tw = isBrowseTable(t) ? `${BROWSE_FILE} ${how} with ${t.n} species` : `${BROWSE_FILE} NOT ${how}: ${table ? 'it is not a browse table' : 'the manifest names none'}`;
  const g = (c as BrowseCounts | null)?.grown;
  const cw = c && typeof c === 'object' && (g === null || (typeof g === 'number' && Number.isInteger(g))) ? `${BROWSE_COUNTS_FILE} ${how} (${g === null ? 'grown: not counted' : `grown by someone: ${g} species`})` : `${BROWSE_COUNTS_FILE} NOT ${how}: ${counts ? 'it is not a count' : 'the manifest names none'}`;
  return `${tw}, ${cw}`;
}

const isInts = (x: unknown, n: number) => Array.isArray(x) && x.length === n && x.every((v) => Number.isInteger(v));
/** Whether a file read is a browse table of `species` species, every column whole (a short column would shift every place after it). */
export function isBrowseTable(x: unknown, species?: number): x is BrowseTable {
  const t = x as BrowseTable;
  if (!t || typeof t !== 'object' || t.v !== 1 || !Number.isInteger(t.n) || (species !== undefined && t.n !== species)) return false;
  const n = t.n;
  return Array.isArray(t.name) && t.name.length === n && t.name.every((s) => typeof s === 'string')
    && Array.isArray(t.key) && t.key.length === n
    && isInts(t.gbif, n) && isInts(t.family, n) && isInts(t.grown, n) && isInts(t.changed, n)
    && Array.isArray(t.common) && t.common.length === n
    && Array.isArray(t.families) && Array.isArray(t.origins)
    && Array.isArray(t.origin) && t.origin.length === n && t.origin.every((o) => Array.isArray(o))
    && typeof t.climate === 'string' && t.climate.length === n
    && !!t.slug && typeof t.slug === 'object'
    // Round eighty-seven (C5): the column is optional, a table written before has none; one present is whole.
    && (t.low === undefined || (Array.isArray(t.low) && t.low.length === n && t.low.every((x) => x === null || (typeof x === 'number' && Number.isFinite(x)))))
    && (t.wet === undefined || (Array.isArray(t.wet) && t.wet.every((x) => Number.isInteger(x) && x >= 0 && x < n)))
    && (t.sea === undefined || (Array.isArray(t.sea) && t.sea.every((x) => Number.isInteger(x) && x >= 0 && x < n)))
    && (t.spot === undefined || (isInts(t.spot, n) && Array.isArray(t.spots)));
}

/**
 * The species "A species at random" draws from (round 351; Design's hand-off of 21 December 2026): the rows with a
 * photograph and a habitat climate, whichever rule brought them to the list. /random draws from this list and /views
 * counts it, so the number said is the number drawn from. Null for a table written before the photographs' column.
 */
export function randomPool(t: Pick<BrowseTable, 'n' | 'climate' | 'ph'>): number[] | null {
  if (typeof t.ph !== 'string' || t.ph.length !== t.n) return null;
  const out: number[] = [];
  for (let i = 0; i < t.n; i++) if (t.ph[i] === '1' && t.climate[i] === 'o') out.push(i);
  return out;
}

/** A species' record low as the table holds it (°C, one decimal), or null where none is known (round eighty-seven, C5). */
export const lowAt = (t: BrowseTable, i: number): number | null => t.low?.[i] ?? null;

/** Where its record low was read, as the table holds it, or null (round 412). */
export const spotAt = (t: Pick<BrowseTable, 'spot' | 'spots'>, i: number): string | null => t.spots?.[t.spot?.[i] ?? -1] ?? null;

/** A species' page id and address as the table holds them. */
export const keyAt = (t: BrowseTable, i: number): string => (typeof t.key[i] === 'number' ? `k${t.key[i]}` : String(t.key[i]));
export const slugAt = (t: BrowseTable, i: number): string => t.slug[i] ?? slugify(t.name[i]);
export const genusAt = (t: BrowseTable, i: number): string => genusOf(t.name[i]);
