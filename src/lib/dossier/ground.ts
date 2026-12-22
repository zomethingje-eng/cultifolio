/**
 * Round 301 (DATA-1's track C; the hand-off's part 6, item 3 and "Cold"; the reviewer's reply 11, parts 2, 4 to 6): what
 * the maps say under a page's places. Four map sources, read by one pass of every page (`--fill ground`), each a list
 * source of round 291 whose entry the build writes from a tally here, never from a name:
 *
 * - `soil-temperature` (16, SoilTemp, version 2): the soil's temperature in the coldest month, 0 to 5 cm deep, a model's
 *   output, read at the page's climate cells as CHELSA is: the median and the 10th to 90th percentile.
 * - `rock-usgs` (17, the USGS State Geologic Map Compilation, 2017) and `rock-egdi` (18, EGDI 1:1M surface lithology):
 *   the mapped rock under the page's places, a place being a climate cell (round 277's unit), read at the cell's own
 *   records' points. Water and units with no rock type are "not mapped here", as are places off the map.
 * - `rock-ultramafic` (19, ultramafic soils of the Americas): the records' own points, counted as records.
 *
 * Records whose coordinates were rounded or withheld by their publisher (`dataGeneralizations` or
 * `informationWithheld` set) are left out of 17, 18 and 19: a rounded point can fall on the wrong rock. 16 reads cells,
 * as the climate does.
 *
 * Pure: the maps are given as functions (`scripts/ground/` prepares and loads them), so the rules are tested on small
 * fixtures. The words are the reviewer's reply 11, part 2.
 */
import { cToF } from '../core/units';
import { quantile } from '$core/extremes';
import { NOT_ASKED, NOT_SHOWN, NO_ENTRY, listTemp, type ListEntry } from './lists';
import { ECO_FLOOR } from './ecoregion-view';

/** Round 277's floor: a rock is named only where it lies under a tenth of the places on the map and at least two. */
export const GROUND_FLOOR = ECO_FLOOR;
/** Three names at most (reply 11, part 4: "three rock types, then a count in plain text"). */
export const GROUND_NAMED = 3;
/** Rock types named in brackets after a broader class: "carbonate sedimentary rock under 75 (dolostone 38, limestone 37)". */
export const GROUND_IN_BRACKETS = 2;
/**
 * The most bytes a rock line's value may take: reply 11's 600 bytes a row, less the row's own markup once the board's
 * classes draw it, the label and the credit with its note. A line over it is cut by its list, never by its credit (reply
 * 11, part 4). The reviewer's reply 32, part 1: the second rock in a bracket goes first, from the last class back; a
 * class named keeps its leading rock (no bracket is cut whole); only then the last class, which joins the rest. The
 * budget holds the longest line that rule makes on any page of the fill of 17 December, plus a margin (r301a 7): 340
 * bytes, on k2919167's USGS line, read by scripts/dev/r301-longest-line.ts; the longest with both rocks in every bracket
 * is 352 (k2469306), so at 360 no page of that fill is cut. Round 343 (reply 52; the coordinator's decision A of 19
 * December; the reviewer's reply 53, b): the line's not-read sentence, in reply 53's words ("1 more of its places was not
 * read: …"), makes the longest 421 bytes (k2469306), so at 430 no page of that fill is cut by the sentence either; at
 * 360, 284 USGS lines would have named a class or a bracketed rock fewer, and at 420 k2469306 a bracketed rock.
 */
export const GROUND_TEXT_BYTES = 430;
/**
 * Round 343 (the reviewer's reply 53, c): the most bytes of markup a mapped-rock row may take as the species page draws
 * it, a card's row a ceiling, set as the text's limit is: the largest row of the read, plus a margin. A US row costs 338
 * bytes besides its line (the credit rule 2 asks for: the map's name and link, version, licence, "not the soil"), so
 * reply 11's 600 is the EGDI row's alone: the US row's largest is 758 bytes (k2469306), its ceiling 800. The EGDI row's
 * largest is 606 (k300503) with reply 53's words, its ceiling 620 (reply 54: by the same rule, as 600 would have cut a
 * rock type from k300503 and k2712574). The list build stops on a row over its card's ceiling.
 */
