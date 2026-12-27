/**
 * Round 271 (UX-5 part 3, item 7): the comparison of two species, five rows, each figure the species page's
 * own. The figures come from the same readings the page's six use (`sixAnswers`, `yearLowsOf`, `yearRain`), never worked
 * out again here, so the front page and the two pages cannot disagree. The pair is a fixed choice, as the lead species is.
 */
import { sixAnswers } from './ref/six-answers';
import { yearLowsOf } from './ref/cold-words';
import { yearRain } from '$lib/climate/year-rain';
import { isHigh } from '$core/rain-note';
import type { SixProps } from './ref/six-props';
import type { Alike } from '../climate/alike';
import type { SourceSrc } from './ref/source-line';
import { temp, rain, type Units } from '$core/units';
import { isPartSea } from '$core/extremes';
import { NO_LOW } from '$core/low-note';

/** The pair (UX-5 part 3, item 7): fixed, as the lead species is. Round 396 (the reviewer's reply 100): Rhipsalis baccifera, for
 *  Astrophytum asterias, whose climate is read from 7 records; no example rests on fewer than 12 (r396d). Round 415 (its reply 111):
 *  Opuntia basilaris for Copiapoa cinerea, whose rain reads high: no example carries a mark on a figure it prints. */
export const FRONT_PAIR = ['rhipsalis-baccifera', 'opuntia-basilaris'] as const;

/** One species' five figures, in °C and mm; null where its page shows none. */
export type PairSide = {
  slug: string;
  name: string;
  /** The cold tile's figure: the mean of each year's lowest night, or the coldest night in 100 where no yearly lows are read. */
  coldTypical: number | null;
  /** Whether `coldTypical` is the yearly lows' mean (true) or the cold floor (false). */
  coldIsMean: boolean;
  /** Round 374: what the plant's other typical places read. */
  alike?: Alike | null;
  /** Round 376: the weather cell's share of land where it is part sea. */
  seaLand?: number;
  coldRecord: number | null;
  warmHigh: number;
  rainMm: number;
  /** Round 414: stations show that rain far too high. */
  rainHigh?: true;
  light: { min: number; max: number } | null;
  /** The typical spot's place, as the species page names it ("Antofagasta, Chile"); null where the build named none. */
  place: string | null;
  /** Round 309 (the reviewer's reply 15): the figures' sources and days read, as the six read them (`sourceLineOf`). */
  src: SourceSrc;
};

/**
 * Round 309 (the reviewer's reply 15, "one more thing"): the five rows, their words and their figures, in one list.
 * Round 370 (the reviewer's reply 78): each names its source, and the first never holds the cold floor, which is another
 * figure (the night one in a hundred is colder than): a page with no yearly lows says so there, with no figure.
 */
export const PAIR_ROWS: ReadonlyArray<{ key: 'cold-typical' | 'cold-record' | 'warm-high' | 'rain' | 'light'; cls: string; label: string; src: string; cell: (p: PairSide, u: Units) => string | null; none: string }> = [
  { key: 'cold-typical', cls: 'm-cold', label: 'Average coldest night of the year', src: 'NASA POWER', cell: (p, u) => (p.coldTypical != null && p.coldIsMean ? temp(p.coldTypical, u, 1) : null), none: 'no yearly lows on this page' },
  { key: 'cold-record', cls: 'm-cold', label: 'Lowest night on record', src: 'NASA POWER', cell: (p, u) => (p.coldRecord != null ? temp(p.coldRecord, u, 1) : null), none: NO_LOW },
  { key: 'warm-high', cls: 'm-heat', label: 'Typical daily high in the warmest month', src: 'CHELSA', cell: (p, u) => temp(p.warmHigh, u, 1), none: '' },
  { key: 'rain', cls: 'm-rain', label: 'Rain in an average year', src: 'CHELSA', cell: (p, u) => rain(p.rainMm, u), none: '' },
  { key: 'light', cls: 'm-light', label: 'Daily light under open sky, darkest to brightest month', src: 'CHELSA', cell: (p) => (p.light ? `${p.light.min.toFixed(0)}–${p.light.max.toFixed(0)} DLI` : null), none: 'no light figure on this page' }
];

export function pairSide(slug: string, name: string, six: SixProps | null): PairSide | null {
  if (!six) return null;
  const s = sixAnswers(six);
  if (!s) return null;
  const yl = yearLowsOf(six.extremes?.lows);
  const floor = s.cold.floor;
  return {
    slug,
    name,
    coldTypical: floor != null ? (yl ? yl.mean : floor) : null,
    coldIsMean: floor != null && !!yl,
    alike: six.alike,
    ...(isPartSea(six.landFraction) ? { seaLand: six.landFraction! } : {}),
    coldRecord: six.extremes?.minAbs ?? null,
    warmHigh: s.heat.warmest.mid,
    rainMm: yearRain(six.months, six.annualRain).mm,
    ...(isHigh(six) ? { rainHigh: true as const } : {}),
    light: s.light ? { min: s.light.min, max: s.light.max } : null,
    place: six.spotPlace ?? null,
    src: six.src
  };
}

/** The compare page's address for the pair, as /compare reads it (`?s=` with slugs, comma-separated). */
export const pairHref = (a: string, b: string) => `/compare?s=${a},${b}`;
