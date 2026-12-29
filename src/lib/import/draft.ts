/**
 * A review left with a question open (round 442; the outside reviews of 29 December 2026): "Same plant" or "Another plant"
 * was asked of thirty lines, twenty answered, and a reload or a look at one of the plants lost the sheet and the answers.
 * The sheet or the list as read, how it was read and what was answered are kept in the collection's own store on this
 * device, sealed with it where it is encrypted, and never synced or in a backup. One at a time; gone once every line is
 * answered and added or left out, or when the grower dismisses it. The example's is never kept.
 */
import { getMeta, setMeta } from '$lib/db/vault';
import { IMPORT_DRAFT_META } from '$lib/db/seal';
import { PAGE_IN_DEMO } from '$lib/db/demo';
import type { SheetEncoding } from './decode';
import type { ImportChoices } from './choices';

export interface ImportDraft {
  at: string;
  /** The file's name, or "Your list". */
  name: string;
  /** How many lines are not answered yet. */
  open: number;
  /** The pasted list, or the sheet's cells. */
  text: string | null;
  cells: string[][] | null;
  readAs: SheetEncoding | null;
  /** What was dropped in an earlier pass of the sheet. */
  dropped: string[];
  choices: ImportChoices;
}
/** The most characters kept: the 2,000 lines of a pass, with long notes, are well under it. */
export const DRAFT_MAX = 4_000_000;

let last: Promise<unknown> = Promise.resolve();
const inTurn = <T>(f: () => Promise<T>): Promise<T> => { const p = last.then(f, f); last = p.catch(() => undefined /* the next waits its turn only: this one's failure goes to who asked */); return p; };
/** Kept; false where it cannot be (too long, no room, the example), and the page then asks before it is left. */
export const keepDraft = (d: ImportDraft): Promise<boolean> => inTurn(async () => {
  if (PAGE_IN_DEMO || (d.text?.length ?? 0) + (d.cells ?? []).reduce((n, r) => n + r.reduce((m, c) => m + c.length + 1, 0), 0) > DRAFT_MAX) return false;
  try { await setMeta(IMPORT_DRAFT_META, d); return true; } catch { return false; }
});
export const readDraft = (): Promise<ImportDraft | null> => inTurn(async () => {
  if (PAGE_IN_DEMO) return null;
  try { return (await getMeta<ImportDraft | null>(IMPORT_DRAFT_META)) ?? null; } catch { return null; }
});
export const forgetDraft = (): Promise<void> => inTurn(async () => {
  try { if (!PAGE_IN_DEMO && (await getMeta(IMPORT_DRAFT_META))) await setMeta(IMPORT_DRAFT_META, null); } catch { /* offered again, and dismissed again */ }
});
/** "sheet.csv, of 2026-12-29, has 3 lines you have not answered yet." */
export const draftSays = (d: Pick<ImportDraft, 'name' | 'open' | 'at'>, day: string): string =>
  `${d.name}, checked ${day}, ${d.open ? `has ${d.open === 1 ? 'one line' : `${d.open} lines`} you have not answered yet` : 'is answered and not added yet'}. It is kept on this device only.`;
