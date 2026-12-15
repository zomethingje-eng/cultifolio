/**
 * Round 277: the ecoregion grid read from disk for the builder (`scripts/ecoregion-grid.ts` writes it). Node only; the
 * tally and its types are in `ecoregion-source.ts`, which the provider imports.
 */
import { readFileSync, existsSync } from 'node:fs';
import type { EcoregionSource } from './ecoregion-source';

export const ECOREGION_GRID = 'ecoregions-005.u16';

export function fileEcoregionSource(dir: string): EcoregionSource | null {
  const f = `${dir}/${ECOREGION_GRID}`, j = `${dir}/ecoregions-005.json`;
  if (!existsSync(f) || !existsSync(j)) return null;
  const meta = JSON.parse(readFileSync(j, 'utf8')) as { cols: number; rows: number; cell: number; north: number; west: number; built?: string };
  if (meta.cols !== 7200 || meta.rows !== 3600 || meta.cell !== 0.05 || meta.north !== 90 || meta.west !== -180) throw new Error(`${j}: not the climate grid's geometry`);
  const buf = readFileSync(f);
  if (buf.length !== meta.cols * meta.rows * 2) throw new Error(`${f}: ${buf.length} bytes, not ${meta.cols * meta.rows * 2}`);
  return {
    // The day the map was read onto this grid (`scripts/ecoregion-grid.ts`'s `built`), carried in each tally to the page.
    label: `RESOLVE Ecoregions 2017, CC BY 4.0${((d) => (d ? `; read ${d}` : ''))(/^\d{4}-\d{2}-\d{2}/.exec(meta.built ?? '')?.[0])}`,
    at(row, col) {
      if (row < 0 || row >= meta.rows || col < 0 || col >= meta.cols) return null;
      const v = buf.readUInt16LE((row * meta.cols + col) * 2);
      return v ? v - 1 : null;
    }
  };
}