export const GROUND_ROW_BYTES: Readonly<Record<string, number>> = { 'rock-usgs': 800, 'rock-egdi': 620 };

/** One in-range record placed to within 10 km (the climate's `forClimate`), with its cell of the climate grid. */
export interface GroundPoint {
  lat: number;
  lon: number;
  /** The record's GBIF id. */
  key: number;
  /** The id of the climate grid's cell it falls in ("row:col"), as the climate names its cells. */
  cell: string;
  /** Its publisher rounded or withheld its coordinates (`dataGeneralizations` or `informationWithheld` set). */
  rounded: boolean;
  /** Which of the two fields is set (`WITHHELD`'s bits), so the tally counts them apart (the coordinator, 17 December). */
  withheld?: number;
  /** The two fields' values where set, on GBIF's search path (the download's are in round 300's file): for step 2's list. */
  values?: { dataGeneralizations?: string; informationWithheld?: string };
  /** The record came by GBIF's search (its own answer holds both fields), not from the download (round 300's file says). */
  search?: boolean;
}

/** What one page gives the maps: the cells the habitat climate rests on, and the records in them. */
export interface GroundInput {
  cells: readonly string[];
  points: readonly GroundPoint[];
}

// ---- 16: soil temperature at the cells ------------------------------------------------------------------------------

/** A layer on the climate grid's cells: the value in °C, or null where the cell holds none (the sea). */
export interface CellLayer {
  at(row: number, col: number): number | null;
}

/** The cells holding a value, and the median and the 10th and 90th percentiles across them, in °C to a tenth. */
export interface SoilTally {
  places: number;
  p10: number;
  p50: number;
  p90: number;
}

const tenth = (x: number) => Math.round(x * 10) / 10;

/** Fewer than three cells with a value give no line, as the climate itself needs three. */
export function soilTally(cells: readonly string[], layer: CellLayer): SoilTally | null {
  const v: number[] = [];
  for (const id of cells) {
    const [row, col] = id.split(':').map(Number);
    const x = layer.at(row, col);
    if (x != null && Number.isFinite(x)) v.push(x);
  }
  if (v.length < 3) return null;
  v.sort((a, b) => a - b);
  return { places: v.length, p10: tenth(quantile(v, 0.1)), p50: tenth(quantile(v, 0.5)), p90: tenth(quantile(v, 0.9)) };
}

/** A number as the page writes one: a tenth, a true minus sign, °C or °F. */
export function degrees(c: number, unit: 'C' | 'F' = 'C'): string {
  const x = tenth(unit === 'F' ? cToF(c) : c);
  return `${x < 0 ? '−' : ''}${Math.abs(x).toFixed(1)}`;
}

/** The count in the page's own words for its climate's unit: "83 places" (reply 11: whatever word the page uses). */
const count = (n: number, word: string) => `${n.toLocaleString('en-GB')} ${n === 1 ? word.replace(/s$/, '') : word}`;

/**
 * The value of the soil line (reply 11, part 2): "median 4.9 °C across its 83 places · 10th to 90th percentile 2.5 to
 * 10.7 °C". The label ("Soil, coldest month · modelled · 0 to 5 cm deep") and the credit are the card's.
 */
/** The soil's entry: soilWords with each temperature in both units by `listTemp`, the page's wrapper showing one. */
export function soilLine(t: SoilTally, places = 'places'): string {
  return `median ${listTemp(t.p50)} across its ${count(t.places, places)} · 10th to 90th percentile ${listTemp(t.p10, t.p90)}`;
}
export function soilWords(t: SoilTally, unit: 'C' | 'F' = 'C', places = 'places'): string {
  const u = unit === 'F' ? '°F' : '°C';
  return `median ${degrees(t.p50, unit)} ${u} across its ${count(t.places, places)} · 10th to 90th percentile ${degrees(t.p10, unit)} to ${degrees(t.p90, unit)} ${u}`;
}

