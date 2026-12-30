/**
 * Round 444 (an outside review of 29 December 2026): the typical spot is chosen because its coldest month is close to the middle of the range's,
 * and nothing is asked of its height. Where its cell stands more than 300 m outside the 10th to 90th percentile of the page's own cells, the
 * hardiness section says so with both figures, both already on the page. No zone moves. Under 5 cells the percentiles say nothing.
 */
export const SPOT_HEIGHT_M = 300;
export const SPOT_HEIGHT_CELLS = 5;
export type Heights = { p10: number; p90: number; cells: number };
/** The sentence, its heights in the reader's units by `say`; null where the spot's height is among the plant's, or is not held. */
export function spotHeight(m: number | null | undefined, r: Heights | null | undefined, say: (m: number) => string): string | null {
  if (m == null || !r || r.cells < SPOT_HEIGHT_CELLS || (m >= r.p10 - SPOT_HEIGHT_M && m <= r.p90 + SPOT_HEIGHT_M)) return null;
  return `The spot was chosen because its coldest month is close to the middle of the range's. Its height is not this plant's usual one: it stands at ${say(m)}, and eight in ten of the grid cells read here lie between ${say(r.p10)} and ${say(r.p90)}.`;
}
