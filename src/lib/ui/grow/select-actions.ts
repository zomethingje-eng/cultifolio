/**
 * Select mode's Archive and its Undo as functions of the store, so the component and its test call the same code: the
 * test re-typed the component's steps, and with the Undo made a no-op every unit test still passed (round sixty-two; the
 * harness review, 6, the outside review's A25).
 */
import type { Kind } from '$core/log';
import type { OwnKey } from '$core/own-fields';
import type { PlantEvent } from '$lib/db/types';

/** What these functions ask of the collection: its records, their lines, and its one-commit write. */
export interface ArchiveStore {
  accession(id: string): { status: string } | null | undefined;
  events(acc: string): ReadonlyArray<{ id: string; t: string; note?: string | null }>;
  putWith(kind: Kind, id: string, fields: Record<string, unknown>, events?: Array<Omit<PlantEvent, 'id'>>, also?: Array<{ kind: Kind; id: string; fields: Record<string, unknown> }>): Promise<void>;
}
/** A plant archived, with the "Archived" line the archive wrote on it. */
export type Archived = { acc: string; line: string | null };

/**
 * Archive the growing plants given, the status and its line on each, in one commit: all are archived or none is. Returns
 * each plant with the line this commit wrote on it, found as the one that was not there before, so the Undo takes away
 * exactly those.
 */
export async function archivePlants(store: ArchiveStore, ids: string[], d: string): Promise<Archived[]> {
  if (!ids.length) return [];
  const before = new Set(ids.flatMap((id) => store.events(id).map((e) => e.id)));
  const [first, ...rest] = ids;
  await store.putWith('accession', first, { status: 'archived' }, ids.map((acc) => ({ acc, d, t: 'note' as const, note: 'Archived' })), rest.map((id) => ({ kind: 'accession' as const, id, fields: { status: 'archived' } })));
  return ids.map((acc) => ({ acc, line: store.events(acc).find((e) => !before.has(e.id) && e.t === 'note' && e.note === 'Archived')?.id ?? null }));
}

/**
 * Archive's Undo, one commit (round sixty-two; decision 1, the outside review's A25, the harness review, 6): the plants
 * still archived go back to growing, and only their own "Archived" lines go with them. A plant marked otherwise since
 * keeps its status and its line, and a line another device wrote is never touched, since only the ids this archive wrote
 * are named. Two commits left a plant growing with its "Archived" line when the second failed, and a sync landing between
 * them had its own lines on those plants removed. A failure throws, for the caller to say; nothing is half done.
 */
export async function undoArchive(store: ArchiveStore, done: Archived[]): Promise<{ back: number; lines: number }> {
  const back = done.filter((x) => store.accession(x.acc)?.status === 'archived');
  if (!back.length) return { back: 0, lines: 0 };
  const lines = back.map((x) => x.line).filter((l): l is string => !!l && store.events(back.find((b) => b.line === l)!.acc).some((e) => e.id === l));
  const [first, ...rest] = back;
  // A line goes as an entry of `also` with `_deleted`, in the same commit as the statuses (collection.putWith writes it as removeEvents does).
  await store.putWith('accession', first.acc, { status: 'growing' }, [], [
    ...rest.map((x) => ({ kind: 'accession' as const, id: x.acc, fields: { status: 'growing' } })),
    ...lines.map((id) => ({ kind: 'event' as const, id, fields: { _deleted: true } }))
  ]);
  return { back: back.length, lines: lines.length };
}

/**
 * Round 209 (the review hand-off's 85.1): a line recorded on every ticked plant, one commit, and its Undo removing exactly
 * the lines it wrote. The kinds a grower records in bulk: fed, treated, repotted, a note.
 */
export const BULK_KINDS = ['feed', 'treat', 'repot', 'note'] as const;
export type BulkKind = (typeof BULK_KINDS)[number];
export interface RecordStore {
  addEventsIds(list: Array<Omit<PlantEvent, 'id'>>): Promise<string[]>;
  removeEvents(ids: string[]): Promise<void>;
}
export async function recordOnPlants(store: RecordStore, ids: string[], line: { t: BulkKind; d: string; note?: string | null; used?: string | null }): Promise<string[]> {
  if (!ids.length) return [];
  const note = line.note?.trim() ? line.note.trim().slice(0, 2000) : null, used = line.used?.trim() ? line.used.trim().slice(0, 200) : null;
  return store.addEventsIds(ids.map((acc) => ({ acc, d: line.d, t: line.t, ...(note ? { note } : {}), ...(used && line.t === 'treat' ? { used } : {}) }) as Omit<PlantEvent, 'id'>));
}

/**
 * A field set on every ticked plant, one commit (round 209): the source, the provenance or one of the grower's own fields
 * (round 394). Returns each plant's value before, for the Undo, which puts back only the plants whose value is still the
 * one this set wrote.
 */
export const BULK_FIELDS = ['sourceFrom', 'provenance'] as const;
export type BulkField = (typeof BULK_FIELDS)[number] | OwnKey;
/** What a cleared field holds: no provenance is "unknown", as Add writes it; any other is empty. */
export const clearedOf = (field: BulkField): string | null => (field === 'provenance' ? 'unknown' : null);
/** The ticked plants that hold something in the field, the ones a clear would empty (round 394). */
export const holding = (store: Pick<SetStore, 'accession'>, ids: string[], field: BulkField): string[] => ids.filter((id) => { const v = store.accession(id)?.[field]; return v != null && v !== '' && v !== clearedOf(field); });
export interface SetStore {
  accession(id: string): Record<string, unknown> | null | undefined;
  putWith(kind: Kind, id: string, fields: Record<string, unknown>, events?: Array<Omit<PlantEvent, 'id'>>, also?: Array<{ kind: Kind; id: string; fields: Record<string, unknown> }>): Promise<void>;
}
export type SetDone = { field: BulkField; value: string | null; before: Array<{ acc: string; value: unknown }> };
export async function setOnPlants(store: SetStore, ids: string[], field: BulkField, value: string | null): Promise<SetDone> {
  const before = ids.map((acc) => ({ acc, value: store.accession(acc)?.[field] ?? null }));
  const changed = before.filter((b) => b.value !== value);
  if (changed.length) {
    const [first, ...rest] = changed;
    await store.putWith('accession', first.acc, { [field]: value }, [], rest.map((b) => ({ kind: 'accession' as const, id: b.acc, fields: { [field]: value } })));
  }
  return { field, value, before: changed };
}
export async function undoSet(store: SetStore, done: SetDone): Promise<number> {
  const back = done.before.filter((b) => (store.accession(b.acc)?.[done.field] ?? null) === done.value);
  if (!back.length) return 0;
  const [first, ...rest] = back;
  await store.putWith('accession', first.acc, { [done.field]: first.value }, [], rest.map((b) => ({ kind: 'accession' as const, id: b.acc, fields: { [done.field]: b.value } })));
  return back.length;
}
