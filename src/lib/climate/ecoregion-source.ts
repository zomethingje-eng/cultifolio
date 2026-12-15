/**
 * Round 277 (UX-4's round 112): the ecoregion of a cell of the climate grid, from RESOLVE Ecoregions 2017 (CC BY 4.0)
 * read onto the grid's own 0.05° cells by `scripts/ecoregion-grid.ts`. The habitat climate tallies the cells it rests on
 * by ecoregion (`tallyEcoregions`), so the page's two counts are in one unit and sum to the same cells.
 */
/** The map's own id (ECO_ID) of the polygon a cell's centre falls in, or null where it falls in none. */
export interface EcoregionSource {
  at(row: number, col: number): number | null;
  /** The map, its file's checksum and the day it was read, as the page cites it. */
  readonly label: string;
}

/**
 * "Rock and Ice": the map's class for land under ice, which no ecoregion names. Its places are counted apart (`ice`), never
 * as an ecoregion, and named in lower case where they reach the floor (the reviewer's reply 4 of 15 December).
 */
export const ROCK_AND_ICE = 0;

/**
 * A climate's cells by ecoregion: `by` holds [ECO_ID, cells] for each ecoregion holding a cell, most cells first (then the
 * lower id, so the order is the same on every build); `outside` the cells whose centre falls in no polygon; `ice`, there
 * only where there are any, those in Rock and Ice. `by`'s cells, `outside` and `ice` sum to the cells given.
 */
export function tallyEcoregions(cellIds: readonly string[], src: Pick<EcoregionSource, 'at'>): { by: Array<[number, number]>; outside: number; ice?: number } {
  const n = new Map<number, number>();
  let outside = 0, ice = 0;
  for (const id of cellIds) {
    const [row, col] = id.split(':').map(Number);
    const e = src.at(row, col);
    if (e == null) outside++;
    else if (e === ROCK_AND_ICE) ice++;
    else n.set(e, (n.get(e) ?? 0) + 1);
  }
  return { by: [...n].sort((a, b) => b[1] - a[1] || a[0] - b[0]), outside, ...(ice ? { ice } : {}) };
}

/**
 * The owner's decision of 15 December (row 12), for a cell whose centre falls in no polygon: the ecoregion covering the
 * largest part of it, from how many of the cell's sample points each polygon holds (ties to the lower id). Rock and Ice is
 * taken only where no ecoregion touches the cell, and is still counted as outside; null where nothing touches it.
 */
export function largestCover(points: ReadonlyMap<number, number>): number | null {
  let best: number | null = null, most = 0;
  for (const [e, n] of points) {
    if (e === ROCK_AND_ICE || n <= 0) continue;
    if (n > most || (n === most && best != null && e < best)) { best = e; most = n; }
  }
  if (best != null) return best;
  return (points.get(ROCK_AND_ICE) ?? 0) > 0 ? ROCK_AND_ICE : null;
}
