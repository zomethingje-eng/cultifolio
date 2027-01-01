/**
 * Round 444 (an outside review of 29 December 2026: a search for "houseplants" found nothing useful): the species whose Wikipedia summary,
 * as this site holds it, calls them a houseplant or an indoor plant, less those whose sentence says it of another plant (read by hand;
 * scripts/dev/r444-houseplants.py, which makes the file). The words are Wikipedia's: the site puts no plant in a group of its own here, and a
 * plant that is not listed is not said to be unfit for a house.
 *
 * Read by the server alone: the search's row (`suggest.ts`) and the page (/houseplants). No page's script holds the list.
 */
import listed from './houseplants.json';
import { dayWords } from '$lib/ui/ref/source-words';
import { keyAt, type BrowseTable } from './table';

const HELD: ReadonlySet<string> = new Set(listed.keys);
export const HOUSEPLANTS_PATH = '/houseplants';
/** Said over the list: whose word it is, and what it is not. */
export const HOUSEPLANTS_SOURCE = `Wikipedia's summary of each calls it a houseplant or an indoor plant (summaries read ${dayWords(listed.from)} to ${dayWords(listed.to)}). Other plants are grown indoors too, and this list does not say how to grow one.`;

/** The listed species a table holds, by their row. */
export function houseplantRows(t: BrowseTable): number[] {
  const out: number[] = [];
  for (let i = 0; i < t.n; i++) if (HELD.has(keyAt(t, i))) out.push(i);
  return out;
}

const WORDS = ['houseplants', 'house plants', 'house-plants', 'indoor plants'];
/** Whether the words typed ask for them: one of the phrases, or its first letters, six or more ("house" begins the houseleek too). */
export const houseplantsTyped = (typed: string): boolean => {
  const s = typed.toLowerCase().trim().replace(/\s+/g, ' ');
  return s.length >= 6 && WORDS.some((w) => w.startsWith(s));
};
/** Round 443: whether the list alone answers. A species with the words themselves in a name stands with it; one of fewer letters or a similar
 *  spelling does not ("houseplants" gave Houstonia under the list, "indoor plants" Artemisia absinthium). */
export const listAlone = (typed: string, similar: boolean): boolean => similar && houseplantsTyped(typed);
