/**
 * The front page's doors and "A few to start with" (round 194; the review hand-off's round 72, decision 5; findings 72.5
 * and 72.8). Pure, so the build, the Worker and the tests read one rule.
 *
 * A door is a list of Kew's families, named as growers name them, and opens the browse view of those families: a door is
 * never a group no source states (rule 3). "Succulent" and "alpine" are said by no source of the site as a group; "houseplant"
 * is Wikipedia's word for some (round 444: /houseplants, reached by the search), and no group of families. So no door is one of them; a door that opens several families says so and names each.
 *
 * "A few to start with": one species a day from each door, by a stated rule: of the door's species with an open
 * photograph and a counted observation in cultivation (required since round 351, never only sorted by), the seven most recorded in cultivation (iNaturalist's observations marked captive or cultivated, the index's
 * `grown`, from scripts/species-list.txt), then the most photographed, then the alphabet; the day picks one of the seven,
 * so a week shows each. It replaced the strip's six (the popular genera's most grown, round eighty-four), which greeted
 * the site's first audience with oleander and coleus. /about/how#starters states the list and the rule.
 */
import type { IndexEntry } from './index-entry';
import { nameOrder } from '$core/names';
import type { Featured } from './catalogue';

export interface Door { label: string; families: readonly string[] }
/** The doors, in their order on the front page: the families each opens, as Kew's WCVP names them. */
export const DOORS: readonly Door[] = [
  { label: 'Cacti', families: ['Cactaceae'] },
  { label: 'Mesembs', families: ['Aizoaceae'] },
  { label: 'Orchids', families: ['Orchidaceae'] },
  { label: 'Bulbs', families: ['Amaryllidaceae', 'Iridaceae', 'Liliaceae'] },
  { label: 'Carnivorous plants', families: ['Droseraceae', 'Lentibulariaceae', 'Nepenthaceae', 'Sarraceniaceae'] },
  { label: 'Aroids', families: ['Araceae'] }
];
/** How many of each door's most grown the day chooses among. */
export const STARTERS_PER_DOOR = 7;

/** Each door's candidates, the build's `starters.json`: the door's label and families, and its seven, best first. */
export type Starters = Array<{ label: string; families: string[]; picks: Featured[] }>;

/** The rule over an index: each door's seven with a photograph, most recorded in cultivation first. */
export function startersOf(index: readonly IndexEntry[]): Starters {
  return DOORS.map((d) => {
    const fams = new Set(d.families);
    const xs = index.filter((e) => e.thumb && (e.grown ?? 0) > 0 && e.family && fams.has(e.family));
    xs.sort((a, b) => (b.grown ?? 0) - (a.grown ?? 0) || b.photos - a.photos || nameOrder(a.name, b.name));
    return { label: d.label, families: [...d.families], picks: xs.slice(0, STARTERS_PER_DOOR).map((e) => ({ slug: e.slug, name: e.name, thumb: e.thumb!, credit: e.credit, common: e.common, family: e.family })) };
  });
}

/** The day's tiles: one from each door that has any, the day's of its seven (days since 1970, UTC). */
export function startersOn(s: Starters, day: number): Featured[] {
  return s.flatMap((d) => (d.picks.length ? [d.picks[((day % d.picks.length) + d.picks.length) % d.picks.length]] : []));
}
