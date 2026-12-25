/**
 * Today's plant on the front page (round 360; Design's hand-off of 22 December 2026, part 6): the species it can be, by
 * rule. Pure, so the build, the Worker and the tests read one rule, as the starters' is (./starters.ts).
 *
 * The rule, as /about/how#today says it: of the species with a counted observation in cultivation (iNaturalist's
 * observations marked captive or cultivated, the index's `grown`), a habitat climate, a record low, a photograph and an
 * everyday name, the fifty most recorded in cultivation, then the most photographed, then by name. The UTC date takes
 * one in turn. A species whose climate was read in part (`read-in-part.ts`) is none of them until it is read again (round 376), nor is one read from fewer than 12 records (round 396), or whose low is a part-sea cell's (round 398). The quotation and the yearly lows are in the page's record, not the index, so the day's species is passed
 * over for the next where its record holds none (`$lib/server/todays-plant`).
 */
import type { IndexEntry } from './index-entry';
import { genusOf, nameOrder } from '$core/names';
import { readInPart } from './read-in-part';
import { tooFewForZone } from '../core/few-records';

/** How many of the most grown the date takes in turn. */
export const TODAY_POOL = 50; // Design's reply 2: plants a casual grower knows, the search's examples from the same list
/** The build's file of them, best first. */
export const TODAY_FILE = 'todays-plants.json';
export interface TodayPick { slug: string; name: string; common: string }

/** The rule over an index. */
export function todayPool(index: readonly IndexEntry[]): TodayPick[] {
  return index
    .filter((e) => (e.grown ?? 0) > 0 && e.climate === 'ok' && tooFewForZone(e.rec) == null && e.low != null && !e.sea && !!e.thumb && !!e.common && !readInPart(e.key, e.part))
    .sort((a, b) => (b.grown ?? 0) - (a.grown ?? 0) || b.photos - a.photos || nameOrder(a.name, b.name))
    .slice(0, TODAY_POOL)
    .map((e) => ({ slug: e.slug, name: e.name, common: e.common! }));
}

/** The list from the day's place on, round to the start (days since 1970, UTC): the first is the day's, the rest who stands in. */
export function fromDay<T>(xs: readonly T[], day: number): T[] {
  if (!xs.length) return [];
  const at = ((day % xs.length) + xs.length) % xs.length;
  return [...xs.slice(at), ...xs.slice(0, at)];
}

/** The search's example names: everyday names from the same list, after the day's own, each once and none the genus again. */
export function exampleNames(pool: readonly TodayPick[], day: number, not: string | null, n = 6): TodayPick[] {
  const seen = new Set<string>();
  const out: TodayPick[] = [];
  for (const p of fromDay(pool, day)) {
    const k = p.common.toLowerCase();
    if (p.slug === not || k === genusOf(p.name).toLowerCase() || seen.has(k)) continue;
    seen.add(k);
    out.push(p);
    if (out.length === n) break;
  }
  return out;
}
