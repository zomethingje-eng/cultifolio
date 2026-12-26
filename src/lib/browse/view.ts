/**
 * A browse view as the server sends it to the page (round eighty-seven; $lib/browse/load.server): every link worked out,
 * nothing of the table. Apart from the server module so the page imports its types alone.
 */
import type { BrowseQuery } from './engine';

/**
 * An entrance page's grown figure in words (round eighty-seven, the review of stage 1, S1): "not counted" where the
 * reference counts none, never 0; the count, and how many of the page's species are not counted, where it counts some.
 */
export const grownFigure = (f: { grown: number | null; grownNotCounted: number }, fmt: (n: number) => string): string =>
  f.grown === null ? 'not counted' : `${fmt(f.grown)}${f.grownNotCounted ? ` (${fmt(f.grownNotCounted)} not counted)` : ''}`;

export interface Link { label: string; href: string; n?: number; on?: boolean; plus?: boolean; /** The value a form sends for it (a family's or a genus's address). */ value?: string }
export interface ViewItem {
  slug: string;
  name: string;
  common?: string;
  family?: string;
  where: string;
  /** Native to the ticked regions and nowhere else. */
  only?: boolean;
  /** The habitat climate in the catalogue's words. */
  climate: string;
  /** The same in the list's column, whose head says "Habitat climate": known, none, pending, not asked, not checked. */
  climateCell: string;
  climateKnown: boolean;
  /** iNaturalist's observations marked captive or cultivated; null where the list does not count the species. */
  grown: number | null;
  /**
   * The record low, °C (round eighty-seven, stage 2: the index's `low`): null for a species with none; absent where the
   * index holds no record lows at all (`BrowseView.lows` false), which the list says as "not in this index".
   */
  low?: number | null;
  /** Round 412: in the order by the record low, the state or province and country that low was read in; absent in every other order, and where the index holds none. */
  lowIn?: string;
  /** Round 200: the rain a year in mm and the season's key, null for none; absent where the table holds no such column. */
  rain?: number | null;
  yr?: import('$core/season-key').SeasonKey | null;
  /** Round 395 (D229): the records the climate rests on, only where they are too few for a zone, so its lows are said with them. */
  rec?: number;
  /** Round 398 (the reviewer's reply 103): its record low was read in a weather cell part sea, so it is said to read warm. */
  sea?: boolean;
  /** Round 414: stations show its rain a year to be far too high, so it is said to read high. */
  wet?: boolean;
  /** Round 202 (77.3): the habitat's coldest month's mean night, °C; null for none; absent where the table holds no such column. */
  night?: number | null;
  thumb?: string;
  credit?: string;
}
export interface BrowseView {
  base: string;
  query: BrowseQuery;
  qs: string;
  /** Round 412: what "Share link" gives: a family's, a genus's or a region's own page where the list is that alone, else this address. */
  shareHref: string;
  /** Region codes the address names that the scheme does not hold, left out of the view and said (`BrowseQuery.gone`). */
  gone?: string[];
  title: string;
  total: number;
  /** Round 416: with filters on, how many the list holds without them: the one region's, genus's or family's the address names, or the reference's. Absent with none on, and where the address names two such. */
  of?: number;
  filtered: boolean;
  items: ViewItem[];
  photosRead: boolean;
  rail: {
    line: Link[];
    options: Array<Link & { code: string; level: number; open?: string }>;
    ticked: Array<Link & { code: string }>;
    countries: Link[];
    modes: { any: Link; all: Link } | null;
    families: Link[];
    familiesWith: number;
    moreFamilies?: string;
    genera: Link[];
    generaWith: number;
    moreGenera?: string;
    /** `uncounted`: the reference counts no species' cultivated observations; `notCounted`: of these, how many it does not count (S1). */
    flags: Array<Link & { key: 'climate' | 'grown' | 'only'; disabled?: boolean; uncounted?: boolean; notCounted?: number }>;
    /**
     * Round 200 (the review hand-off's 77): the habitat's record low, rain a year and season, in that order. `absent`: the
     * table holds no such column; `unplaced`: of the species the other filters give, those with no such figure.
     */
    habitat: Array<{ key: import('./habitat-filters').FacetKey; absent: boolean; unplaced: number; choices: Link[]; /** Kew's life form: every word, where the rail shows the first few. */ more?: string; with?: number }>;
  };
  pills: Link[];
  clear?: string;
  fixes: Link[];
  wide: Link[];
  views: { tiles: string; list: string; map: string };
  /** "Most grown" (with the habitat climate first, the default, or alone) is absent where nothing is counted (S1); "record low" where the index holds none. */
  sorts: { grownc?: string; grown?: string; az: string; low?: string; night?: string };
  /** Round 202 (77.11): in an order by the record low or the night, how many results have no such figure and follow, A to Z. */
  sortUnplaced: number;
  /** Round 404: in the order by the record low, how many of the results have one with no rank and follow the others. */
  lowsLast: number;
  /** Round 404: the names of the regions ticked, a region's page's own among them. */
  regions: string[];
  partSea: number;
  /** Round 202 (77.1): where a long ordered list can be jumped to, each a label and its page. */
  jumps: Link[];
  /** Whether the index holds record lows (round eighty-seven, stage 2). */
  lows: boolean;
  /**
   * The results map (C7), on the map view only: each level-3 region the results are native to, with how many, the ones the
   * view is filtered by marked (every result is native there: they are off the colour scale), each other one a link that
   * narrows to the species native there as well; and the species Kew gives only a wider region, by that region.
   */
  map: { regions: Array<{ code: string; label: string; slug: string; n: number; /** Where the map writes it (lon, lat) and whether it is small (1: drawn with a ring to press). */ at: [number, number, number]; filtered: boolean; href?: string }>; wide: Array<{ label: string; n: number }> } | null;
  /** The view as a pin keeps it (C6): its browse query, the page it is, its title and its count. */
  pin: { view: string; href: string; label: string; n: number };
  /** What the map picker starts from (C7): the regions ticked, any or all, and the rest of the query, to which it adds its regions. */
  picker: { r: string[]; all: boolean; rest: string };
  /** The grown count's standing: none counted, some, or all; of these results' species, how many are not counted; whether the address asked for "grown". */
  grown: { state: 'all' | 'some' | 'none'; notCounted: number; asked: boolean };
  pages: { from: number; to: number; prev?: string; next?: string };
  csv: string;
  sources: string;
  built: string | null;
  /** Round 311: the span of days the rows shown were read (`spanOf`); the page's line from it (`listReadLine`). */
  read: { any: boolean; held: boolean; span: { from: string; to: string } | null };
  /** A photograph of the view's species for its share image, with its credit, or none. */
  share: { src: string; alt: string } | null;
}

