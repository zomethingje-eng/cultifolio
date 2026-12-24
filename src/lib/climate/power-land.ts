/**
 * Round 391: how much of each NASA POWER weather cell (0.5° by 0.625°) is land, counted from ETOPO 2022's 60 arc-second surface,
 * pixel by pixel (`scripts/power-land.py`, which says what counts as land; its table is scripts/power-land.bin.gz).
 *
 * Until then the share was the share of 25 cells of the climate grid that hold any land at all, so every coast came out too high:
 * Gran Canaria's cell as 64% land, where 47% of it is. 573 pages read a cell under half land that counted as over half, and 2,109
 * a cell under the 80% line that counted as over it.
 */
import { powerCell } from './power';

const ROWS = 361, COLS = 576;
export type LandShare = (lat: number, lon: number) => number;

/** The table, a byte a cell in per cent: rows from 90° S northward, columns from 180° W eastward. The share, 0 to 1, of the cell a point stands in. */
export function landShares(table: Uint8Array): LandShare {
  if (table.length !== ROWS * COLS) throw new Error(`the table of land shares holds ${table.length} cells, not ${ROWS * COLS}`);
  return (lat, lon) => {
    const c = powerCell(lat, lon), row = Math.round((c.lat + 90) / 0.5), col = Math.round((c.lon + 180) / 0.625) % COLS;
    return table[row * COLS + col] / 100;
  };
}
