/**
 * Round 301: the USGS State Geologic Map Compilation (source 17) as a 250 m raster of its units, in its own projection.
 *
 *   npx tsx scripts/ground/prepare-usgs.ts <USGS_SGMC_Shapefiles.zip> <out dir> [--check]
 *
 * Nothing is unpacked to disk and nothing in the archive is run: the .dbf member is streamed first for each polygon's
 * MAJOR1 (the unit's first major rock type) and GENERALIZE (the compilation's own broader class), then the .shp member
 * is streamed and each polygon drawn by its scanlines (`rasterise.ts`). A pixel's value is 1 + the index of its
 * polygon's (MAJOR1, GENERALIZE) pair in the header's `pairs`; 0 where no polygon lies. A pair whose class or rock type
 * says water is marked `water`, and one with no rock type has `rock: null`: the fill counts both as not mapped. The pairs
 * are listed with their polygon and pixel counts in the run's output, for the record.
 *
 * Writes usgs-250m.u16 (uint16 little-endian, row by row from the north-west) and usgs-250m.json. --check reads the
 * table and the shapes' header only, prints the pairs, and writes nothing.
 */
import { createReadStream, openSync, readSync, fstatSync, closeSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createInflateRaw } from 'node:zlib';
import { basename, join } from 'node:path';
// @ts-ignore a plain module with no types of its own
import { members } from '../dev/r290-zip-head.mjs';
import { fillPolygon, type Grid } from './rasterise';
import type { UsgsHeader } from './maps';

const RES = 250;
const args = process.argv.slice(2);
const [zip, out] = args.filter((a) => !a.startsWith('--'));
const check = args.includes('--check');
if (!zip || !out) { console.error('usage: npx tsx scripts/ground/prepare-usgs.ts <USGS_SGMC_Shapefiles.zip> <out dir> [--check]'); process.exit(2); }
const n = (x: number) => x.toLocaleString('en-GB');

type Member = { name: string; method: number; csize: number; usize: number; off: number };
const fd = openSync(zip, 'r');
const list = members(fd, fstatSync(fd).size) as Member[];
function stream(name: string): NodeJS.ReadableStream {
  const mem = list.find((x) => x.name.endsWith(name));
  if (!mem || mem.method !== 8) throw new Error(`no deflated member ${name} in the archive`);
  const h = Buffer.alloc(30);
  readSync(fd, h, 0, 30, mem.off);
  if (h.readUInt32LE(0) !== 0x04034b50) throw new Error(`${name}: no local header where the directory says`);
  const start = mem.off + 30 + h.readUInt16LE(26) + h.readUInt16LE(28);
  return createReadStream(zip, { start, end: start + mem.csize - 1 }).pipe(createInflateRaw());
}

/** Bytes pulled from a stream in order (round 291's `puller`). */
function puller(s: NodeJS.ReadableStream) {
  const it = (s as AsyncIterable<Buffer>)[Symbol.asyncIterator]();
  let cur: Buffer = Buffer.alloc(0), at = 0;
  async function more(): Promise<boolean> { const r = await it.next(); if (r.done) return false; cur = r.value; at = 0; return true; }
  return {
    async take(len: number): Promise<Buffer | null> {
      if (cur.length - at >= len) { const b = cur.subarray(at, at + len); at += len; return b; }
      const parts: Buffer[] = [cur.subarray(at)];
      let have = cur.length - at;
      while (have < len) { if (!(await more())) return null; const need = Math.min(len - have, cur.length); parts.push(cur.subarray(0, need)); at = need; have += need; }
      return Buffer.concat(parts, len);
    }
  };
}

// ---- The table: each polygon's pair ---------------------------------------------------------------------------------

const t0 = Date.now();
const d = puller(stream('SGMC_Geology.dbf'));
const dh = await d.take(32);
if (!dh) throw new Error('SGMC_Geology.dbf is empty');
const rows = dh.readUInt32LE(4), headBytes = dh.readUInt16LE(8), recBytes = dh.readUInt16LE(10);
const fh = await d.take(headBytes - 32);
if (!fh) throw new Error('SGMC_Geology.dbf ends inside its header');
const fields: Array<{ name: string; at: number; len: number }> = [];
for (let o = 0, at = 1; o + 32 <= fh.length && fh[o] !== 0x0d; o += 32) { const len = fh[o + 16]; fields.push({ name: fh.subarray(o, o + 11).toString('latin1').replace(/\0.*$/, ''), at, len }); at += len; }
const fieldOf = (name: string) => { const f = fields.find((x) => x.name === name); if (!f) throw new Error(`SGMC_Geology.dbf has no field ${name}`); return f; };
const F1 = fieldOf('MAJOR1'), FG = fieldOf('GENERALIZE');
const pairs: UsgsHeader['pairs'] = [];
const pairOf = new Map<string, number>();
const polyPair = new Uint16Array(rows + 1);
const WATER = /\bwater\b/i;
for (let i = 1; i <= rows; i++) {
  const r = await d.take(recBytes);
  if (!r) throw new Error(`the table ends at row ${i} of ${rows}`);
  const text = (f: { at: number; len: number }) => r.subarray(f.at, f.at + f.len).toString('utf8').trim();
  const rock = text(F1) || null, group = text(FG) || null;
  const k = `${rock}\u0000${group}`;
  let p = pairOf.get(k);
  if (p === undefined) {
    p = pairs.length;
    if (p >= 65535) throw new Error('more than 65,534 pairs: not one u16 a pixel');
    pairs.push({ rock, group, water: WATER.test(rock ?? '') || WATER.test(group ?? '') });
    pairOf.set(k, p);
  }
  polyPair[i] = p + 1;
}
console.log(`usgs: ${n(rows)} rows read in ${Math.round((Date.now() - t0) / 1000)} s; ${n(pairs.length)} (rock type, class) pairs`);

