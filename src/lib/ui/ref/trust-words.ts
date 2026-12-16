/**
 * Round 269 (UX-5 4.1, point 4; amendments 5 and 6): the trust line under the six tiles, drawn from the page's own record.
 *
 * Worded to what is true of each tile (amendment 6). Only the cold tile's figure is NASA POWER's, at one typical spot over
 * its years; the heat, rain, light and air tiles are CHELSA's, taken across the grid cells the wild records fall in; the
 * ground tile is the median elevation across those cells, or, where the record has no range, the typical cell's own.
 * Where the page has no cold floor (no POWER figures), the cold tile is CHELSA's coolest month too, and every figure is
 * taken across the cells. "Wild records" is the site's one name (amendment 5), said where the records were tested against
 * a native range; otherwise "records". The third sentence is fixed.
 *
 *   From 521 wild records in 202 grid cells. The cold figure is at one typical spot, over 44 years. The others are taken
 *   across the cells. Fog, dew and shade are not measured.
 *
 * Each sentence appears only when its figures exist. A page with few records links its count to the note that says so
 * (`#few-records`, round eighty-five); one placed only to within 30 km links that phrase to its note (round 108).
 */
import { esc } from './server-markup';

export type TrustInput = {
  records: number | null | undefined;
  cells: number | null | undefined;
  /** The records were tested against a native range (not a cultigen, a range Kew gives, `rangeTested` not false). */
  wild: boolean;
  /** Few records or few cells (`fewRecords`): the count links the note. */
  few: boolean;
  /** Placed only to within `km` (round 108): the cells are areas. */
  coarse: { km: number } | null | undefined;
  /** The cold tile is NASA POWER's at a typical spot (the page has a cold floor), and over how many years. */
  spot: { years: number | null } | null;
  /** The ground tile: across the cells, at the typical cell, or not in the record. */
  ground: 'range' | 'cell' | 'none';
};

const n = (x: number) => x.toLocaleString('en-GB');
const plural = (x: number, one: string, many: string) => `${n(x)} ${x === 1 ? one : many}`;

export type Run = { t: string; href?: string; id?: string };

/** The line as runs of words, each a link where it has one. Empty: no line. */
export function trustRuns(i: TrustInput): Run[] {
  const out: Run[] = [];
  const kind = i.wild ? 'wild record' : 'record';
  if (i.records && i.cells) {
    const recs = plural(i.records, kind, `${kind}s`);
    if (i.coarse) out.push({ t: `From ${recs} ` }, { t: `placed only to within ${i.coarse.km} km`, href: '#coarse-records', id: 'coarse-line' }, { t: `, in ${plural(i.cells, 'area', 'areas')}.` });
    else if (i.few) out.push({ t: 'From ' }, { t: recs, href: '#few-records', id: 'few-records-line' }, { t: ` in ${plural(i.cells, 'grid cell', 'grid cells')}.` });
    else out.push({ t: `From ${recs} in ${plural(i.cells, 'grid cell', 'grid cells')}.` });
    const where = i.coarse ? 'areas' : 'cells';
    const ground = i.ground === 'cell' ? `, the ground at the typical cell` : '';
    if (i.spot) out.push({ t: ` The cold figure is at one typical spot${i.spot.years ? `, over ${i.spot.years} years` : ''}. The others are taken across the ${where}${ground}.` });
    else out.push({ t: ` Each figure is taken across the ${where}${ground}.` });
  }
  out.push({ t: `${out.length ? ' ' : ''}Fog, dew and shade are not measured.` });
  return out;
}

/** The line as plain text. */
export const trustText = (i: TrustInput): string => trustRuns(i).map((r) => r.t).join('');

/** The line as markup, every word escaped. */
export const trustHtml = (i: TrustInput): string =>
  trustRuns(i).map((r) => (r.href ? `<a class="few" href="${esc(r.href)}"${r.id ? ` id="${esc(r.id)}"` : ''}>${esc(r.t)}</a>` : esc(r.t))).join('');
