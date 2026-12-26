/**
 * Round 256 (the UX hand-off's round 95, board 16): a browse list's row on a phone, as three lines in place of nine
 * labelled ones: the name; the English name, family and native range; and the figures as one run, each with its words.
 * Every cell's words are kept (rule 2): a figure the index lacks says so with its label, and a species with no habitat
 * climate says the climate cell's words once, where the four climate cells each said them.
 */
import { SEASON_HEAD } from '$core/season-key';
import type { ViewItem as Item } from './view';
import { lowTail } from '$core/low-note';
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

/** Line three: the figures as one run. */
export function rowRun(it: Pick<Item, 'climateKnown' | 'climateCell' | 'low' | 'lowIn' | 'rec' | 'sea' | 'night' | 'rain' | 'wet' | 'yr' | 'grown'>, w: RunWords): string {
  const out: string[] = [];
  const say = (label: string, v: number | null | undefined | string, words: (v: never) => string, lead = true) => {
    if (v === undefined) out.push(`${label} not in this index`);
    else if (v === null) { if (it.climateKnown) out.push(`${label} not in the index`); }
    else out.push(lead ? `${label} ${words(v as never)}` : words(v as never));
  };
  if (!it.climateKnown) out.push(`habitat climate ${it.climateCell}`);
  say('record low', w.lows ? it.low : undefined, (c: number) => `${w.low(c)}${lowTail(it.rec, it.sea)}${readIn(it.lowIn)}`);
  say("coldest month's night", it.night, (c: number) => w.low(c));
  say('rain a year', it.rain, (mm: number) => `${w.rain(mm)} of rain a year${rainTail(it.wet)}`, false);
  say('season', it.yr, (k: keyof typeof SEASON_HEAD) => SEASON_HEAD[k].toLowerCase(), false);
  out.push(it.grown === null ? 'grown not counted' : `${w.fmt(it.grown)} grown`);
  if (w.yours) out.push('you grow this');
  return out.join(' · ');
}
