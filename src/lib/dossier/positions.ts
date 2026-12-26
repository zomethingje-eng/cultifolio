/**
 * Where a species' six figures sit among the species that have them (round 356; stage 3 of the first-visit rework): "Wetter
 * than 82 in 100 species with a habitat climate here". The index step reads each page's figures as its six cards do
 * (`sixAnswers`, the extremes set aside as the page sets them) and writes, for each figure, how many species have it and
 * 99 cut points: the k-th is the lowest figure held that is above at least k in 100 of those species. A page's place is how
 * many cut points its figure reaches, so it is exact (the whole part of 100 × the species strictly below ÷ the species
 * with the figure) with nothing stored a species, and equal figures always have equal places. A place is a count, never a
 * judgement of the plant. Pure.
 *
 * The figure taken of each card:
 *   cold    the mean of the yearly lowest nights (USDA's figure), only where the yearly lows are held, and not where the page
 *           withholds its zone for a weather cell part sea (round 401; the reviewer's reply 104): a rank is a claim about
 *           the plant's cold, as a zone is, and such a low is neither ranked nor counted;
 *   heat    the warmest month's mean daily high;
 *   rain    the year's rain;
 *   light   the mean of the twelve months' daily light (the card gives the lowest and highest month);
 *   air     the mean of the twelve months' humidity (as light);
 *   ground  the median elevation of the places read, as the card shows it (round 361; the typical spot's until then), only
 *           where the record holds the range.
 */
import { setAsideExtremes, type Dossier } from './schema';
import { isPartSea } from '../core/extremes';
import { isHigh } from '../core/rain-note';
import { FEW_RECORDS, tooFewForZone } from '../core/few-records';
import { sixAnswers } from '$lib/ui/ref/six-answers';
import { sixPropsOf } from '$lib/ui/ref/six-props';
import { yearLowsOf } from '$lib/ui/ref/cold-words';
import type { Places } from '$lib/ui/ref/position-words';

export const POSITIONS_FILE = 'positions.json';
export const FIGURES = ['cold', 'heat', 'rain', 'light', 'air', 'ground'] as const;
export type Figure = (typeof FIGURES)[number];
/** `n`: the species with the figure. `cuts[k - 1]`: the lowest figure above at least k in 100 of them; null where none is. */
/** `climates`: the species ranked. `least`: the fewest records such a climate rests on (round 404); absent in a table made before, which counted every one. */
export interface Positions { v: 1; climates: number; least?: number; of: Record<Figure, { n: number; cuts: Array<number | null> }> }

const mean = (xs: number[]): number | null => { const v = xs.filter(Number.isFinite); return v.length === 12 ? v.reduce((a, x) => a + x, 0) / 12 : null; };

/**
 * The page's own six figures, each null where the page does not have it; null with no habitat climate, and (round 404) where
 * the climate rests on fewer than 12 records: too few for a zone is too few for any place among the others.
 */
export function figuresOf(d: Pick<Dossier, 'climate' | 'upstream'>): Record<Figure, number | null> | null {
  const c = d.climate as { landFraction?: number | null; records?: number | null; gauges?: string | null };
  if (tooFewForZone(c.records) != null) return null;
  const props = sixPropsOf({ climate: setAsideExtremes(d.climate), upstream: d.upstream });
  const six = props && sixAnswers(props);
  if (!six) return null;
  return { cold: isPartSea(c.landFraction) ? null : (yearLowsOf(props.extremes?.lows)?.mean ?? null), heat: six.heat.warmest.mid, rain: isHigh(c) ? null : six.rain.mm, light: mean(six.spark.light), air: mean(six.spark.air), ground: six.ground.range?.p50 ?? null };
}

/** The cut points of one figure over every species that has it. */
export function cutsOf(values: readonly number[]): { n: number; cuts: Array<number | null> } {
  const s = [...values].sort((a, b) => a - b), n = s.length;
  const cuts: Array<number | null> = [];
  // `at` is always the first place of its own figure, so `at` species are strictly below it.
  let at = 0;
  for (let k = 1; k <= 99; k++) {
    while (at < n && at * 100 < k * n) { const x = s[at]; while (at < n && s[at] === x) at++; }
    cuts.push(at < n ? s[at] : null);
  }
  return { n, cuts };
}

export class PositionsTally {
  private got = Object.fromEntries(FIGURES.map((f) => [f, [] as number[]])) as Record<Figure, number[]>;
  private climates = 0;
  add(d: Pick<Dossier, 'climate' | 'upstream'>): void {
    const f = figuresOf(d);
    if (!f) return;
    this.climates++;
    for (const k of FIGURES) { const x = f[k]; if (x !== null && Number.isFinite(x)) this.got[k].push(x); }
  }
  table(): Positions | null {
    return this.climates ? { v: 1, climates: this.climates, least: FEW_RECORDS, of: Object.fromEntries(FIGURES.map((f) => [f, cutsOf(this.got[f])])) as Positions['of'] } : null;
  }
}

/** Round 361: a page's places, each with the species counted; null with no table or no habitat climate (no bar is then drawn). */
export function placesOf(p: Positions | null | undefined, d: Pick<Dossier, 'climate' | 'upstream'>): Places | null {
  const f = p?.v === 1 ? figuresOf(d) : null;
  if (!p || !f) return null;
  const of: Places['of'] = {};
  for (const k of FIGURES) { const at = placeOf(p, k, f[k]); if (at !== null) of[k] = { at, n: p.of[k].n }; }
  return Object.keys(of).length ? { climates: p.climates, ...(p.least ? { least: p.least } : {}), of } : null;
}

/** Of 100 species with the figure, how many are strictly below `x` (0 to 99); null with no table or no figure. */
export function placeOf(p: Positions | null | undefined, f: Figure, x: number | null | undefined): number | null {
  const t = p?.of?.[f];
  if (!t || !t.n || x == null || !Number.isFinite(x)) return null;
  return t.cuts.reduce((k: number, c) => (c !== null && x >= c ? k + 1 : k), 0);
}
