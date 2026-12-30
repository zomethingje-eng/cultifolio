/**
 * Round 427 (the owner's choice of 27 December 2026, the reviewer's reply 131, 4): a plant grown as a food can be recorded where
 * it was planted, and its records are read as wild ones. Which plants: those GRIN Taxonomy gives a use of the class "human
 * food". GRIN records a use and not a history, so nothing is said of how long it has been grown. Long-grown garden plants can
 * have the same fault: since round 444 `grown-note.ts` marks those far more often seen planted than wild.
 *
 * Round 429 (reply 134): the caution is of the records and not of eating, so a page whose uses are not shown (GRIN holds a poison
 * class of the plant: the olive) has it too, in words that name no food and so cannot be read as saying the plant is safe. The
 * lists say which: such a page's entry is the card's second reason (`grinUses.quiet`, scripts/lists/descriptions.ts), or 10 more
 * where it was matched by its accepted name. A read of the lists made before round 429 has neither, and its pages no note.
 *
 * Round 435 (reply 136): GRIN records the food of some plants under a subspecies or variety alone (the olive, the grape, maize: 74
 * pages with a climate). The note says that; where GRIN holds a poison class of the plant or of that subspecies or variety, it
 * names no food. The lists say which: a code of no entry, a reason for not being shown, or the entry's second part.
 *
 * Round 446 (the reviewer): an entry read under a synonym opens with that name and what Kew counts it as (scripts/lists/loader.ts,
 * `listed`). GRIN records that name and not the plant (it may hold the plant apart, with no use), so the note and the record's line
 * name it too (`grinUnder`).
 */
import { LIST_ACCEPTED_SHIFT, NOT_SHOWN, NO_ENTRY, type ListShown } from './lists';

export const FOOD_NOTE = 'GRIN Taxonomy records this plant as a food. Where it is grown, some records here may be of planted or escaped ones.';
export const USED_NOTE = 'GRIN Taxonomy records people using this plant. Where it is grown, some records here may be of planted or escaped ones.';
export const BELOW_FOOD_NOTE = 'GRIN Taxonomy records a subspecies or variety of this plant as a food. Where it is grown, some records here may be of planted or escaped ones.';
export const BELOW_USED_NOTE = 'GRIN Taxonomy records people using a subspecies or variety of this plant. Where it is grown, some records here may be of planted or escaped ones.';
/** The second part of a shown entry: a food under a subspecies or variety alone, and whether a poison class keeps the word back. */
export const BELOW = { food: 'below: food', kept: 'below: kept back' } as const;
/** How an entry read under a synonym opens; the names after it end at the first colon. */
export const UNDER = 'under ';
/** "Trigonella corniculata, which Kew counts as this species": what GRIN records, where it is not the plant's own name; else null. */
export function grinUnder(lists: ReadonlyArray<ListShown | null>): string | null {
  for (const s of lists) { const e = s?.entries?.['grin-uses']; if (typeof e === 'string' && e.startsWith(UNDER)) return e.slice(UNDER.length, e.indexOf(': ')); }
  return null;
}
const KEPT_BACK = NOT_SHOWN.own + 1;
/** Each code that carries a note, as the loader writes it (10 more where matched by its accepted name). */
const BY_CODE: Readonly<Record<number, string>> = { [KEPT_BACK]: USED_NOTE, [KEPT_BACK + 1]: BELOW_USED_NOTE, [KEPT_BACK + 2]: BELOW_FOOD_NOTE };
/** The note where a climate is drawn over such records, else null. */
export function foodNote(climate: boolean, lists: ReadonlyArray<ListShown | null>): string | null {
  if (!climate) return null;
  for (const s of lists) {
    const e = s?.entries?.['grin-uses'];
    if (typeof e === 'string') {
      const [line, mark] = e.split('\n');
      if (/(?:^\t?|; |: )human food\b/.test(line)) { const u = grinUnder([s]); return u ? FOOD_NOTE.replace('this plant as', `${u}, as`) : FOOD_NOTE; }
      if (mark === BELOW.food) return BELOW_FOOD_NOTE;
      if (mark === BELOW.kept) return BELOW_USED_NOTE;
    } else if (e === NO_ENTRY.belowFood) return BELOW_FOOD_NOTE;
    else if (e === NO_ENTRY.belowFoodKept) return BELOW_USED_NOTE;
    else if (e !== undefined) { const n = BY_CODE[e] ?? BY_CODE[e - LIST_ACCEPTED_SHIFT]; if (n) return n; }
  }
  return null;
}
