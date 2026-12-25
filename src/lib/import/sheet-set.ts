/**
 * Whether a plant's field was changed here since its import (round 403; the second outside reviews of 25 December 2026):
 * a corrected sheet put its old value back over what the grower had changed on the site. A field's own stamp says when it
 * was last written; the import key's says when the plant was imported. What a later sheet wrote (a fill, a mother linked,
 * an update) is the sheet's and not the grower's: `sheetSet` on the plant holds a hash of each such value, so a value that
 * still is what the sheet wrote is told from one typed since.
 */
import { collection } from '$lib/db/open';
import { hlcWall } from '$core/log';
import { lineHash } from './plan';
import type { Accession } from '$lib/db/types';

const mark = (v: unknown): string => lineHash([JSON.stringify(v ?? null)], 's');
/** The fields of one plant's import are stamped one after another in one commit, within a few milliseconds; no hand is that quick. */
const ONE_COMMIT_MS = 100;

/** `fields` with the note that a sheet wrote them, for a plant an import made; as they are for any other. */
export function fromSheet(a: Pick<Accession, 'importKey' | 'sheetSet'>, fields: Record<string, unknown>): Record<string, unknown> {
  if (!a.importKey) return fields;
  return { ...fields, sheetSet: { ...(a.sheetSet ?? {}), ...Object.fromEntries(Object.entries(fields).map(([f, v]) => [f, mark(v)])) } };
}

/** The grower changed this field, or cleared it, since the import made the plant. False for a plant no import made: nothing says which is newer. */
export function changedHere(a: Accession, field: string): boolean {
  if (!a.importKey) return false;
  const t = collection.stampOf('accession', a.id, field), k = collection.stampOf('accession', a.id, 'importKey');
  if (!t || !k || !(hlcWall(t) > hlcWall(k) + ONE_COMMIT_MS)) return false;
  return a.sheetSet?.[field] !== mark((a as unknown as Record<string, unknown>)[field]);
}
