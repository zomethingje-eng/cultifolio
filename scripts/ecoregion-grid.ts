/**
 * Round 277 (UX-4's round 112): RESOLVE Ecoregions 2017 read onto the climate grid's own cells.
 *
 * The habitat climate counts the distinct 0.05° cells of the packed climate grid that hold an in-range record placed to
 * within 10 km (`$climate/provider`, `envelope`). So that a page's ecoregion counts are in the same unit and sum to the
 * same cells, each cell of that grid is given the ecoregion its centre falls in, by an even-odd scanline fill of each
 * polygon at the cell centres' latitudes. A cell whose centre is in no polygon (a coast's cell, its centre in the sea)
 * takes the ecoregion covering the largest part of it, read at 20 x 20 points (`largestCover`); one no point of which
 * falls in a polygon is 0. "Rock and Ice" is that class's id, which the page counts apart and never as an ecoregion.
 *
 *   npx tsx scripts/ecoregion-grid.ts <dir with Ecoregions2017.shp and .dbf> <out dir>
 *
 * Writes <out>/ecoregions-005.u16 (7200 × 3600 cells, uint16 little-endian, row 0 the northernmost band, as
 * `$climate/grid`; the value is ECO_ID + 1, 0 none) and <out>/ecoregions-005.json (the grid's geometry, the source,
 * and how many cells two polygons both claimed). The names table, src/lib/dossier/ecoregions.json, is written by
 * --names. Reads only the map's files; the map is CC BY 4.0 (Dinerstein et al. 2017).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { largestCover, ROCK_AND_ICE } from '../src/lib/climate/ecoregion-source';

const [src, out] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const namesOnly = process.argv.includes('--names');
if (!src || !out) { console.error('usage: npx tsx scripts/ecoregion-grid.ts <map dir> <out dir> [--names]'); process.exit(2); }

// The DBF: Latin-1, as the map's names show ("Alto Paraná Atlantic forests").
const dbf = readFileSync(join(src, 'Ecoregions2017.dbf'));
const nRec = dbf.readUInt32LE(4), headLen = dbf.readUInt16LE(8), recLen = dbf.readUInt16LE(10);
const fields: Array<{ name: string; len: number }> = [];
for (let o = 32; dbf[o] !== 0x0d; o += 32) fields.push({ name: dbf.toString('latin1', o, o + 11).replace(/\0.*$/, ''), len: dbf[o + 16] });
const recs: Array<Record<string, string>> = [];
for (let i = 0; i < nRec; i++) {
  let o = headLen + i * recLen + 1;
  const r: Record<string, string> = {};
  for (const f of fields) { r[f.name] = dbf.toString('latin1', o, o + f.len).trim(); o += f.len; }
  recs.push(r);
}
const table = recs.map((r) => ({ id: +r.ECO_ID, name: r.ECO_NAME, biome: +r.BIOME_NUM, biomeName: r.BIOME_NAME, realm: r.REALM }));
console.log(`read ${join(src, 'Ecoregions2017.dbf')}: ${table.length} records`);
if (namesOnly) {
  const f = 'src/lib/dossier/ecoregions.json';
  writeFileSync(f, JSON.stringify({ source: 'RESOLVE Ecoregions 2017 (Dinerstein et al. 2017, BioScience 67(6): 534–545, doi:10.1093/biosci/bix014), CC BY 4.0; Ecoregions2017.dbf of Ecoregions2017.zip (md5 5d568e0d7b25602a12bba18baf0b03ba), read 2026-12-15', read: '2026-12-15', ecoregions: [...table].sort((a, b) => a.id - b.id).map((t) => [t.id, t.name, t.biome, t.biomeName]) }, null, 0) + '\n');
  console.log(`wrote ${f}`);
  process.exit(0);
}

const CELL = 0.05, COLS = 7200, ROWS = 3600, NORTH = 90, WEST = -180;
// The coastal pass (the owner's decision of 15 December, row 12): a cell whose centre falls in no polygon takes the
// ecoregion covering the largest part of it, read at SUB x SUB points across the cell (20 x 20, about 280 m apart at the
// equator); it stays outside only where no point of it falls in a polygon.
const SUB = 20;
const grid = new Uint16Array(COLS * ROWS);
let claimedTwice = 0;
const twice = new Map<string, number>();

const shp = readFileSync(join(src, 'Ecoregions2017.shp'));
type Poly = { v: number; xs: Float64Array; ys: Float64Array; parts: number[] };
const polys: Poly[] = [];
{
  let o = 100, k = 0;
  while (o < shp.length) {
    const contentLen = shp.readInt32BE(o + 4) * 2;
    const c = o + 8;
    if (shp.readInt32LE(c) === 5) {
      const numParts = shp.readInt32LE(c + 36), numPoints = shp.readInt32LE(c + 40);
      const parts: number[] = [];
      for (let i = 0; i < numParts; i++) parts.push(shp.readInt32LE(c + 44 + i * 4));
      parts.push(numPoints);
      const pts = c + 44 + numParts * 4;
      const xs = new Float64Array(numPoints), ys = new Float64Array(numPoints);
      for (let i = 0; i < numPoints; i++) { xs[i] = shp.readDoubleLE(pts + i * 16); ys[i] = shp.readDoubleLE(pts + i * 16 + 8); }
      polys.push({ v: table[k].id + 1, xs, ys, parts });
    }
    o = c + contentLen;
    k++;
  }
  if (k !== table.length) throw new Error(`the .shp holds ${k} records and the .dbf ${table.length}`);
}

/**
 * An even-odd scanline fill of one polygon (every ring, holes too) at `per` lines a row: calls `span(row, line, x0, x1)`
 * for each stretch [x0, x1) of the line inside it. Line `s` of row `r` is at latitude NORTH - (r + (s + 0.5) / per) * CELL.
 */
