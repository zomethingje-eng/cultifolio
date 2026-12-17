/**
 * Round 301: the four maps as `--fill ground` reads them, each from the form `scripts/ground/prepare-*` made of it once,
 * in its folder of bulk\data1 under `prepared\`. A map whose prepared files are missing, or whose source file's checksum
 * is not the one its header names, is not loaded, and the fill says so (its pages are "not asked" for it, never "none").
 *
 * - 16: `soiltemp-005.i16`, the climate grid's own 0.05° cells (7200 by 3600 from 90° N and 180° W), int16 little-endian,
 *   tenths of a °C, -32768 where a cell holds no land pixel.
 * - 17: `usgs-250m.u16`, 250 m pixels in the compilation's own Albers projection, uint16 little-endian: 0 where no polygon
 *   lies, else 1 + the index of the polygon's (rock type, class) pair in the header's `pairs`.
 * - 18: `egdi-250m.u8`, the EGDI raster's own 250 m pixels (EPSG:3035) as one byte each: the class number, 0 for none.
 * - 19: the archive itself, 1,617 polygons in latitude and longitude, read into memory.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { unzipSync, strFromU8 } from 'fflate';
import { OFF_MAP, NOT_MAPPED, type CellLayer, type HitMap, type RockMap } from '../../src/lib/dossier/ground';
import { albersUsgs, laeaEurope } from './proj';

export interface RasterHeader { v: 1; cols: number; rows: number; x0: number; y0: number; res: number; built: string; source: { file: string; sha256: string } }

/** The value under a projected point, or null off the raster. */
function pixel(h: RasterHeader, x: number, y: number): number | null {
  const col = Math.floor((x - h.x0) / h.res), row = Math.floor((h.y0 - y) / h.res);
  return col < 0 || row < 0 || col >= h.cols || row >= h.rows ? null : row * h.cols + col;
}

const header = <T>(file: string): T => JSON.parse(readFileSync(file, 'utf8')) as T;

// ---- 16 ---------------------------------------------------------------------------------------------------------------

export interface SoilHeader { v: 1; cell: number; cols: number; rows: number; north: number; west: number; scale: number; nodata: number; built: string; source: { file: string; sha256: string } }

export function soilLayer(dir: string): (CellLayer & { label: string }) | null {
  const f = join(dir, 'soiltemp-005.i16'), j = join(dir, 'soiltemp-005.json');
  if (!existsSync(f) || !existsSync(j)) return null;
  const h = header<SoilHeader>(j);
  if (h.cell !== 0.05 || h.cols !== 7200 || h.rows !== 3600 || h.north !== 90 || h.west !== -180) throw new Error(`${j}: not the climate grid's cells`);
  const b = readFileSync(f);
  if (b.length !== h.cols * h.rows * 2) throw new Error(`${f}: ${b.length} bytes, not ${h.cols * h.rows * 2}`);
  return {
    label: `${h.source.file} (${h.source.sha256.slice(0, 12)}), packed ${h.built.slice(0, 10)}`,
    at(row, col) {
      if (row < 0 || col < 0 || row >= h.rows || col >= h.cols) return null;
      const v = b.readInt16LE((row * h.cols + col) * 2);
      return v === h.nodata ? null : v * h.scale;
    }
  };
}

// ---- 17 ---------------------------------------------------------------------------------------------------------------

export interface UsgsHeader extends RasterHeader {
  /** Each distinct (rock type, class) a polygon's unit gives: MAJOR1 and GENERALIZE; null where the unit gives none, `water` where it is water. */
  pairs: Array<{ rock: string | null; group: string | null; water: boolean }>;
}

export function usgsMap(dir: string): (RockMap & { label: string }) | null {
  const f = join(dir, 'usgs-250m.u16'), j = join(dir, 'usgs-250m.json');
  if (!existsSync(f) || !existsSync(j)) return null;
  const h = header<UsgsHeader>(j);
  const b = readFileSync(f);
  if (b.length !== h.cols * h.rows * 2) throw new Error(`${f}: ${b.length} bytes, not ${h.cols * h.rows * 2}`);
  // A rock code is 1 + the pair's index; a pair with no rock type, or water, is not mapped.
  const groups = [...new Set(h.pairs.map((p) => p.group).filter((g): g is string => !!g))].sort();
  const groupId = new Map(groups.map((g, i) => [g, i + 1]));
  return {
    label: `${h.source.file} (${h.source.sha256.slice(0, 12)}), rasterised ${h.built.slice(0, 10)}`,
    at(lat, lon) {
      const [x, y] = albersUsgs(lat, lon);
      const i = pixel(h, x, y);
      if (i === null) return OFF_MAP;
      const v = b.readUInt16LE(i * 2);
      if (!v) return OFF_MAP; // no polygon: the sea, Canada, Mexico
      const p = h.pairs[v - 1];
      return !p || p.water || !p.rock ? NOT_MAPPED : v;
    },
    name: (code) => h.pairs[code - 1]?.rock ?? '',
    group: (code) => { const g = h.pairs[code - 1]?.group; return g ? groupId.get(g) : undefined; },
    groupName: (g) => groups[g - 1] ?? ''
  };
}

/**
 * A map class that is no ground: water, ice, a glacier, a dam (SGMC's own classes "Water", "Ice" and "Dam"). Whole words
 * only: "siliceous" holds "ice" (EGDI's class 72, read as no rock by the first preparation of 17 December). The same
 * words in scripts/ground/prepare-egdi.py.
 */
export const NOT_GROUND = /\b(water|ice|glacier|dam)\b/i;

