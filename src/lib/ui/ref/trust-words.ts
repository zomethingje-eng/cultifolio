/**
 * The line under the six figures (round 269, UX-5 4.1). From round 358 "How we know" over the figures says the records and
 * the years, and the sheet under each figure its own steps (`sourcing.ts`), so the line keeps two things: what no figure
 * measures, and, where the page has a note on its records, the way to it: few records (`#few-records`, round
 * eighty-five) or records placed only to within 30 km (`#coarse-records`, round 108). Rounds 269 to 357 said here at how
 * many places each figure was taken. "Wild spots" is the site's one name for the count (rounds 428 and 429), said where the records were
 * tested against a native range; otherwise "spots".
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
};

const n = (x: number) => x.toLocaleString('en-GB');
const plural = (x: number, one: string, many: string) => `${n(x)} ${x === 1 ? one : many}`;

export type Run = { t: string; href?: string; id?: string };

/** The line as runs of words, each a link where it has one. Empty: no line. */
export function trustRuns(i: TrustInput): Run[] {
  const out: Run[] = [];
  const kind = i.wild ? 'wild spot' : 'spot';
  if (i.records && i.cells) {
    const recs = plural(i.records, kind, `${kind}s`);
    // Round 358: "How we know" over the figures says the records and the years, and each figure's sheet its places; here only
    // the way to the page's own note, where the records are few or placed roughly.
    if (i.coarse) out.push({ t: `${recs[0].toUpperCase()}${recs.slice(1)} ` }, { t: `placed only to within ${i.coarse.km}\u00a0km`, href: '#coarse-records', id: 'coarse-line' }, { t: `, in ${plural(i.cells, 'area', 'areas')}.` });
    else if (i.few) out.push({ t: 'From ' }, { t: recs, href: '#few-records', id: 'few-records-line' }, { t: ` in ${plural(i.cells, 'grid cell', 'grid cells')}.` });
  }
  out.push({ t: `${out.length ? ' ' : ''}Fog, dew and shade are not measured. The rain is the habitat's, not a measure for a pot.` });
  return out;
}

/** The line as plain text. */
export const trustText = (i: TrustInput): string => trustRuns(i).map((r) => r.t).join('');

/** The line as markup, every word escaped. */
export const trustHtml = (i: TrustInput): string =>
  trustRuns(i).map((r) => (r.href ? `<a class="few" href="${esc(r.href)}"${r.id ? ` id="${esc(r.id)}"` : ''}>${esc(r.t)}</a>` : esc(r.t))).join('');
