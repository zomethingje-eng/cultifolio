import { withRoundedPoints } from '$core/cites-points';
import { isPartSea } from '$core/extremes';
import type { Dossier } from '$dossier/schema';
import { habitatLatOf } from '../core/hemisphere';
import type { PageId } from '$core/page-id';
import { rangeNote } from './range-words';

/**
 * A sheet: what a plant's page, a label and a batch need of its species, and nothing a species page shows beyond that:
 * the name, the family, a thumbnail, the marker's latitude and the climate the care rules read (the median year to a
 * tenth, the 10th and 90th percentile night and light, the extremes, the counts). About 2 KB a species raw, 80 bytes
 * gzipped, against a 50 KB dossier, served by hash bucket so a device never names or keys the species it grows.
 */
type Ok = Extract<Dossier['climate'], { status: 'ok' }>;
export type SheetMonth = { tmax: number; tmin: number; tmean: number; precipMm: number; dli?: number; rh?: number };
/**
 * The three figures of a set-aside extremes series that say why it was set aside (round eighty-four; D1): a plant's page
 * names the cause as the species page does (`$core/lapse`'s `lapseCause`). A sheet built before has none, and says only
 * that the series was set aside.
 */
export type SetAside = { minAbs: number; minP01?: number; lapseAppliedM?: number };
export type SheetClimate =
  | { status: 'ok'; cells: number; records: number; /** Round 376: where the weather cell is part sea (`isPartSea`). */ landFraction?: number; /** Round 414: `high` where rain gauges show the rain too high. */ gauges?: 'high'; /** Round 442: the page's range note: its spots may be of planted ones, and `outside` where the spot its cold is read at is one of them. */ planted?: true; outside?: true; at: { lat: number }; months: SheetMonth[]; p10: Pick<SheetMonth, 'tmin' | 'dli'>[]; p90: Pick<SheetMonth, 'tmin' | 'dli'>[]; extremes?: Ok['extremes']; /** Round 374: what the other typical places read, for the comparison on a plant's own page. */ alike?: Ok['alike']; extremesStatus?: Ok['extremesStatus']; extremesLapse?: SetAside }
  | { status: 'pending' | 'none' | 'refused'; detail?: string };
export type Sheet = {
  /** The page's id (round seventy-eight). */
  key: PageId;
  /**
   * The page's GBIF key (`ids.gbif`), which a plant's `taxonKey` is compared with: a homonym's sheet is under `<slug>-<gbif>`.
   * Absent for a page without one (round seventy-nine; `$core/no-gbif`): its climate is then not checked, for that reason.
   */
  gbif?: number;
  /**
   * A page without a GBIF key that reads GBIF's records under the keys Kew's synonymy gives it: those keys (round eighty,
   * A), so a plant recording one of them is told its records are on this page. Absent on any other page.
   */
  keys?: number[];
  slug: string;
  /**
   * On a copy of a page's sheet filed under another name's address (round seventy-three's merged pages; round eighty-five,
   * review-c C4: GBIF's name for the page's key, where Kew's name heads the page): how (`via`), and the page's own address
   * (`page`). A copy `via: 'gbif'` answers only a plant of the page's own GBIF key. Absent on a page's own sheet.
   */
  via?: 'gbif' | 'merged';
  page?: string;
  name: { scientific: string; family?: string };
  thumb?: string;
  /** The thumbnail's credit as a tile gives it (licence, then author), so a plant's page credits the species photograph it shows (round sixty-three). */
  credit?: string;
  centroid: { lat: number } | null;
  /** The habitat's latitude for the season rules: the marker's, else the typical cell's; null only without a climate. A label printed from a sheet without a marker was six months off before this existed (round twelve, 1). */
  habitatLat: number | null;
  climate: SheetClimate;
  /**
   * Round 309 (the reviewer's reply 15; rule 1): the habitat figures' sources by name and the days they were read, as the
   * species page's six read them (`sixPropsOf(d).src`, each name to its first comma), so a plant's page that quotes the
   * habitat says from where and of what day (`sourceLineOf`). Only with an ok climate. Absent from a sheet built before:
   * the page then sends the reader to the species page for the day.
   */
  src?: { normals: string; extremes?: string; elevation?: string; climateDay?: string; extremesDay?: string };
};

