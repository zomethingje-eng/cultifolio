/**
 * "A climate like yours" (round 451; the rule is the reviewer's, replies 146 and 147): the species whose wild habitat has winter nights,
 * summer days and yearly rain close to a town's. A comparison of climates, never a list of what will grow there.
 *
 * Three figures, each from CHELSA V2.1's 1981 to 2010 means, the town's cell and the habitat's cells read from one grid: the nights of the
 * coldest month, the days of the warmest, the rain of a year. Two groups:
 *
 *   A  the middle of the habitat's range is like the town: nights within 2 °C, days within 3 °C, rain between three quarters and four
 *      thirds of the town's, or within 50 mm of it (a dry town's quarter is a few showers);
 *   B  the town lies within the range: each figure between the habitat's 10th and 90th percentiles, widened to A's limits, and the species
 *      not in A. Never from fewer than 12 wild spots: a percentile of a handful is its ends.
 *
 * In each the habitats whose rain comes in the town's season stand first, then those most seen in cultivation. The same season
 * (`sameSeason`; replies 147 and 148): the same word on the page, where the word names a season, or half or more of the habitat's rainy
 * months are the town's (Bangkok's "Rainy season" and Miami's "Wet summers" are one season), read six months on where the two are on either
 * side of the equator. By the months only where every wild spot lies on one side of it: months read from both cannot be moved by six. Where
 * warmth is even all year there is no winter to move them by, so such a habitat and such a town are compared with each other only, as the
 * months stand, on one side. Never by the months where either has rain through the year: nine rainy months would share half of any habitat's.
 *
 * The table is made by the index step from the page files as they stand (`LikeTally`, $dossier/like-table), so a row's figures are its page's.
 */
import { FEW_RECORDS } from '$core/few-records';
import { growingYear, type Year } from '$core/sheet';
import { seasonKey, type SeasonKey } from '$core/season-key';
import type { SiteMonth } from './site-climate';

export const LIKE_FILE = 'climate-like.json';
export const NEAR = { nightC: 2, dayC: 3, rainLow: 3 / 4, rainHigh: 4 / 3, rainMm: 50 } as const;
/** What a page says against its own figures, a bit each: the rows say it too. */
export const MARK = { outside: 1, grown: 2, high: 4, sea: 8 } as const;

/** Columns, a species with a habitat climate each; temperatures in tenths of a degree, so the file holds whole numbers. */
export interface LikeTable {
  v: 1;
  /** The species' place in the index, so in the browse table (rising). */
  at: number[];
  night: number[]; nightLow: Array<number | null>; nightHigh: Array<number | null>;
  day: number[]; dayLow: Array<number | null>; dayHigh: Array<number | null>;
  rain: number[]; rainLow: Array<number | null>; rainHigh: Array<number | null>;
  /** The average coldest night of the year, null where the page gives none. */
  low: Array<number | null>;
  spots: number[];
  /** The rainy months, a bit each, January first, as a place north of the equator would have them; 0 where the season is not one of rain. */
  wet: number[];
  /** Which side of the equator every wild spot lies on: 1 north, -1 south, 0 both sides (or not known). */
  side: number[];
  marks: number[];
}
export const isLikeTable = (x: unknown, species: number): x is LikeTable => {
  const t = x as LikeTable, n = t?.at?.length;
  return !!t && t.v === 1 && Array.isArray(t.at) && t.at.every((i, k) => Number.isInteger(i) && i >= 0 && i < species && (!k || i > t.at[k - 1]))
    && [t.night, t.nightLow, t.nightHigh, t.day, t.dayLow, t.dayHigh, t.rain, t.rainLow, t.rainHigh, t.low, t.spots, t.wet, t.side, t.marks].every((c) => Array.isArray(c) && c.length === n);
};

/** The rainy months as a northern year has them; 0 where rain is not what the season is read by, or it falls all year. */
export function wetMask(year: Year | null, lat: number): number {
  if (!year || year.fog || year.none || year.spread) return 0;
  return year.growMonths.reduce((m, k) => m | (1 << ((k - 1 + (lat < 0 ? 6 : 0)) % 12)), 0);
}

/** The town: its three figures, its season and its rainy months. */
export interface Town { night: number; day: number; rain: number; yr: SeasonKey; wet: number; side: 1 | -1 }
export function townOf(months: readonly SiteMonth[], lat: number): Town {
  const year = growingYear(months.map((m) => ({ ...m, tmean: (m.tmax + m.tmin) / 2 })), lat);
  return { night: Math.min(...months.map((m) => m.tmin)), day: Math.max(...months.map((m) => m.tmax)), rain: Math.round(months.reduce((s, m) => s + m.precipMm, 0)), yr: year ? seasonKey(year) : 'none', wet: wetMask(year, lat), side: lat < 0 ? -1 : 1 };
}

const bits = (x: number): number => { let n = 0; for (; x; x &= x - 1) n++; return n; };
/** "Rainy season" names no season: two pages that say it can have their rain in opposite halves of the year (reply 148, 1). */
const NAMED = (yr: SeasonKey | null): boolean => yr !== null && yr !== 'even' && yr !== 'flat';
export function sameSeason(yr: SeasonKey | null, wet: number, side: number, town: Town): boolean {
  if (yr === town.yr && NAMED(yr)) return true;
  if (!wet || !town.wet || !side) return false;
  if ((yr === 'flat' || town.yr === 'flat') && (yr !== town.yr || side !== town.side)) return false;
  return bits(wet & town.wet) * 2 >= bits(wet);
}

/** Which group row `k` of the table is in, or null. */
export function groupOf(t: LikeTable, k: number, town: Town): 'a' | 'b' | null {
  const n = Math.round(town.night * 10), d = Math.round(town.day * 10), r = town.rain;
  const night = Math.abs(t.night[k] - n) <= NEAR.nightC * 10, day = Math.abs(t.day[k] - d) <= NEAR.dayC * 10;
  const rain = (t.rain[k] >= r * NEAR.rainLow && t.rain[k] <= r * NEAR.rainHigh) || Math.abs(t.rain[k] - r) <= NEAR.rainMm;
  if (night && day && rain) return 'a';
  const within = (lo: number | null, hi: number | null, x: number) => lo !== null && hi !== null && x >= lo && x <= hi;
  return t.spots[k] >= FEW_RECORDS && (night || within(t.nightLow[k], t.nightHigh[k], n)) && (day || within(t.dayLow[k], t.dayHigh[k], d)) && (rain || within(t.rainLow[k], t.rainHigh[k], r)) ? 'b' : null;
}