// ---- 18 ---------------------------------------------------------------------------------------------------------------

export interface EgdiHeader extends RasterHeader {
  /** The legend, class number to its name as the map writes it, checked against the EGDI file's own table. */
  classes: Record<string, string>;
  /** Class numbers that name no rock (water, ice), counted as not mapped. */
  notRock: number[];
}

export function egdiMap(dir: string): (RockMap & { label: string }) | null {
  const f = join(dir, 'egdi-250m.u8'), j = join(dir, 'egdi-250m.json');
  if (!existsSync(f) || !existsSync(j)) return null;
  const h = header<EgdiHeader>(j);
  const b = readFileSync(f);
  if (b.length !== h.cols * h.rows) throw new Error(`${f}: ${b.length} bytes, not ${h.cols * h.rows}`);
  const notRock = new Set(h.notRock);
  return {
    label: `${h.source.file} (${h.source.sha256.slice(0, 12)}), read ${h.built.slice(0, 10)}`,
    at(lat, lon) {
      const [x, y] = laeaEurope(lat, lon);
      const i = pixel(h, x, y);
      if (i === null) return OFF_MAP;
      const v = b[i];
      if (!v || !h.classes[v]) return OFF_MAP; // the map's gaps: a country it leaves out
      return notRock.has(v) ? NOT_MAPPED : v;
    },
    name: (code) => h.classes[code] ?? ''
  };
}

// ---- 19 ---------------------------------------------------------------------------------------------------------------

type Poly = { box: [number, number, number, number]; starts: number[]; xy: Float64Array };

/** The polygons of a shapefile of polygons in latitude and longitude, from its .shp bytes. */
export function polygonsOf(shp: Buffer): Poly[] {
  if (shp.readInt32BE(0) !== 9994 || shp.readInt32LE(32) !== 5) throw new Error('not a shapefile of polygons');
  const out: Poly[] = [];
  for (let o = 100; o + 8 <= shp.length; ) {
    const bytes = shp.readInt32BE(o + 4) * 2, b = shp.subarray(o + 8, o + 8 + bytes);
    o += 8 + bytes;
    if (bytes < 44 || b.readInt32LE(0) !== 5) continue; // a null shape
    const parts = b.readInt32LE(36), points = b.readInt32LE(40);
    const starts: number[] = [];
    for (let p = 0; p < parts; p++) starts.push(b.readInt32LE(44 + 4 * p));
    starts.push(points);
    const xy = new Float64Array(points * 2);
    for (let i = 0; i < points * 2; i++) xy[i] = b.readDoubleLE(44 + 4 * parts + 8 * i);
    out.push({ box: [b.readDoubleLE(4), b.readDoubleLE(12), b.readDoubleLE(20), b.readDoubleLE(28)], starts, xy });
  }
  return out;
}

/** The even-odd rule over all of a polygon's rings, so a hole is a hole. */
export function insidePoly(p: Poly, lon: number, lat: number): boolean {
  if (lon < p.box[0] || lon > p.box[2] || lat < p.box[1] || lat > p.box[3]) return false;
  let hit = false;
  for (let r = 0; r + 1 < p.starts.length; r++) {
    for (let i = p.starts[r], j = p.starts[r + 1] - 1; i < p.starts[r + 1]; j = i++) {
      const xi = p.xy[2 * i], yi = p.xy[2 * i + 1], xj = p.xy[2 * j], yj = p.xy[2 * j + 1];
      if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit;
    }
  }
  return hit;
}

/**
 * Polygons by one-degree square, so a point tests the few near it. `covers`: what the dataset compiled (the coordinator,
 * 17 December): the countries or source maps its README lists, or, where it names none, the countries holding at least
 * one polygon, said on the data page as our reading. Never the box around the polygons: a country inside it with no
 * source map would read "under 0 of n records", none where nothing was asked (rule 2). Given by the caller.
 */
export function hitMapOf(polys: Poly[], covers: (lat: number, lon: number) => boolean): HitMap {
  const near = new Map<string, Poly[]>();
  for (const p of polys) for (let i = Math.floor(p.box[0]); i <= Math.floor(p.box[2]); i++) for (let j = Math.floor(p.box[1]); j <= Math.floor(p.box[3]); j++) {
    const k = `${i},${j}`;
    (near.get(k) ?? near.set(k, []).get(k)!).push(p);
  }
  return { hit: (lat, lon) => (near.get(`${Math.floor(lon)},${Math.floor(lat)}`) ?? []).some((p) => insidePoly(p, lon, lat)), covers };
}

export function ultramaficMap(zipFile: string, covers: (lat: number, lon: number) => boolean): (HitMap & { label: string; polygons: number }) | null {
  if (!existsSync(zipFile)) return null;
  const z = unzipSync(readFileSync(zipFile), { filter: (f) => /serp_comb_americas\.(shp|prj)$/.test(f.name) });
  const member = (ext: string) => { const k = Object.keys(z).find((x) => x.endsWith(ext)); if (!k) throw new Error(`${zipFile} holds no ${ext}`); return Buffer.from(z[k].buffer, z[k].byteOffset, z[k].byteLength); };
  const prj = strFromU8(member('.prj'));
  if (!/^GEOGCS\["GCS_WGS_1984"/.test(prj)) throw new Error(`the polygons are not in latitude and longitude on WGS 84: ${prj.slice(0, 80)}`);
  const polys = polygonsOf(member('.shp'));
  return { ...hitMapOf(polys, covers), label: `geodatabase_Americas.zip, ${polys.length} polygons`, polygons: polys.length };
}
