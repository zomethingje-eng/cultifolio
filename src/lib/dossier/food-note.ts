/**
 * Round 427 (the owner's choice of 27 December 2026, the reviewer's reply 131, 4): a plant grown as a food can be recorded where
 * it was planted, and its records are read as wild ones. Which plants: those GRIN Taxonomy gives a use of the class "human
 * food". GRIN records a use and not a history, so nothing is said of how long it has been grown. Long-grown garden plants can
 * have the same fault; no source the site holds marks them, and /about/how says so.
 *
 * Round 429 (reply 134): the caution is of the records and not of eating, so a page whose uses are not shown (GRIN holds a poison
 * class of the plant: the olive) has it too, in words that name no food and so cannot be read as saying the plant is safe. The
 * lists say which: such a page's entry is the card's second reason (`grinUses.quiet`, scripts/lists/descriptions.ts), or 10 more
 * where it was matched by its accepted name. A read of the lists made before round 429 has neither, and its pages no note.
 */
import { LIST_ACCEPTED_SHIFT, NOT_SHOWN, type ListShown } from './lists';

export const FOOD_NOTE = 'GRIN Taxonomy records this plant as a food. Where it is grown, some records here may be of planted or escaped ones.';
export const USED_NOTE = 'GRIN Taxonomy records people using this plant. Where it is grown, some records here may be of planted or escaped ones.';
const KEPT_BACK = NOT_SHOWN.own + 1;
/** The note where a climate is drawn over such records, else null. */
export function foodNote(climate: boolean, lists: ReadonlyArray<ListShown | null>): string | null {
  if (!climate) return null;
  for (const s of lists) {
    const e = s?.entries?.['grin-uses'];
    if (typeof e === 'string' && /(?:^\t?|; )human food\b/.test(e)) return FOOD_NOTE;
    if (e === KEPT_BACK || e === KEPT_BACK + LIST_ACCEPTED_SHIFT) return USED_NOTE;
  }
  return null;
}
