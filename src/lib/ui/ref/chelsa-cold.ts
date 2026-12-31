/**
 * What CHELSA says of a habitat's cold across the range (round 137, SPECIES 24; round 427, the reviewer's reply 131, 1): the days
 * a year snow covers the ground, and the times a year the temperature crosses freezing, each only where it is not zero.
 *
 * CHELSA gives no figure for the crossings in a cell the temperature never crosses in, and gives none in others for reasons it does
 * not say. Until round 427 the page gave the median of the cells that hold one as the range's own: "12.0 times a year", where in most
 * cells it never happens. Now: no line where half the cells or more hold no figure; where fewer than half are blank, how many hold one
 * and the median there; where every cell holds one, the median across the range with its 10th to 90th percentile, as before.
 *
 * The frost nights above the line are NASA POWER's, at one spot. Where they are none and the crossings are not, both can be true, and
 * the page says the two are read apart: a disagreement is said, not hidden.
 */
import type { Units } from '$core/units';
import { SNOW_ERROR } from '$climate/chelsa-error';

export type Spread = { p10: number; p50: number; p90: number; cells: number };

/** Whether more than half of the range's cells hold a figure. */
export const mostHold = (s: Spread, cells: number): boolean => s.cells * 2 > cells;

const range = (s: Spread, d = 0) => (s.p10 === s.p90 ? '' : ` (10th to 90th percentile ${s.p10.toFixed(d)} to ${s.p90.toFixed(d)})`);
const n = (x: number) => x.toLocaleString('en-GB');
const SRC = 'CHELSA V2.1, 1981\u20132010';

/** The line under "How cold it gets", or null for none. `cells`: the range's; `frost`: whether the page's own nights show any. */
export function chelsaCold(i: { cells: number; snow?: Spread | null; freeze?: Spread | null; frost: boolean; units: Units }): string | null {
  const snow = i.snow && i.snow.p50 > 0 ? i.snow : null;
  const freeze = i.freeze && i.freeze.p50 > 0 && mostHold(i.freeze, i.cells) ? i.freeze : null;
  if (!snow && !freeze) return null;
  const zero = i.units === 'us' ? '32\u00a0°F' : '0\u00a0°C', part = !!freeze && freeze.cells < i.cells;
  const out: string[] = [];
  if (snow) out.push(`Snow covers the ground ${snow.p50} days a year${range(snow)}${part ? `, the median across the range\u2019s ${n(snow.cells)} cells` : ''}.`);
  if (freeze && part) out.push(`In ${n(freeze.cells)} of the range\u2019s ${n(i.cells)} cells CHELSA counts crossings of ${zero}, freezing or thawing: ${freeze.p50.toFixed(1)} a year there, the median.`);
  else if (freeze) out.push(`The temperature crosses ${zero}, freezing or thawing, ${freeze.p50.toFixed(1)} times a year${range(freeze, 1)}.`);
  const said = part ? `${SRC}` : `These are the medians across the range\u2019s ${n((freeze ?? snow)!.cells)} cells (${SRC})`;
  out.push(i.frost ? `${said}; the frost nights above are counted at one spot.` : `${said}.`);
  if (snow) out.push(SNOW_ERROR);
  if (!i.frost) out.push('The nights above are read at one spot, by another source.');
  return out.join(' ');
}