// ---- The shapes -----------------------------------------------------------------------------------------------------

const s = puller(stream('SGMC_Geology.shp'));
const head = await s.take(100);
if (!head || head.readInt32BE(0) !== 9994 || head.readInt32LE(32) !== 5) throw new Error('SGMC_Geology.shp is not a shapefile of polygons');
const [bx0, by0, bx1, by1] = [36, 44, 52, 60].map((o) => head.readDoubleLE(o));
const x0 = Math.floor(bx0 / RES) * RES, y0 = Math.ceil(by1 / RES) * RES;
const g: Grid = { cols: Math.ceil((bx1 - x0) / RES), rows: Math.ceil((y0 - by0) / RES), x0, y0, res: RES, px: new Uint16Array(0) };
console.log(`usgs: the shapes cover x ${n(Math.round(bx0))} to ${n(Math.round(bx1))} m, y ${n(Math.round(by0))} to ${n(Math.round(by1))} m: ${n(g.cols)} by ${n(g.rows)} pixels of ${RES} m (${n(g.cols * g.rows * 2)} B)`);
const polys = new Array<number>(pairs.length).fill(0), pixels = new Array<number>(pairs.length).fill(0);
if (!check) {
  g.px = new Uint16Array(g.cols * g.rows);
  let rec = 0;
  for (;;) {
    const rh = await s.take(8);
    if (!rh) break;
    rec = rh.readInt32BE(0);
    const bytes = rh.readInt32BE(4) * 2;
    const b = await s.take(bytes);
    if (!b) throw new Error(`record ${rec}: the file ends inside it`);
    if (bytes < 44 || b.readInt32LE(0) !== 5) continue; // a null shape
    if (rec > rows) throw new Error(`record ${rec}: past the table's ${rows} rows`);
    const parts = b.readInt32LE(36), points = b.readInt32LE(40);
    const starts: number[] = [];
    for (let p = 0; p < parts; p++) starts.push(b.readInt32LE(44 + 4 * p));
    const xy = new Float64Array(points * 2);
    for (let i = 0; i < points * 2; i++) xy[i] = b.readDoubleLE(44 + 4 * parts + 8 * i);
    const v = polyPair[rec];
    polys[v - 1]++;
    pixels[v - 1] += fillPolygon(g, starts, xy, v);
    if (rec % 50_000 === 0) console.log(`usgs: ${n(rec)} polygons drawn, ${Math.round((Date.now() - t0) / 1000)} s`);
  }
  if (rec !== rows) console.log(`usgs: the shapes end at record ${n(rec)}, the table has ${n(rows)}: NOT the same count`);
}
closeSync(fd);

// ---- The record -----------------------------------------------------------------------------------------------------

const order = pairs.map((p, i) => ({ ...p, polys: polys[i], pixels: pixels[i] })).sort((a, b) => b.pixels - a.pixels || b.polys - a.polys);
for (const p of order.slice(0, check ? order.length : 60)) console.log(`  ${String(p.rock)} | ${String(p.group)}${p.water ? ' | water' : ''}${check ? '' : ` | ${n(p.polys)} polygons, ${n(p.pixels)} px`}`);
if (check) process.exit(0);
const sha = createHash('sha256');
for await (const b of createReadStream(zip)) sha.update(b as Buffer);
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'usgs-250m.u16'), Buffer.from(g.px.buffer, g.px.byteOffset, g.px.byteLength));
const h: UsgsHeader = { v: 1, cols: g.cols, rows: g.rows, x0: g.x0, y0: g.y0, res: RES, built: new Date().toISOString(), source: { file: basename(zip), sha256: sha.digest('hex') }, pairs };
writeFileSync(join(out, 'usgs-250m.json'), JSON.stringify(h));
const set = pixels.reduce((a, b) => a + b, 0);
console.log(`usgs: written in ${Math.round((Date.now() - t0) / 1000)} s; ${n(set)} of ${n(g.cols * g.rows)} pixels under a polygon; sha256 ${h.source.sha256}`);
