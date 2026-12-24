/**
 * The habitat's hardiness, worked out from the page's own NASA POWER figures (round eighty-seven, the plan's C10 and the
 * stage-2 contract's `hardiness`): the zone of USDA's scheme the mean of the typical cell's yearly lowest nights falls
 * in, and the band of the RHS hardiness rating the record low falls in. Both are the habitat's, read from where the
 * plant grows wild; neither is a tested hardiness of the plant.
 *
 * USDA (the Plant Hardiness Zone Map, USDA Agricultural Research Service with Oregon State University's PRISM group,
 * https://planthardiness.ars.usda.gov/ and https://prism.oregonstate.edu/phzm/): a zone is the 30-year average of each
 * year's lowest winter temperature ("average annual extreme minimum temperature", 1991–2020 for the 2023 map), in 10 °F
 * zones from 1 (−60 to −50 °F) to 13 (60 to 70 °F), each split into 5 °F halves, "a" the colder. Here the mean is of
 * every complete calendar year the series holds (1981–2024 at most: 44 years, not USDA's 30), and the page says how
 * many; a zone's lower bound is in it, its upper bound the next half-zone's.
 *
 * RHS (the Royal Horticultural Society's hardiness rating, 2012,
 * https://www.rhs.org.uk/plants/trials-awards/award-of-garden-merit/rhs-hardiness-rating): H1a warmer than 15 °C; H1b 10
 * to 15; H1c 5 to 10; H2 1 to 5; H3 −5 to 1; H4 −10 to −5; H5 −15 to −10; H6 −20 to −15; H7 colder than −20. The RHS
 * rates a plant by the coldest it takes; here the record low is placed in the band it falls in, and a figure on a band's
 * edge (−5.0 °C) is in the warmer band, whose range it closes (the RHS's table gives each edge to both), but for 15.0 °C,
 * which is H1b: H1a is "warmer than 15 °C", so it does not hold 15 (round eighty-seven's review of stage 2, S7; the
 * sentence on /about/how names the exception).
 */

import { isPartSea } from '../core/extremes';
import { cToF, fixed } from '../core/units';
import { tooFewForZone } from '../core/few-records';

export interface HardinessFigures {
  /** USDA's zone of the mean yearly low; absent where the yearly lows are not held or too few years are whole. */
  usda?: {
    /** The complete calendar years averaged, and the first and last of the series. */
    years: number;
    from: number;
    to: number;
    /** The mean of the yearly lows, °C and °F, each to one decimal from the exact mean (`usdaOfMean`; round 355). */
    meanC: number;
    meanF: number;
    /** "9b"; "below 1a" or "above 13b" outside USDA's scale. */
    zone: string;
  };
  /** Why `usda` is absent: the words the page says. */
  usdaWhy?: string;
  /** The record low and the RHS band it falls in. */
  rhs: { lowC: number; band: RhsBand; years: number };
  /** Where the figures are from: the climate's own source of the extremes. */
  src: string;
}

export type RhsBand = 'H1a' | 'H1b' | 'H1c' | 'H2' | 'H3' | 'H4' | 'H5' | 'H6' | 'H7';

/** The RHS's bands, warmest first: each band's lower edge in °C (a figure at or above it, below the band before, is in it). */
export const RHS_BANDS: ReadonlyArray<{ band: RhsBand; above: number; words: string; range: string }> = [
  { band: 'H1a', above: 15, words: 'heated glasshouse, tropical', range: 'warmer than 15\u00a0°C' },
  { band: 'H1b', above: 10, words: 'heated glasshouse, subtropical', range: '10 to 15\u00a0°C' },
  { band: 'H1c', above: 5, words: 'heated glasshouse, warm temperate', range: '5 to 10\u00a0°C' },
  { band: 'H2', above: 1, words: 'tender, cool or frost-free glasshouse', range: '1 to 5\u00a0°C' },
  { band: 'H3', above: -5, words: 'half-hardy, unheated glasshouse or mild winter', range: '−5 to 1\u00a0°C' },
  { band: 'H4', above: -10, words: 'hardy, average winter', range: '−10 to −5\u00a0°C' },
  { band: 'H5', above: -15, words: 'hardy, cold winter', range: '−15 to −10\u00a0°C' },
  { band: 'H6', above: -20, words: 'hardy, very cold winter', range: '−20 to −15\u00a0°C' },
  { band: 'H7', above: -Infinity, words: 'very hardy', range: 'colder than −20\u00a0°C' }
];

/**
 * The band a temperature falls in. H1a is "warmer than 15", so 15.0 is H1b; every other edge is the warmer band's
 * (−5.0 is H3, "−5 to 1"), so a band is (its lower edge, the next one's] but for H1a, which is open at 15.
 */
