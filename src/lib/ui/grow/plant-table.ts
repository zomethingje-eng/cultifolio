/**
 * Round 209 (the review hand-off's 85.1): My plants' table for a collection of hundreds. Columns the grower chooses from
 * the plants sheet's fields, each sortable, and filters by genus, family, source, provenance, year acquired and a field
 * number. Every value is the grower's own record, but for the family, which is the reference entry's for the species the
 * plant is filed under (the same entry the plant links to), and is said as not known where there is none.
 */
import { genusOf } from '$core/names';
import { PROV_LABEL, type Accession, type Provenance } from '$lib/db/types';
import { ownValue, type OwnField, type OwnKey } from '$core/own-fields';

export const COL_IDS = ['family', 'genus', 'fieldNumber', 'provenance', 'source', 'acquired', 'price', 'repotted', 'flowered', 'photos'] as const;
export type ColId = (typeof COL_IDS)[number];
export type AnyCol = ColId | OwnKey;

/** What a column reads beyond the plant's own record. */
export interface TableCtx {
  family: (a: Accession) => string | null;
  last: (id: string, t: 'repot' | 'flower') => string | null;
  photos: (id: string) => number;
}

export const COL_LABEL: Record<ColId, string> = {
  family: 'Family',
  genus: 'Genus',
  fieldNumber: 'Field number',
  provenance: 'Provenance',
  source: 'Source',
  acquired: 'Acquired',
  price: 'Price',
  repotted: 'Last repotted',
  flowered: 'Last flowered',
  photos: 'Photographs'
};

/** A column's value for a plant: text, a count, or null where the record states none. */
export function colValue(id: AnyCol, a: Accession, ctx: TableCtx): string | number | null {
  switch (id) {
    case 'family': return ctx.family(a);
    case 'genus': return genusOf(a.taxonName) || null;
    case 'fieldNumber': return a.fieldNumber?.trim() || null;
    case 'provenance': return a.provenance && a.provenance !== 'unknown' ? PROV_LABEL[a.provenance as Provenance] ?? a.provenance : null;
    case 'source': return a.sourceFrom?.trim() || null;
    case 'acquired': return a.acquired || null;
    case 'price': return a.price?.trim() || null;
    case 'repotted': return ctx.last(a.id, 'repot');
    case 'flowered': return ctx.last(a.id, 'flower');
    case 'photos': return ctx.photos(a.id);
    default: return ownValue(a as unknown as Record<string, unknown>, id);
  }
}

/** A sort on a column: values in order (text with its numbers read as numbers; counts most first), a plant with none stated last. */
export function colSorter(id: AnyCol, ctx: TableCtx, tie: (a: Accession, b: Accession) => number) {
  return (a: Accession, b: Accession) => {
    const va = colValue(id, a, ctx), vb = colValue(id, b, ctx);
    const na = va == null || va === '', nb = vb == null || vb === '';
    if (na || nb) return (na ? 1 : 0) - (nb ? 1 : 0) || tie(a, b);
    const c = typeof va === 'number' && typeof vb === 'number' ? vb - va : String(va).localeCompare(String(vb), undefined, { numeric: true, sensitivity: 'base' });
    return c || tie(a, b);
  };
}

export const isCol = (s: string, own: OwnField[]): s is AnyCol => (COL_IDS as readonly string[]).includes(s) || own.some((o) => o.key === s);

/** The filters, each in the address: genus, family, source, provenance, the year acquired, and "has a field number". */
export type Filters = { genus: string; family: string; source: string; prov: string; year: string; fn: boolean };
export const NO_FILTERS: Filters = { genus: '', family: '', source: '', prov: '', year: '', fn: false };
export const FILTER_KEYS = ['genus', 'family', 'source', 'prov', 'year'] as const;
export const anyFilter = (f: Filters) => FILTER_KEYS.some((k) => !!f[k]) || f.fn;

const yearOfAcq = (a: Accession) => (a.acquired && /^\d{4}/.test(a.acquired) ? a.acquired.slice(0, 4) : null);
/** The value a filter reads of a plant. */
export function filterValue(k: (typeof FILTER_KEYS)[number], a: Accession, ctx: TableCtx): string | null {
  return k === 'genus' ? genusOf(a.taxonName) || null : k === 'family' ? ctx.family(a) : k === 'source' ? a.sourceFrom?.trim() || null : k === 'prov' ? a.provenance ?? 'unknown' : yearOfAcq(a);
}
export function filterOk(a: Accession, f: Filters, ctx: TableCtx): boolean {
  for (const k of FILTER_KEYS) if (f[k] && filterValue(k, a, ctx) !== f[k]) return false;
  return !f.fn || !!a.fieldNumber?.trim();
}
/** Each filter's choices with their counts among the plants given, most first then by name; a value none state is not offered. */
export function filterChoices(list: Accession[], ctx: TableCtx): Record<(typeof FILTER_KEYS)[number], Array<[string, number]>> {
  const out = {} as Record<(typeof FILTER_KEYS)[number], Array<[string, number]>>;
  for (const k of FILTER_KEYS) {
    const m = new Map<string, number>();
    for (const a of list) { const v = filterValue(k, a, ctx); if (v) m.set(v, (m.get(v) ?? 0) + 1); }
    out[k] = [...m].sort((x, y) => (k === 'year' ? y[0].localeCompare(x[0]) : y[1] - x[1] || x[0].localeCompare(y[0])));
  }
  return out;
}