function scan(p: Poly, per: number, span: (row: number, line: number, x0: number, x1: number) => void) {
  const step = CELL / per;
  const lines = new Map<number, number[]>();
  for (let q = 0; q + 1 < p.parts.length; q++) {
    for (let i = p.parts[q]; i < p.parts[q + 1] - 1; i++) {
      const x1 = p.xs[i], y1 = p.ys[i], x2 = p.xs[i + 1], y2 = p.ys[i + 1];
      if (y1 === y2) continue;
      const lo = Math.min(y1, y2), hi = Math.max(y1, y2);
      // Lines whose latitude yc satisfies lo <= yc < hi; yc = NORTH - (L + 0.5) * step.
      const first = Math.max(0, Math.ceil((NORTH - hi) / step - 0.5));
      const last = Math.min(ROWS * per - 1, Math.floor((NORTH - lo) / step - 0.5));
      for (let L = first; L <= last; L++) {
        const yc = NORTH - (L + 0.5) * step;
        if (yc < lo || yc >= hi) continue;
        const x = x1 + ((yc - y1) * (x2 - x1)) / (y2 - y1);
        let xs = lines.get(L);
        if (!xs) lines.set(L, (xs = []));
        xs.push(x);
      }
    }
  }
  for (const [L, xs] of lines) {
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) span(Math.floor(L / per), L % per, xs[i], xs[i + 1]);
  }
}

// The centres: each cell takes the polygon its centre falls in (the first, where two claim it).
for (const p of polys) {
  scan(p, 1, (r, _s, x0, x1) => {
    // Columns whose centre longitude xc satisfies x0 <= xc < x1.
    const cFirst = Math.max(0, Math.ceil((x0 - WEST) / CELL - 0.5));
    const cLast = Math.min(COLS - 1, Math.ceil((x1 - WEST) / CELL - 0.5) - 1);
    for (let col = cFirst; col <= cLast; col++) {
      const at = r * COLS + col;
      if (grid[at] && grid[at] !== p.v) { claimedTwice++; const key = `${grid[at] - 1}/${p.v - 1}`; twice.set(key, (twice.get(key) ?? 0) + 1); continue; }
      grid[at] = p.v;
    }
  });
}
const byCentre = grid.reduce((a, x) => a + (x ? 1 : 0), 0);

// The coastal pass: for each cell still empty, the points of it each polygon holds.
const cover = new Map<number, Map<number, number>>();
const sstep = CELL / SUB;
for (const p of polys) {
  scan(p, SUB, (r, _s, x0, x1) => {
    // Points whose longitude xp = WEST + (P + 0.5) * sstep satisfies x0 <= xp < x1.
    const pFirst = Math.max(0, Math.ceil((x0 - WEST) / sstep - 0.5));
    const pLast = Math.min(COLS * SUB - 1, Math.ceil((x1 - WEST) / sstep - 0.5) - 1);
    if (pLast < pFirst) return;
    for (let col = Math.floor(pFirst / SUB); col <= Math.floor(pLast / SUB); col++) {
      const at = r * COLS + col;
      if (grid[at]) continue;
      const n = Math.min(pLast, col * SUB + SUB - 1) - Math.max(pFirst, col * SUB) + 1;
      let m = cover.get(at);
      if (!m) cover.set(at, (m = new Map()));
      m.set(p.v - 1, (m.get(p.v - 1) ?? 0) + n);
    }
  });
}
let byCover = 0, rockOnly = 0;
for (const [at, m] of cover) {
  const e = largestCover(m);
  if (e == null) continue;
  if (e === ROCK_AND_ICE) rockOnly++;
  grid[at] = e + 1;
  byCover++;
}

const bytes = Buffer.from(grid.buffer);
writeFileSync(join(out, 'ecoregions-005.u16'), bytes);
const filled = grid.reduce((a, x) => a + (x ? 1 : 0), 0);
const meta = {
  v: 1, cell: CELL, cols: COLS, rows: ROWS, north: NORTH, west: WEST, value: 'ECO_ID + 1: the polygon the cell centre falls in, else the one covering the largest part of the cell (read at 20 x 20 points); 0 where no point of the cell is in a polygon',
  source: 'RESOLVE Ecoregions 2017, CC BY 4.0; Ecoregions2017.zip md5 5d568e0d7b25602a12bba18baf0b03ba',
  sha256: createHash('sha256').update(bytes).digest('hex'), cellsFilled: filled, byCentre, byCover, byCoverRockAndIceOnly: rockOnly, sub: SUB, claimedTwice,
  claimedTwiceBy: Object.fromEntries([...twice].sort((a, b) => b[1] - a[1]).slice(0, 50)), built: new Date().toISOString()
};
writeFileSync(join(out, 'ecoregions-005.json'), JSON.stringify(meta, null, 1) + '\n');
console.log(`wrote ${join(out, 'ecoregions-005.u16')}: ${filled} of ${COLS * ROWS} cells in a polygon (${byCentre} by the centre, ${byCover} by the largest part, ${rockOnly} of them Rock and Ice only); ${claimedTwice} cells claimed by a second polygon (kept the first)`);
