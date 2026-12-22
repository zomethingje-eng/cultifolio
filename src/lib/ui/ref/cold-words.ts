/**
 * The cold figures' words (round 178; the review hand-off's round 69): what the chips, the title and the Cold card call
 * the habitat's cold, and why a page has no hardiness zone, in that page's own reason (rule 2: not derived is never said
 * as none; rule 3: a zone is the habitat's, never the plant's hardiness).
 */
import { lapseCause, causeShort } from '$core/lapse';
import { meanOfLows } from '../../dossier/hardiness';
import type { Units } from '$core/units';

/** The header chip's label for the habitat's USDA zone: "Habitat zone 8a", never "USDA zone 8a" under a plant's name. */
export const HABITAT_ZONE = 'Habitat zone';

type Months = ReadonlyArray<{ tmin: number; tmax: number; precipMm: number }>;
type Ex = { minAbs: number; minP01: number; maxP99: number; years: number; frostDaysPerYear: number; lapseAppliedM: number };
export type ColdIn = {
  status: string;
  months?: Months;
  extremes?: Ex | null;
  extremesStatus?: string;
  extremesLapse?: Ex | null;
  extremesSea?: Ex | null;
  landFraction?: number | null;
  coarse?: { km: number } | null;
};

/**
 * Round 315 (the reviewer's reply 22; round 327's `ListPage.homes`): whether a species page draws "How cold it gets". One
 * rule, read by the page's `{#if}` (the section and its two index rows) and by its load, which tells the lists the page
 * draws it (`homes.cold`), so a fact that stands there is never said "taken" on a page that has no such section. A page
 * with a habitat climate draws it: with its daily extremes, the figures; without them, the reason it has no zone
 * (`notDerived`, never null there). A page with no habitat climate draws neither.
 */
export const coldSectionDrawn = (c: { status: string }): boolean => c.status === 'ok';

/**
 * Why a page with a habitat climate has no zone, as one plain sentence, and where the page says it in full; null where
 * the page has its daily extremes (a zone, or the record written before the zone was, which the section says) or no
 * climate at all. The reasons are the ones /about/how gives (#coarse, #set-aside, the sea cell).
 */
export function notDerived(c: ColdIn, u: Units): { text: string; href: string } | null {
  if (c.status !== 'ok' || c.extremes) return null;
  if (c.coarse || c.extremesStatus === 'coarse') return { text: `Its records are placed only to within ${c.coarse?.km ?? 30}\u00a0km, and no night's low is read from records placed so loosely.`, href: '#climate' };
  if (c.extremesStatus === 'sea' || c.extremesSea) return { text: `The weather cell it was read at is ${c.landFraction != null ? `${Math.round(c.landFraction * 100)}% land` : 'mostly sea'}, and nights are read only from a cell that is mostly land.`, href: '#seacell' };
  if (c.extremesStatus === 'lapse' || c.extremesLapse) {
    const cause = c.months && c.extremesLapse ? lapseCause({ months: c.months as never, extremes: c.extremesLapse as never }) : null;
    const s = causeShort(cause, u);
    return { text: `${s[0].toUpperCase()}${s.slice(1)}.`, href: '#lapsecell' };
  }
  if (c.extremesStatus === 'refused') return { text: 'NASA POWER did not answer when the page was built, so its nights were not read: not checked, not none.', href: '#sources' };
  return { text: 'No daily series was read for this page, so no zone is worked out.', href: '#climate' };
}

/** The mean of the yearly lowest nights (the figure a USDA zone is built on), the record low with its year, and the next lowest with its year; null without the yearly lows. */
export function yearLowsOf(lows: { from: number; t: ReadonlyArray<number | null> } | null | undefined): { mean: number; n: number; low: { c: number; year: number }; next: { c: number; year: number } | null } | null {
  if (!lows) return null;
  const ys = lows.t.map((c, i) => ({ c, year: lows.from + i })).filter((x): x is { c: number; year: number } => x.c != null && Number.isFinite(x.c));
  if (!ys.length) return null;
  const by = [...ys].sort((a, b) => a.c - b.c || a.year - b.year);
  return { mean: meanOfLows(lows)!, n: ys.length, low: by[0], next: by[1] ?? null };
}
