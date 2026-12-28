/**
 * A plant's growing season (round eighty-seven, t3; plan F7): a winter-grower, a summer-grower, or a plant with no rest,
 * and the months it rests in. Set by the grower on the plant, never by the app. Since round 257 (OUTSIDE 99 and 103;
 * rule 3) the app names no season for a plant: where the species page's rain rule reads wet summers or wet winters
 * (`growingYear` and `forReader` in $core/sheet), the plant's page offers the months outside the rain as rest months,
 * said as the habitat's rain and not the plant's; the grower sets them or a season of their own. The temperature rule
 * and spread rain offer nothing. Seasons set before round 257 from those rules are the grower's and are kept.
 *
 * Stored on the accession as three fields (`season`, `restMonths`, `seasonFrom`), which the live code of round
 * eighty-six folds as fields it does not know. Read here, and only here, so a value another version wrote that is not
 * one of these words or months is read as not set, and the plant follows its space as before.
 */
import { forReader, runs, sideUnknown } from './runs';
import { rain, ruleRain, type Units } from './units';
import type { Year } from './sheet';

export const SEASONS = ['winter', 'summer', 'none'] as const;
export type Season = (typeof SEASONS)[number];
/** What the season was set from: the rain rule's offer, the temperature rule's or spread rain's suggestion (before round 257, kept as set), or the grower alone. */
export const SEASON_FROM = ['rain', 'cool', 'spread', 'grower'] as const;
export type SeasonFrom = (typeof SEASON_FROM)[number];

/** A plant's growing season as set, read from the record; null when none is set, or what is stored cannot be read. */
export interface PlantSeason {
  season: Season;
  /** Months, 1 to 12, in calendar order: none for a plant with no rest; at most eleven, so a plant is watered in some month. */
  rest: number[];
  from: SeasonFrom;
}

/**
 * Months as stored, read: whole numbers 1 to 12, each once, in calendar order. Null for anything else, and for a list of
 * twelve (a plant resting all year is never due, which no form here writes), so a damaged or foreign value never hides
 * a plant's watering.
 */
export function readMonths(v: unknown): number[] | null {
  if (!Array.isArray(v) || v.length > 12) return null;
  const out = new Set<number>();
  for (const m of v) {
    if (typeof m !== 'number' || !Number.isInteger(m) || m < 1 || m > 12) return null;
    out.add(m);
  }
  if (out.size === 12) return null;
  return [...out].sort((a, b) => a - b);
}

/** The season a record carries, validated on read (round eighty-seven, t3; the tracker contract's "validation on read"). */
export function seasonOf(r: { season?: unknown; restMonths?: unknown; seasonFrom?: unknown } | null | undefined): PlantSeason | null {
  if (!r || typeof r.season !== 'string' || !(SEASONS as readonly string[]).includes(r.season)) return null;
  const season = r.season as Season;
  const from: SeasonFrom = typeof r.seasonFrom === 'string' && (SEASON_FROM as readonly string[]).includes(r.seasonFrom) ? (r.seasonFrom as SeasonFrom) : 'grower';
  if (season === 'none') return { season, rest: [], from };
  const rest = readMonths(r.restMonths);
  // A winter- or summer-grower with no readable rest months rests in none: said as set, never guessed.
  return { season, rest: rest ?? [], from };
}

/** An offer from the species sheet's rain rule: the season it stores, the months outside the rain for the reader, and the rule. */
export interface SeasonSuggestion {
  season: Season;
  rest: number[];
  rule: 'rain';
  /** Round 427: the habitat's rainy season is called neither winter nor summer (`Year.grow` 'rainy'); `season` is then the half of the reader's own year that holds most of it. */
  rainy?: true;
  /** The months it grows in, for the reader, as the species page says them. */
  grow: number[];
  /** The share of the twelve typical months' rain those months carry, a whole percent, as the species page says it: the rule takes the months that reach 70%, and most carry more (round 394; every plant's page said 70%). */
  share: number;
}

/**
 * What the plant's page offers from the habitat's year: where the rain rule reads wet winters or wet summers, or the tropics'
 * rainy season that is cooler than the dry months (round 427: until then said as wet winters, with the same months), or a warmer
 * one with under 55% of the rain in the summer half (round 437), the months
 * outside the rain, in the reader's hemisphere (as Today has read a habitat's dry season since round fifty-four).
 * Nothing otherwise (round 257; OUTSIDE 99 and 103): under 120 mm a year (the temperature rule's cooler half is the
 * habitat's, not a season of the plant's), rain spread over eight months or more (it says nothing against a long rainy
 * season), a rainy season at the year's mean temperature, a flat temperature curve, wet months below freezing. Nor where
 * the months turn on a hemisphere nobody has said (round 380): the plant's page then asks (`seasonAsk`), where it offered
 * the northern months.
 */
export function suggestSeason(year: Year | null | undefined, readerLat: number | null | undefined): SeasonSuggestion | null {
  if (!year || year.none || year.fog || year.spread || year.frozen || year.flat) return null;
  const rainy = year.grow === 'rainy';
  if (!rainy && year.grow !== 'winter' && year.grow !== 'summer') return null;
  if (sideUnknown(year, readerLat)) return null;
  const grow = [...forReader(year, readerLat)].sort((a, b) => a - b);
  if (!grow.length || grow.length >= 12) return null;
  const rest = Array.from({ length: 12 }, (_, i) => i + 1).filter((m) => !grow.includes(m));
  return { season: rainy ? halfOf(grow, readerLat) : (year.grow as Season), rest, rule: 'rain', ...(rainy ? { rainy } : {}), grow, share: shareOf(year) };
}