// ---- 17 and 18: the rock under the places ---------------------------------------------------------------------------

/** What a map says at a point: off the map (`-1`), on it with no rock type (`0`: water, an unnamed unit), or a rock's code. */
export type RockAt = number;
export const OFF_MAP = -1;
export const NOT_MAPPED = 0;

/** A rock map: what it says at a point, and the words for its codes; `group` where the map gives a broader class of its own. */
export interface RockMap {
  at(lat: number, lon: number): RockAt;
  /** The rock type's name, as the map writes it. */
  name(code: number): string;
  /** The map's own broader class of a rock type (USGS's generalised class), or undefined where the map gives none. */
  group?(code: number): number | undefined;
  groupName?(group: number): string;
}

/** A page's places by what the map says under them. `by` holds [code, places], most first, then the lower code. */
export interface RockTally {
  /** Places read: cells holding at least one record whose coordinates were not rounded. */
  places: number;
  /** Cells whose records were all rounded or withheld: not read. */
  rounded: number;
  by: Array<[number, number]>;
  /** Places on the map's area with no rock type (water, unnamed units). */
  notMapped: number;
  /** Places off the map. */
  offMap: number;
}

/**
 * Each cell is one place, as in the climate and round 277's tally, so the counts sit beside the climate's. A cell reads
 * the map at its records' own points, not at its centre; where its records lie on different rock, the rock under most
 * of them (then the lower code) is the cell's. A cell whose points are all off the map, or on no rock type, is so.
 */
export function rockTally(input: GroundInput, map: Pick<RockMap, 'at'>): RockTally {
  const byCell = new Map<string, GroundPoint[]>();
  for (const p of input.points) (byCell.get(p.cell) ?? byCell.set(p.cell, []).get(p.cell)!).push(p);
  const n = new Map<number, number>();
  let places = 0, rounded = 0, notMapped = 0, offMap = 0;
  for (const id of input.cells) {
    const pts = (byCell.get(id) ?? []).filter((p) => !p.rounded);
    if (!pts.length) { rounded++; continue; }
    places++;
    const votes = new Map<number, number>();
    let unmapped = 0;
    for (const p of pts) {
      const r = map.at(p.lat, p.lon);
      if (r > 0) votes.set(r, (votes.get(r) ?? 0) + 1);
      else if (r === NOT_MAPPED) unmapped++;
    }
    if (votes.size) {
      const [code] = [...votes].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
      n.set(code, (n.get(code) ?? 0) + 1);
    } else if (unmapped) notMapped++;
    else offMap++;
  }
  return { places, rounded, by: [...n].sort((a, b) => b[1] - a[1] || a[0] - b[0]), notMapped, offMap };
}

const bytes = (s: string) => new TextEncoder().encode(s).length;
// Reply 29 (c): every letter of a class or type name lowered, not only the first ("unconsolidated and sedimentary,
// undifferentiated"). The two maps' 328 names were read by hand on 18 December for a proper name: none (charnockite,
// kimberlite, komatiite and norite are written lower case as rock names), so no name is kept from the lowering.
const lower = (s: string) => s.toLowerCase();
const lie = (n: number) => (n === 1 ? 'lies' : 'lie');
const over = (k: number, of: number) => k >= GROUND_FLOOR.places && k >= GROUND_FLOOR.share * of;

/**
 * The value of the mapped-rock line (reply 11, part 2; reply 29, a and b): "Of its 205 places inside the map’s cover:
 * shale under 52; dolostone under 38; limestone under 37. 23 other rock types under the rest." then, where they apply,
 * "4 lie on no mapped unit." (water, a gap inside the cover) and "9 more of its places lie outside the cover.", so a
 * reader can tell a place the map leaves out from a hole in it; then, round 343 (replies 52 and 53), "313 more of its
 * places were not read: their points are rounded or withheld." (or "1 more of its places was not read: its point is
 * rounded or withheld."). Semicolons between classes, as the USGS names carry
 * commas of their own. Where the map gives a broader class, the class is named with its leading rock types in brackets.
 * Null where fewer than three places lie on a mapped unit: no line, as round 277 draws none below three.
 */