/** A source's name to its first comma: "CHELSA V2.1 1981–2010 climatology" (the cell's size is the species page's to say). */
const shortName = (x: string) => x.split(',')[0].trim();
function srcOf(d: Dossier): Sheet['src'] {
  const c = d.climate;
  if (c.status !== 'ok') return undefined;
  const cd = d.upstream['climate']?.at, xd = d.upstream['climate.extremes']?.at;
  return {
    normals: shortName(c.src.normals),
    ...(c.extremes && c.src.extremes ? { extremes: shortName(c.src.extremes) } : {}),
    ...(c.src.elevation ? { elevation: shortName(c.src.elevation) } : {}),
    ...(cd ? { climateDay: cd.slice(0, 10) } : {}),
    ...(xd ? { extremesDay: xd.slice(0, 10) } : {})
  };
}

const r1 = (x: number) => Math.round(x * 10) / 10;
const slimYear = (y: Ok['months']): SheetMonth[] => y.map((m) => ({ tmax: r1(m.tmax), tmin: r1(m.tmin), tmean: r1(m.tmean), precipMm: r1(m.precipMm), ...(m.dli != null ? { dli: r1(m.dli) } : {}), ...(m.rh != null ? { rh: r1(m.rh) } : {}) }));
const slimSpan = (y: Ok['months']) => y.map((m) => ({ tmin: r1(m.tmin), ...(m.dli != null ? { dli: r1(m.dli) } : {}) }));

export function sheetOf(stored: Dossier, thumb?: string, credit?: string): Sheet {
  const d = withRoundedPoints(stored); // round 375: the build writes the sheets from the stored dossiers
  const c = d.climate, note = d.distribution ? rangeNote(d) : null;
  return {
    key: d.key,
    ...(d.ids.gbif != null ? { gbif: d.ids.gbif } : {}),
    ...(d.ids.gbif == null && d.occurrences?.keys?.length ? { keys: d.occurrences.keys.map((k) => k.key) } : {}),
    slug: d.slug,
    name: { scientific: d.name.scientific, family: d.name.family },
    thumb,
    ...(credit ? { credit } : {}),
    centroid: d.centroid ? { lat: d.centroid.lat } : null,
    habitatLat: habitatLatOf(d), // round 180 (68): the climate's typical cell first, the map's marker only without a climate
    climate: c.status === 'ok'
      ? { status: 'ok', cells: c.cells, records: c.records, ...(isPartSea(c.landFraction) ? { landFraction: c.landFraction } : {}), ...(c.gauges === 'high' ? { gauges: 'high' as const } : {}), ...(note ? { planted: true as const } : {}), ...(note?.place ? { outside: true as const } : {}), at: { lat: c.at.lat }, months: slimYear(c.months), p10: slimSpan(c.p10), p90: slimSpan(c.p90), ...(c.extremes ? { extremes: c.extremes } : {}), ...(c.extremes?.lows && c.alike ? { alike: c.alike } : {}), ...(c.extremesStatus && c.extremesStatus !== 'ok' ? { extremesStatus: c.extremesStatus } : {}), ...(c.extremesStatus === 'lapse' && c.extremesLapse ? { extremesLapse: { minAbs: c.extremesLapse.minAbs, minP01: c.extremesLapse.minP01, ...(c.extremesLapse.lapseAppliedM != null ? { lapseAppliedM: c.extremesLapse.lapseAppliedM } : {}) } } : {}) }
      : { status: c.status, ...(c.detail ? { detail: c.detail } : {}) },
    ...(srcOf(d) ? { src: srcOf(d) } : {})
  };
}
