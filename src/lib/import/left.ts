/**
 * The lines the grower left out of an import, with the day (round 457; an outside review). A line dropped in the review and
 * its sheet opened again a month later came back as "Add 1 plant", with no word that it had been answered. Kept once the
 * import is done, by each line's code (`lineHash`), in the collection's own store on this device, sealed with it where it is
 * encrypted, and never synced or in a backup. A line taken in again and added is let go. The example's are never kept.
 */
import { getMeta, setMeta } from '$lib/db/vault';
import { IMPORT_LEFT_META } from '$lib/db/seal';
import { PAGE_IN_DEMO } from '$lib/db/demo';
import type { ImportRow } from './plan';

export type LeftOut = Record<string, string>;
/** The most codes kept, the latest first: several sheets of a pass's 2,000 lines. */
export const LEFT_MAX = 10_000;

export async function readLeft(): Promise<LeftOut> {
  if (PAGE_IN_DEMO) return {};
  try { return (await getMeta<LeftOut | null>(IMPORT_LEFT_META)) ?? {}; } catch { return {}; }
}
/** Whether the grower left the line out by hand: not one the import left out by itself, nor one answered as a plant here. */
export const leftByHand = (r: ImportRow): boolean => r.drop && !r.done && !r.already && !r.changed && !r.nameOnly && !r.droppedBefore;
/** What is kept after a review: the lines left out, each with the day it was first left, and none of those taken in. */
export function leftAfter(was: LeftOut, rows: ImportRow[], day: string): LeftOut {
  const now: LeftOut = { ...was };
  for (const r of rows) for (const k of r.importKeys ?? []) {
    if (leftByHand(r)) now[k] = r.leftOn ?? was[k] ?? day;
    else if (!r.drop) delete now[k];
  }
  const all = Object.entries(now);
  return all.length > LEFT_MAX ? Object.fromEntries(all.slice(-LEFT_MAX)) : now;
}
export async function keepLeft(rows: ImportRow[], day: string): Promise<void> {
  if (PAGE_IN_DEMO) return;
  try {
    const was = await readLeft(), now = leftAfter(was, rows, day);
    if (JSON.stringify(now) !== JSON.stringify(was)) await setMeta(IMPORT_LEFT_META, now);
  } catch { /* the import stands; the lines would be offered again */ }
}