export function rockWords(t: RockTally, map: Omit<RockMap, 'at'>, places = 'places', budget = GROUND_TEXT_BYTES): string | null {
  const on = t.by.reduce((a, [, k]) => a + k, 0);
  if (on < 3) return null;
  const inside = on + t.notMapped;
  // Round 343 (replies 52 and 53, the words matched to the cover's): the places whose every record is rounded or withheld, counted by rockTally and not read, said
  // last, so that the line's counts add up to the page's places.
  const unread = t.rounded === 1 ? ` 1 more of its ${places} was not read: its point is rounded or withheld.` : t.rounded > 1 ? ` ${t.rounded.toLocaleString('en-GB')} more of its ${places} were not read: their points are rounded or withheld.` : '';
  const tail = (t.notMapped ? ` ${t.notMapped.toLocaleString('en-GB')} ${lie(t.notMapped)} on no mapped unit.` : '') + (t.offMap ? ` ${t.offMap.toLocaleString('en-GB')} more of its ${places} ${lie(t.offMap)} outside the cover.` : '') + unread;
  const opening = `Of its ${count(inside, places)} inside the map’s cover:`;
  const grouped = !!(map.group && map.groupName);
  if (!grouped) {
    const named = t.by.filter(([, k]) => over(k, on)).slice(0, GROUND_NAMED);
    // Reply 32, part 2: said so that it cannot be read as its opposite.
    if (!named.length) return `${opening} ${t.by.length} rock types, no one of them under as many as a tenth of the places.${tail}`;
    const say = (upTo: number) => {
      const rest = t.by.length - upTo;
      const list = named.slice(0, upTo).map(([c, k]) => `${lower(map.name(c))} under ${k.toLocaleString('en-GB')}`).join('; ');
      return `${opening} ${list}.${rest ? ` ${rest} other rock type${rest === 1 ? '' : 's'} under the rest.` : ''}${tail}`;
    };
    let upTo = named.length;
    let line = say(upTo);
    while (upTo > 1 && bytes(line) > budget) line = say(--upTo);
    return line;
  }
  // The map's own classes, each with the rock types under it, most places first (then the lower class or code).
  const groups = new Map<number, { k: number; types: Array<[number, number]> }>();
  const loose: Array<[number, number]> = []; // a rock type the map gives no class: counted on its own
  for (const [c, k] of t.by) {
    const g = map.group!(c);
    if (g === undefined) { loose.push([c, k]); continue; }
    const e = groups.get(g) ?? groups.set(g, { k: 0, types: [] }).get(g)!;
    e.k += k;
    e.types.push([c, k]);
  }
  const order = [...[...groups].map(([g, e]) => ({ kind: 'group' as const, id: g, k: e.k, types: e.types })), ...loose.map(([c, k]) => ({ kind: 'type' as const, id: c, k, types: [] as Array<[number, number]> }))].sort((a, b) => b.k - a.k || (a.kind === b.kind ? a.id - b.id : a.kind === 'group' ? -1 : 1));
  const named = order.filter((e) => over(e.k, on)).slice(0, GROUND_NAMED);
  if (!named.length) return `${opening} ${order.length} classes of rock, no one of them under as many as a tenth of the places.${tail}`;
  const leads = named.map((e) => (e.kind === 'type' ? [] : e.types.filter(([, k]) => over(k, on)).slice(0, GROUND_IN_BRACKETS).filter(([c]) => lower(map.name(c)) !== lower(map.groupName!(e.id)))));
  const say = (upTo: number) => {
    const list = named.slice(0, upTo).map((e, i) => {
      const name = lower(e.kind === 'type' ? map.name(e.id) : map.groupName!(e.id));
      const lead = leads[i];
      return `${name} under ${e.k.toLocaleString('en-GB')}${lead.length ? ` (${lead.map(([c, k]) => `${lower(map.name(c))} ${k.toLocaleString('en-GB')}`).join(', ')})` : ''}`;
    }).join('; ');
    const rest = order.length - upTo;
    return `${opening} ${list}.${rest ? ` ${rest} other class${rest === 1 ? '' : 'es'} of rock under the rest.` : ''}${tail}`;
  };
  let upTo = named.length;
  let line = say(upTo);
  // Cut by the list (reply 32, part 1): a bracket's second rock, from the last class back; each class named keeps its
  // leading rock; then the last class, with its bracket.
  for (let i = upTo - 1; i >= 0 && bytes(line) > budget; i--) while (leads[i].length > 1 && bytes(line) > budget) { leads[i].pop(); line = say(upTo); }
  while (upTo > 1 && bytes(line) > budget) line = say(--upTo);
  return line;
}

