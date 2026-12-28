/**
 * Round 256 (the UX hand-off's round 95, board 16): a browse list's row on a phone, as three lines in place of nine
 * labelled ones: the name; the English name, family and native range; and the figures as one run, each with its words.
 * Every cell's words are kept (rule 2): a figure the index lacks says so with its label, and a species with no habitat
 * climate says the climate cell's words once, where the four climate cells each said them.
 */
import { SEASON_HEAD } from '$core/season-key';
import type { ViewItem as Item } from './view';
import { coldLines, coldShort } from '$core/low-note';
import { rainTail } from '$core/rain-note';

export interface RunWords {
  /** Whether this build of the index holds record lows at all. */
  lows: boolean;
  low: (c: number) => string;
  rain: (mm: number) => string;
  fmt: (n: number) => string;
  yours: boolean;
}

/** After a low in the order by it: ", read in Ontario, Canada" (round 412); nothing where the index holds no place. */
export const readIn = (place?: string): string => (place ? `, read in ${place}` : '');

/** Line two: the English name, the family and the native range, as their cells say them. */
export function rowAbout(it: Pick<Item, 'common' | 'family' | 'where' | 'only'>): string {
  return [it.common, it.family, it.where ? `${it.where}${it.only ? ' · only here' : ''}` : ''].filter(Boolean).join(' · ');
}

type Cold = Pick<Item, 'low' | 'lowIn' | 'rec' | 'sea' | 'night'>;
const NOT_HELD = 'record low not in this index';
/** Round 433: the row's cold as it is shown, in one line, and `whole`, the same with each label written out, for a reader who hears the page. */
export function rowCold(it: Cold, w: Pick<RunWords, 'lows' | 'low'>): { short: string; whole: string[] } {
  const e = { ...it, low: w.lows ? it.low : null }, whole = coldLines(e, w.low, readIn(it.lowIn));
  // Without the nights the low's line stands alone.
  if (it.night != null && !w.lows) whole[1] = NOT_HELD;
  return { short: coldShort(e, w.low, readIn(it.lowIn), w.lows ? undefined : NOT_HELD), whole };
}

/** Line three on: the figures, the cold a line each as a tile says it (round 425; Design's reply 31), the rest as one run. */
export function rowRun(it: Cold & Pick<Item, 'climateKnown' | 'climateCell' | 'rain' | 'wet' | 'yr' | 'grown'>, w: RunWords): string[] {
  const out: string[] = [];
  // A figure the index lacks is said with its label.
  const lacks = (label: string, v: unknown) => { if (v === undefined) out.push(`${label} not in this index`); else if (v === null && it.climateKnown) out.push(`${label} not in the index`); };
  if (!it.climateKnown) out.push(`habitat climate ${it.climateCell}`);
  if (it.night == null) { lacks('record low', w.lows ? it.low : undefined); lacks("coldest month's nights", it.night); }
  lacks('rain a year', it.rain);
  if (it.rain != null) out.push(`${w.rain(it.rain)} of rain a year${rainTail(it.wet)}`);
  lacks('season', it.yr);
  if (it.yr != null) out.push(SEASON_HEAD[it.yr].toLowerCase());
  out.push(it.grown === null ? 'grown not counted' : `${w.fmt(it.grown)} grown`);
  if (w.yours) out.push('you grow this');
  return [...rowCold(it, w).whole, out.join(' · ')];
}