export function rhsBand(c: number): RhsBand {
  if (c > 15) return 'H1a';
  for (const b of RHS_BANDS.slice(1)) if (c >= b.above) return b.band;
  return 'H7';
}
export const rhsOf = (band: RhsBand) => RHS_BANDS.find((b) => b.band === band)!;

const r1 = (x: number) => Math.round(x * 10) / 10;

/** USDA's zone of a temperature in °F: 1a from −60 °F, each half-zone 5 °F; "below 1a" under −60, "above 13b" from 70. */
export function usdaZone(f: number): string {
  if (f < -60) return 'below 1a';
  if (f >= 70) return 'above 13b';
  const steps = Math.floor((f + 60) / 5); // 0 = 1a, 1 = 1b, 2 = 2a …
  return `${Math.floor(steps / 2) + 1}${steps % 2 ? 'b' : 'a'}`;
}
/**
 * The USDA line as the page prints it. Round 355: the mean of the yearly lows is converted once, from the exact mean, and
 * rounded last, as `temp` prints it everywhere; the zone is that printed °F's. From round eighty-seven's review (M1) to
 * round 354 the mean was rounded to a tenth of a °C first and that converted, so the printed sum held, and the snake
 * plant's sentence said 54.7 °F under a tile that said 54.6. M1's rule still holds: the zone never disagrees with the °F
 * beside it (4.44 °C prints 40.0 °F and is 11a, not the unrounded 39.99's 10b).
 */
export function usdaOfMean(meanC: number): { c: string; f: string; zone: string } {
  const f = fixed(cToF(meanC), 1);
  return { c: fixed(meanC, 1), f, zone: usdaZone(Number(f)) };
}
type Lows = { t: ReadonlyArray<number | null> } | null | undefined;
/** The exact mean of the yearly lows held, or null: the one place it is worked out. */
export function meanOfLows(lows: Lows): number | null {
  const held = (lows?.t ?? []).filter((x): x is number => typeof x === 'number' && Number.isFinite(x));
  return held.length ? held.reduce((a, x) => a + x, 0) / held.length : null;
}
/**
 * A record's USDA line from the yearly lows it holds, whatever its stored `meanC` and `zone` say: a record written before
 * round 355 holds a mean rounded to a tenth. The stored mean stands only where the lows are not at hand.
 */
export function usdaRead(usda: { meanC: number }, lows: Lows): ReturnType<typeof usdaOfMean> {
  return usdaOfMean(meanOfLows(lows) ?? usda.meanC);
}

/** A zone's range in °F, as USDA's legend gives it ("10 to 15 °F"). */
export function usdaRange(zone: string): string | null {
  const m = /^(\d{1,2})([ab])$/.exec(zone);
  if (!m) return null;
  const lo = -60 + (Number(m[1]) - 1) * 10 + (m[2] === 'b' ? 5 : 0);
  const f = (x: number) => (x < 0 ? `−${-x}` : String(x));
  return `${f(lo)} to ${f(lo + 5)}\u00a0°F`;
}

/** The complete years a mean must rest on: 20, the least `extremesUsable` takes of the series. */
export const USDA_YEARS_MIN = 20;

type Ex = { years: number; minAbs: number; lows?: { from: number; t: Array<number | null> } | null };
type ClimateIn = { status: string; records?: number | null; landFraction?: number | null; extremes?: Ex | null; src?: { extremes?: string } };

/**
 * The page's hardiness figures from its climate as shown (`setAsideExtremes` already applied: extremes read at sea or
 * beyond a lapse correction are none here). Null where the page shows no daily extremes: no record low, no band; and where
 * its weather cell is part sea (round 376; the reviewer's reply 92), whose nights read too mild for either; and where the
 * climate rests on too few records for a zone (round 395; the owner's D229).
 */
export function hardinessOf(c: ClimateIn): HardinessFigures | null {
  if (c.status !== 'ok' || !c.extremes || isPartSea(c.landFraction) || tooFewForZone(c.records)) return null;
  const ex = c.extremes;
  const src = c.src?.extremes ?? 'NASA POWER (MERRA-2) daily';
  const rhs = { lowC: r1(ex.minAbs), band: rhsBand(r1(ex.minAbs)), years: ex.years };
  const lows = ex.lows;
  if (!lows || !Array.isArray(lows.t) || !lows.t.length) return { rhs, usdaWhy: 'the yearly lows are not held in this page’s record yet', src };
  const whole = lows.t.filter((x): x is number => typeof x === 'number' && Number.isFinite(x));
  if (whole.length < USDA_YEARS_MIN) return { rhs, usdaWhy: `only ${whole.length} of the ${lows.t.length} years are complete; a mean needs ${USDA_YEARS_MIN}`, src };
  const u = usdaOfMean(meanOfLows(lows)!);
  return { usda: { years: whole.length, from: lows.from, to: lows.from + lows.t.length - 1, meanC: Number(u.c), meanF: Number(u.f), zone: u.zone }, rhs, src };
}