/**
 * The index's fact for the rock line, plain text (the coordinator's interface of 17 December: "granodiorite under 26 of
 * 41 places"): the rock type, or the map's class, under most places, where it is over the floor. Null where none is.
 */
export function rockIndex(t: RockTally, map: Omit<RockMap, 'at'>, places = 'places'): string | null {
  const on = t.by.reduce((a, [, k]) => a + k, 0);
  if (on < 3) return null;
  const sums = new Map<string, { name: string; k: number; type: boolean; id: number }>();
  for (const [c, k] of t.by) {
    const g = map.group && map.groupName ? map.group(c) : undefined;
    const key = g === undefined ? `t${c}` : `g${g}`;
    const e = sums.get(key) ?? sums.set(key, { name: g === undefined ? map.name(c) : map.groupName!(g), k: 0, type: g === undefined, id: g ?? c }).get(key)!;
    e.k += k;
  }
  const top = [...sums.values()].sort((a, b) => b.k - a.k || (a.type === b.type ? a.id - b.id : a.type ? 1 : -1))[0];
  // Of the places inside the cover, as the line's opening says (reply 29, b); the floor stays of those on a mapped unit.
  return top && over(top.k, on) ? `${lower(top.name)} under ${top.k.toLocaleString('en-GB')} of ${count(on + t.notMapped, places)}` : null;
}

// ---- 19: ultramafic rock at the records' own points ----------------------------------------------------------------

/** Whether a point lies on a mapped polygon. */
export interface HitMap {
  hit(lat: number, lon: number): boolean;
  /** Whether the map covers the point at all: a record outside it is not tested (rule 2). Absent: it covers everywhere. */
  covers?(lat: number, lon: number): boolean;
}

/** The records with exact coordinates in the climate's cells, and those on a polygon. */
export interface HitTally {
  records: number;
  hits: number;
  rounded: number;
  /** Records with exact coordinates outside what the map covers: not tested. */
  outside?: number;
}

export function hitTally(input: GroundInput, map: HitMap): HitTally {
  const cells = new Set(input.cells);
  let records = 0, hits = 0, rounded = 0, outside = 0;
  for (const p of input.points) {
    if (!cells.has(p.cell)) continue;
    if (p.rounded) { rounded++; continue; }
    if (map.covers && !map.covers(p.lat, p.lon)) { outside++; continue; }
    records++;
    if (map.hit(p.lat, p.lon)) hits++;
  }
  return { records, hits, rounded, ...(outside ? { outside } : {}) };
}

/**
 * "Mapped ultramafic rock under 21 of its 141 records with exact coordinates." by round 277's floor (a tenth of the
 * records and at least two), null under it: a widespread plant with two records of four hundred on a polygon has no line.
 * The dataset's README does not use the word "serpentine", so the line does not (reply 11, part 2).
 */
