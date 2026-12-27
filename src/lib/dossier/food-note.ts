/**
 * Round 429 (the owner's choice of 27 December 2026, the reviewer's reply 131, 4): a plant grown as a food can be recorded where
 * it was planted, and its records are read as wild ones. Which plants: those whose GRIN Taxonomy line, as this page shows it,
 * names the class "human food". GRIN records a use and not a history, so nothing is said of how long it has been grown. A
 * page whose uses are not shown (GRIN holds a poison class of the plant) has no line and no note. Long-grown garden plants can
 * have the same fault; no source the site holds marks them, and /about/how says so.
 */
import type { ListShown } from './lists';

export const FOOD_NOTE = 'GRIN Taxonomy records this plant as a food. Where it is grown, some records here may be of planted or escaped ones.';
/** The note where a climate is drawn over such records, else null. */
export function foodNote(climate: boolean, lists: ReadonlyArray<ListShown | null>): string | null {
  if (!climate) return null;
  return lists.some((s) => { const e = s?.entries?.['grin-uses']; return typeof e === 'string' && /(?:^\t?|; )human food\b/.test(e); }) ? FOOD_NOTE : null;
}
