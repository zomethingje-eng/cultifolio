/**
 * The payoff after "Add one to my plants" (round 107; the first hand-off's round 7): one comparison, at once, of a figure
 * the grower entered for the plant's space and the species' habitat figure beside it, each named, and no advice (rules 1
 * and 3). It is the first of these that the records hold, in this order:
 *
 * 1. the space's temperature beside its like: the coldest at the plant beside the average coldest night of the year (NASA
 *    POWER), a room at night beside the coldest month's average nightly low (CHELSA);
 * 2. the space's light beside the open sky over the habitat in its darkest month (CHELSA), once its hours are given;
 * 3. none: the space holds neither figure, and the card asks for its coldest.
 *
 * Round 359: the sentences are `$core/beside`'s, the species page's own, so the two pages never answer with two figures.
 * Until then the coldest was set beside the cold floor (the night one in a hundred is colder), and a light with no hours
 * was taken as 12 hours of it.
 */
import { coldBeside, lightBeside, type Beside, type BesideHabitat, type BesideYours } from '$core/beside';
import type { Units } from '$core/units';

export interface PayoffIn {
  /** The plant's own space, by its name, and the figures it holds or inherits (`collection.conditions`). */
  space: string;
  yours: BesideYours;
  habitat: BesideHabitat;
  units: Units;
}
export type Payoff = { kind: 'cold' | 'light'; text: string; src: Beside['src'] } | { kind: 'none'; text: string; src: null };

export function payoff(p: PayoffIn): Payoff {
  const cold = coldBeside({ name: p.space, yours: p.yours, habitat: p.habitat, units: p.units, on: 'plant' });
  if (cold) return { kind: 'cold', text: cold.text, src: cold.src };
  const light = lightBeside({ name: p.space, yours: p.yours, habitat: p.habitat });
  if (light) return { kind: 'light', text: light.text, src: light.src };
  return { kind: 'none', text: `Your ${p.space} has no "coldest it gets" set: the figure the page sets beside the habitat's.`, src: null };
}