export function hitWords(t: HitTally): string | null {
  if (!over(t.hits, t.records)) return null;
  // The reviewer's reply 16, part 2: the count is of the records inside the map's cover, and those outside it are said.
  const line = `Mapped ultramafic rock under ${t.hits.toLocaleString('en-GB')} of its ${t.records.toLocaleString('en-GB')} record${t.records === 1 ? '' : 's'} with exact coordinates inside the map’s cover.`;
  const n = t.outside ?? 0;
  return n ? `${line} ${n.toLocaleString('en-GB')} more of its records ${n === 1 ? 'lies' : 'lie'} outside the cover.` : line;
}

// ---- One page's tally, and its entries ------------------------------------------------------------------------------

/**
 * Round 301b (the reviewer's reply 16, part 3): a page the fill left, by its reason, each its own code in lists.ts, so
 * "Lists asked for this page" says which and list-build counts each apart. "Cells differ", "records differ" and
 * "typical cell differs" (none in round 283's corpus run) say the places could not be read again; no page is silent.
 * A page read whose every record at its places is rounded is not shown (38): the map was read for it.
 */
export const GROUND_NOT_ASKED = { notRead: NOT_ASKED.placesNotRead, rounded: NOT_SHOWN.roundedOnly } as const;
export const GROUND_WHY_CODE: Readonly<Record<GroundWhy, number>> = {
  'not derived': NOT_ASKED.notDerived,
  'no climate': NOT_ASKED.noClimate,
  coarse: NOT_ASKED.ofAreas,
  'cells differ': NOT_ASKED.placesNotRead,
  'records differ': NOT_ASKED.placesNotRead,
  'typical cell differs': NOT_ASKED.placesNotRead
};
/**
 * Round 301b: a taken entry's parts are its lines (round 297's entries: a row states the parts its card names), so the
 * card's row reads the line (0) and the index's few words (1). The soil's entry is one part, its temperatures written
 * by `listTemp`. `groundParts` splits one: the line and the few words ('' where there are none).
 */
export const GROUND_SEP = '\n';
export function groundParts(e: string): [string, string] {
  const i = e.indexOf(GROUND_SEP);
  return i < 0 ? [e, ''] : [e.slice(0, i), e.slice(i + 1)];
}

/** Why a page has no tally: written beside the entries in the tally file, never on a page. */
export type GroundWhy = 'no climate' | 'coarse' | 'not derived' | 'cells differ' | 'records differ' | 'typical cell differs';

/** One line of the tally file: a page's figures for each source read, or why it has none. */
export interface GroundLine {
  key: string;
  why?: GroundWhy;
  soil?: SoilTally | null;
  rock?: Record<string, RockTally>;
  hit?: Record<string, HitTally>;
  /**
   * Where the page's records came from and how a rounded one was known (the coordinator, 17 December: the record says it
   * for the dry run's pages): by GBIF's search or from the download; rounded by the record's own field or by round 300's file.
   */
  via?: { search: number; download: number; ownField: number; fromFile: number; left?: WithheldCounts; classes?: { rounded: number; notPlace: number; neither: number } };
  /**
   * Step 2 (the reviewer's reply 13, the coordinator, 17 December): the rock maps' tallies by the table of withheld
   * wordings (scripts/ground/withheld-table.tsv), with the records all of whose wordings are "not the place" let in (`in`
   * of them). Written only where the fill was given the table and it let a record in; absent, the tallies by the table are
   * the ones above, by presence. The data is drawn by the table (`drawnLine`); the tallies by presence are kept beside it.
   */
  byTable?: { in: number; rock?: Record<string, RockTally>; hit?: Record<string, HitTally> };
}

/** The line as it is drawn: its tallies by the table of withheld wordings where the fill made them, else by presence. */
export function drawnLine(line: GroundLine): GroundLine {
  if (!line.byTable) return line;
  return { ...line, rock: { ...line.rock, ...line.byTable.rock }, hit: { ...line.hit, ...line.byTable.hit } };
}

