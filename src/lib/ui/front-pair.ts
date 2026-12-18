/**
 * Round 271 (UX-5 part 3, item 7): the front page's comparison of two species, five rows, each figure the species page's
 * own. The figures come from the same readings the page's six use (`sixAnswers`, `yearLowsOf`, `yearRain`), never worked
 * out again here, so the front page and the two pages cannot disagree. The pair is a fixed choice, as the lead species is.
 */
import { sixAnswers } from './ref/six-answers';
import { yearLowsOf } from './ref/cold-words';
import { yearRain } from '$lib/climate/year-rain';
import type { SixProps } from './ref/six-props';
import type { Lead } from './ref/lead-figure';
import type { SourceSrc } from './ref/source-line';
import { temp, rain, type Units } from '$core/units';

/** The pair (UX-5 part 3, item 7): fixed, as the lead species is. */
export const FRONT_PAIR = ['astrophytum-asterias', 'copiapoa-cinerea'] as const;

/** Round 271 (the owner's decision of 17 December 2026): the front page's photograph pinned for a species, by its source's
 *  id: Welwitschia mirabilis in open desert at low sun (iNaturalist, Thibaud Aronson, CC BY-SA, Erongo Region, 2016).
 *  Where the record no longer holds it, the wild rule picks (`frontPhotoOf`). Its crop is the card's own, centred: the plant
 *  fills the card's width, so no crop clears the name written over its foot, and one kept to the foot (tried) cut the
 *  horizon and sky on a phone, which are why it was chosen.
 *
 *  Round 309's mend of 18 December (rule 3: a photograph's subject is matched by rule or left out): the pair's two are
 *  pinned too, by the photographs the wild rule gave them, each read by eye in the reviewer's screenshots of that day: the
 *  rule reads nothing of what a photograph shows, and the next fill could give it another. Astrophytum asterias, a plant
 *  in the open (iNaturalist 669758646, Reid Hardin, CC BY, 2026); Copiapoa cinerea, its grey stem (iNaturalist
 *  204629782, Nicolás Villaseca Merino, CC BY-SA, 2022). Moved here from the front page's load, to be read by its test. */
export const FRONT_PIN: Readonly<Record<string, string>> = {
  'welwitschia-mirabilis': '145086665',
  'astrophytum-asterias': '669758646',
  'copiapoa-cinerea': '204629782'
};

/** One species' five figures, in °C and mm; null where its page shows none. */
export type PairSide = {
  slug: string;
  name: string;
  /** The cold tile's figure: the mean of each year's lowest night, or the coldest night in 100 where no yearly lows are read. */
  coldTypical: number | null;
  /** Whether `coldTypical` is the yearly lows' mean (true) or the cold floor (false). */
  coldIsMean: boolean;
  coldRecord: number | null;
  warmHigh: number;
  rainMm: number;
  light: { min: number; max: number } | null;
  /** The typical spot's place, as the species page names it ("Antofagasta, Chile"); null where the build named none. */
  place: string | null;
  /** The species' lead photograph with its credit (`leadPhotoOf`); null where it has none whose credit is dated. */
  photo: Lead['photo'];
  /** Round 309 (the reviewer's reply 15): the figures' sources and days read, as the six read them (`sourceLineOf`). */
  src: SourceSrc;
};

const NOT_SHOWN = 'not in its page\'s figures';

/**
 * Round 309 (the reviewer's reply 15, "one more thing"): the five rows, their words and their figures, in one list that
 * the front page's pair and /compare both draw, so a reader who follows "Compare these two" finds the figure just read,
 * in the same words (Compare's cold row was the cold floor, 3.7 °C, where the pair said 1.3 °C).
 */
export const PAIR_ROWS: ReadonlyArray<{ key: string; cls: string; label: string; cell: (p: PairSide, u: Units) => string; note?: (p: PairSide) => string | null }> = [
  { key: 'cold-typical', cls: 'm-cold', label: 'Coldest night of a typical year', cell: (p, u) => (p.coldTypical != null ? temp(p.coldTypical, u, 1) : NOT_SHOWN), note: (p) => (p.coldTypical != null && !p.coldIsMean ? '(coldest night in 100)' : null) },
  { key: 'cold-record', cls: 'm-cold', label: 'Coldest on record', cell: (p, u) => (p.coldRecord != null ? temp(p.coldRecord, u, 1) : NOT_SHOWN) },
  { key: 'warm-high', cls: 'm-heat', label: 'Warmest month, daily high', cell: (p, u) => temp(p.warmHigh, u, 1) },
  { key: 'rain', cls: 'm-rain', label: 'Rain in a year', cell: (p, u) => rain(p.rainMm, u) },
  { key: 'light', cls: 'm-light', label: 'Light, low to high month', cell: (p) => (p.light ? `${p.light.min.toFixed(0)}–${p.light.max.toFixed(0)} DLI` : NOT_SHOWN) }
];

export function pairSide(slug: string, name: string, six: SixProps | null, photo: Lead['photo'] = null): PairSide | null {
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
    coldRecord: six.extremes?.minAbs ?? null,
    warmHigh: s.heat.warmest.mid,
    rainMm: yearRain(six.months, six.annualRain).mm,
    light: s.light ? { min: s.light.min, max: s.light.max } : null,
    place: six.spotPlace ?? null,
    photo,
    src: six.src
  };
}

/** The compare page's address for the pair, as /compare reads it (`?s=` with slugs, comma-separated). */
export const pairHref = (a: string, b: string) => `/compare?s=${a},${b}`;
