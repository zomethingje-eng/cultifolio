/**
 * A second run of a sheet fills what the first left empty (round 181; the review hand-off's 75.1). A line whose every
 * plant is here by its import key is not added again; where the sheet gives a field those plants hold empty (a space the
 * first run did not make, a cultivar, a source), the field is filled. Nothing a plant holds is overwritten: the grower may
 * have changed it since, and the record is theirs.
 */
import type { Accession } from '$lib/db/types';
import type { ImportRow } from './plan';

/** The fields a later run may fill: those a plant may hold empty and a sheet gives. Never its name, its number or its status. */
export const FILL_FIELDS = ['locationId', 'cultivar', 'fieldNumber', 'acquired', 'sourceFrom', 'sourceRef', 'sourceForm', 'price', 'notes', 'parentage', 'provenance', 'medPot'] as const;
export type FillField = (typeof FILL_FIELDS)[number];
/** Each field as the page names it. */
export const FILL_WORDS: Record<FillField, string> = { locationId: 'space', cultivar: 'cultivar', fieldNumber: 'field number', acquired: 'date acquired', sourceFrom: 'source', sourceRef: 'lot', sourceForm: 'form', price: 'price', notes: 'notes', parentage: 'parentage', provenance: 'provenance', medPot: 'pot' };

const empty = (v: unknown) => v == null || (typeof v === 'string' && !v.trim());

/**
 * What the sheet's record gives that the plant holds empty. `first` is the line's first plant: a line of several plants
 * bought at one price keeps the price on its first only, as the first run did. Provenance "unknown" is empty. A field the
 * grower emptied since the import (`cleared`) stays empty (round 403).
 */
export function fillsOf(plant: Accession, rec: Partial<Record<FillField, unknown>>, first: boolean, cleared: (field: FillField) => boolean = () => false): Partial<Record<FillField, unknown>> {
  const out: Partial<Record<FillField, unknown>> = {};
  const have = plant as unknown as Record<string, unknown>;
  for (const f of FILL_FIELDS) {
    const give = rec[f];
    if (empty(give) || (f === 'price' && !first) || cleared(f)) continue;
    if (f === 'provenance') { if (give !== 'unknown' && (have.provenance ?? 'unknown') === 'unknown') out.provenance = give; continue; }
    if (empty(have[f])) out[f] = give;
  }
  return out;
}

/** The live plants a line imported before made, in its order: by its own import keys, then the keys it was found by, then the record its id column names. */
export function plantsOfDone(r: ImportRow, byKey: (k: string) => Accession | undefined, byId: (id: string) => Accession | undefined): Accession[] {
  const out: Accession[] = [];
  const seen = new Set<string>();
  const add = (a: Accession | undefined) => { if (a && !a.deacc && !seen.has(a.id) && byId(a.id)) { seen.add(a.id); out.push(a); } };
  for (const k of r.importKeys ?? []) add(byKey(k));
  for (const k of r.matchedKeys ?? []) add(byKey(k));
  if (r.recordId) add(byId(r.recordId));
  return out;
}

/** "space, notes": what one plant would be given. */
export const fieldWords = (f: Partial<Record<FillField, unknown>>): string => FILL_FIELDS.filter((k) => k in f).map((k) => FILL_WORDS[k]).join(', ');

/** "the space on 6 plants and the cultivar on 2": what a run fills, field by field. */
export function fillWords(fills: Array<Partial<Record<FillField, unknown>>>): string {
  const n = new Map<FillField, number>();
  for (const f of fills) for (const k of Object.keys(f) as FillField[]) n.set(k, (n.get(k) ?? 0) + 1);
  const parts = FILL_FIELDS.filter((k) => n.has(k)).map((k) => `the ${FILL_WORDS[k]} on ${n.get(k) === 1 ? '1 plant' : `${n.get(k)} plants`}`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : (parts[0] ?? '');
}

/**
 * The tick over the fills, as what it does and to which plants (round 436): "Fill the empty fields of 2026-0001 and
 * 2026-0002 from this sheet: the pot on 2 plants". It said "Fill what 1 plant you have lacks and this sheet gives".
 */
export function fillSays(nos: string[], fills: Array<Partial<Record<FillField, unknown>>>): string {
  const list = nos.length > 5 ? `${nos.length} plants you have (${nos.slice(0, 3).join(', ')} and ${nos.length - 3} more)` : nos.length > 1 ? `${nos.slice(0, -1).join(', ')} and ${nos.at(-1)}` : (nos[0] ?? '');
  return `Fill the empty fields of ${list} from this sheet: ${fillWords(fills)}`;
}