/**
 * The fields that leave a record out, as bits: a record can carry both. `unnamed` is a line of a file that names no field.
 * Kept apart in the tally (the coordinator, 17 December) because a large share of `informationWithheld`'s wordings are not
 * about the location ("Libre acceso", a collector's name) and of `dataGeneralizations`' (TAXREF's taxon note): a narrower
 * rule later, by the fields' own words, is a recount from round 300's file, not a guess.
 */
export const WITHHELD = { dataGeneralizations: 1, informationWithheld: 2, unnamed: 4 } as const;
/** Records a page left out, by the field that left them out: `both` holds a record with the two, counted in neither other. */
export interface WithheldCounts { dataGeneralizations: number; informationWithheld: number; both: number; unnamed: number }
export function withheldCount(c: WithheldCounts, bits: number): void {
  if ((bits & 3) === 3) c.both++;
  else if (bits & 1) c.dataGeneralizations++;
  else if (bits & 2) c.informationWithheld++;
  else c.unnamed++;
}

/**
 * A page's list entries (round 291's states) from its tally line: the words where a source gives a line; nothing (none:
 * read, nothing to draw) where it gives none; 1 (not asked) where the page has no tally. Reply 11, part 5: none and not
 * asked draw nothing where the row would be.
 */
export function groundEntries(line: GroundLine, maps: Record<string, Omit<RockMap, 'at'>>): Record<string, ListEntry> {
  const out: Record<string, ListEntry> = {};
  // Round 297's row draws "{label} {words} · {credit}": an entry ends without a full stop.
  const stop = (w: string) => w.replace(/\.$/, '');
  const ids = ['soil-temperature', ...Object.keys(maps), 'rock-ultramafic'];
  if (line.why) { for (const id of ids) out[id] = GROUND_WHY_CODE[line.why] ?? GROUND_NOT_ASKED.notRead; return out; }
  if (line.soil) out['soil-temperature'] = soilLine(line.soil);
  else if (line.soil === undefined) out['soil-temperature'] = 1; // the soil was not read in this pass
  for (const [id, map] of Object.entries(maps)) {
    const t = line.rock?.[id];
    if (!t) { out[id] = 1; continue; } // this map was not read in this pass
    if (!t.places) { out[id] = t.rounded ? GROUND_NOT_ASKED.rounded : GROUND_NOT_ASKED.notRead; continue; }
    // The reviewer's reply 26: no place inside the map's cover is not asked; places inside it, none on a mapped unit (a
    // gap, water, a unit with no rock type), is no entry, and says so.
    if (!t.by.length && !t.notMapped) { out[id] = NOT_ASKED.outside; continue; } // every place off the map
    if (!t.by.length) { out[id] = NO_ENTRY.noUnit; continue; }
    const w = rockWords(t, map);
    if (w) out[id] = `${stop(w)}${GROUND_SEP}${rockIndex(t, map) ?? ''}`;
  }
  const h = line.hit?.['rock-ultramafic'];
  if (!h) out['rock-ultramafic'] = 1;
  else if (!h.records) out['rock-ultramafic'] = h.outside ? NOT_ASKED.outside : h.rounded ? GROUND_NOT_ASKED.rounded : GROUND_NOT_ASKED.notRead;
  else {
    const w = hitWords(h);
    if (w) out['rock-ultramafic'] = `${stop(w)}${GROUND_SEP}ultramafic rock under ${h.hits.toLocaleString('en-GB')} of ${h.records.toLocaleString('en-GB')} records`;
    // Round 323 (reply 38, part 4, wording A): a no entry says which of three. No record on the map: 51. One record, a
    // tenth or more of them, under the floor's two: 52. Hits under a tenth: no code, the card's "fewer than a tenth".
    else if (!h.hits) out['rock-ultramafic'] = NO_ENTRY.noHit;
    else if (h.hits === 1 && h.hits >= GROUND_FLOOR.share * h.records) out['rock-ultramafic'] = NO_ENTRY.oneHit;
  }
  return out;
}