/** The half of the reader's year, April to September or the rest, that holds most of the months: their summer or their winter. */
const halfOf = (grow: number[], readerLat: number | null | undefined): Season => (grow.filter((m) => m >= 4 && m <= 9).length * 2 >= grow.length) === ((readerLat ?? 0) >= 0) ? 'summer' : 'winter';

const shareOf = (y: Year): number => (y.annualMm > 0 ? Math.round((y.wetMm / y.annualMm) * 100) : 0);

/** "a winter-grower", "a summer-grower", "no rest": the words for a season the grower chose under "Set my own" (round 257). */
export const seasonWords = (s: Season): string => (s === 'winter' ? 'a winter-grower' : s === 'summer' ? 'a summer-grower' : 'no rest');

/** The habitat's rain behind an offer, in the species page's words (round 257: "wet summers", never a growing season). */
export function ruleWords(s: SeasonSuggestion): string {
  return `At its habitat ${s.share}% of the twelve typical months' rain falls in ${runs(s.grow)}, here: ${s.rainy ? 'a rainy season' : `wet ${s.season === 'winter' ? 'winters' : 'summers'}`}, by the rain rule of its page.`;
}

/** The habitat's rain where an offer waits on the reader's hemisphere (round 380): its own months, its side named; null where nothing waits. */
export function seasonAsk(year: Year | null | undefined, readerLat: number | null | undefined): string | null {
  if (!year || !sideUnknown(year, readerLat) || !suggestSeason(year, year.south ? -1 : 1)) return null;
  return `At its habitat ${shareOf(year)}% of the twelve typical months' rain falls in ${runs(year.growMonths)} (${year.south ? 'southern' : 'northern'} hemisphere): ${year.grow === 'rainy' ? 'a rainy season' : `wet ${year.grow === 'winter' ? 'winters' : 'summers'}`}, by the rain rule of its page. Say which hemisphere you grow in to see these as your months.`;
}

/** Why the page offers nothing, in the habitat's terms (round 257; OUTSIDE 103, item 2): under 120 mm, or spread rain; null otherwise. */
export function noOfferWords(year: Year | null | undefined, u: Units = 'metric'): string | null {
  if (!year) return null;
  if (year.fog || year.none) return `Its habitat has no rainy season to read: ${rain(year.annualMm, u)} of rain in the median year${year.high ? ' (reads high)' : ''}, and one is named only from ${ruleRain(120, u)}. No months are offered from it.`;
  if (year.spread) return `At its habitat 70% of the rain takes ${year.growMonths.length} months, so no short rainy season is read. No months are offered from it.`;
  return null;
}

/**
 * A season as set, said as what the grower did (round 257; OUTSIDE 103, item 4): a season set from the habitat's rain
 * (or, before round 257, its cooler half or spread rain) says the months and that the grower set them so; a season chosen
 * under "Set my own" keeps its kind ("A winter-grower resting …").
 */
export function seasonSetWords(p: PlantSeason): string {
  if (p.from === 'grower') return `${seasonWords(p.season).replace(/^a /, 'A ').replace(/^no rest/, 'No rest')}${p.season !== 'none' ? ` resting ${p.rest.length ? runs(p.rest) : 'in no month'}` : ''}`;
  if (p.season === 'none') return `No rest months, as you set it from its habitat's ${p.from === 'spread' ? 'spread rain' : 'rain'}`;
  return `Resting ${p.rest.length ? runs(p.rest) : 'in no month'}, as you set it from its habitat's ${p.from === 'cool' ? 'cooler six months' : 'rain'}`;
}

/** Why a plant is resting now, in one line for Today: what was set, and from what. */
export function restReason(p: PlantSeason): string {
  return p.from === 'grower' ? `${seasonSetWords(p)}, as you set it` : seasonSetWords(p);
}

/** Whether the plant rests in this month (1 to 12) by its own season. */
export const restsIn = (p: PlantSeason | null, month: number): boolean => !!p && p.season !== 'none' && p.rest.includes(month);

/**
 * A plant's rest months set beside its space's dry months (round 181; the review hand-off's 75.5): the two sets stated,
 * and the months left where Today can count it as due by its rhythm. Months only, no advice (rule 3). Null where the plant
 * has no rest months or its space keeps no month dry.
 */
export function restAndDry(rest: number[] | null | undefined, dry: number[] | null | undefined): { rest: string; dry: string; due: string; dueN: number } | null {
  const r = [...new Set(rest ?? [])].filter((m) => m >= 1 && m <= 12), d = [...new Set(dry ?? [])].filter((m) => m >= 1 && m <= 12);
  if (!r.length || !d.length) return null;
  const left = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((m) => !r.includes(m) && !d.includes(m));
  const name = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const list = left.map((m) => name[m - 1]);
  const due = !list.length ? 'in no month' : `in ${list.length === 1 ? list[0] : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`}`;
  return { rest: runs(r), dry: runs(d), due, dueN: left.length };
}

/** The months a plant grows (not its rest months) that its space keeps dry, for the space's page (round 181; 75.5). */
export function growsWhenDry(p: PlantSeason | null, dry: number[] | null | undefined): number[] {
  if (!p || !dry?.length) return [];
  return [...new Set(dry)].filter((m) => p.season === 'none' || !p.rest.includes(m)).sort((a, b) => a - b);
}
