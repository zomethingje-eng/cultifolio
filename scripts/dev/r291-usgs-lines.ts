/**
 * Round 291 (DATA-1's step 0, the part left over: source 17's example lines): the rock mapped under a page's recorded
 * places in the lower 48 states, from the USGS State Geologic Map Compilation's polygons. Read-only: builds no page.
 *
 *   npx tsx scripts/dev/r291-usgs-lines.ts <bulk dir> <out dir with map-points.tsv>
 *
 * The polygons are one shapefile of 948 MB inside USGS_SGMC_Shapefiles.zip. Nothing is unpacked to disk and nothing in
 * the archive is run: the .shp member is inflated as a stream and each polygon is read only where one of the places
 * lies inside its bounding box; the .dbf member is then streamed for the rows of the polygons that were hit. The
 * places (0.05-degree cell centres, latitude and longitude) are projected to the file's own projection, the USGS
 * version of the contiguous Albers equal-area conic on NAD83 (central meridian -96, parallels 29.5 and 45.5, origin
 * 23, metres), by the ellipsoidal formulas (Snyder 1987, 14-1 to 14-12, on GRS 1980). The places are WGS 84; the
 * difference from NAD83 is about a metre and is not corrected.
 *
 * A place is tested by the even-odd rule over all of a polygon's rings, so a hole is a hole. The line counts a rock
 * type by the places on it, by round 277's floor: named at a tenth of the places on the map and at least two, three
 * named, then "and N more"; places in no polygon are "not mapped here". The rock type is the polygon's MAJOR1, the
 * first major lithology the compilation gives its unit.
 *
 * Writes <out>/map-usgs.tsv, in map-egdi.tsv's columns.
 */
import { createReadStream, openSync, readSync, fstatSync, closeSync, readFileSync, writeFileSync } from 'node:fs';
import { createInflateRaw } from 'node:zlib';
import { join } from 'node:path';
// @ts-ignore a plain module with no types of its own
import { members } from './r290-zip-head.mjs';

const [bulk, out] = process.argv.slice(2);
if (!bulk || !out) { console.error('usage: npx tsx scripts/dev/r291-usgs-lines.ts <bulk dir> <out dir with map-points.tsv>'); process.exit(2); }
const ZIP = join(bulk, 'data1', '17-usgs-sgmc-2017', 'USGS_SGMC_Shapefiles.zip');
const n = (x: number) => x.toLocaleString('en-GB');

// ---- The projection -------------------------------------------------------------------------------------------------

const A = 6378137, F = 1 / 298.257222101, E2 = 2 * F - F * F, E = Math.sqrt(E2), RAD = Math.PI / 180;
const q = (phi: number) => { const s = Math.sin(phi); return (1 - E2) * (s / (1 - E2 * s * s) - (1 / (2 * E)) * Math.log((1 - E * s) / (1 + E * s))); };
const m = (phi: number) => Math.cos(phi) / Math.sqrt(1 - E2 * Math.sin(phi) ** 2);
const P1 = 29.5 * RAD, P2 = 45.5 * RAD, P0 = 23 * RAD, L0 = -96 * RAD;
const N = (m(P1) ** 2 - m(P2) ** 2) / (q(P2) - q(P1)), C = m(P1) ** 2 + N * q(P1), RHO0 = (A * Math.sqrt(C - N * q(P0))) / N;
export function albers(lat: number, lon: number): [number, number] {
  const rho = (A * Math.sqrt(C - N * q(lat * RAD))) / N, theta = N * (lon * RAD - L0);
  return [rho * Math.sin(theta), RHO0 - rho * Math.cos(theta)];
}

// ---- The places -----------------------------------------------------------------------------------------------------

type Page = { key: string; page: string; grown: string; places: Array<{ lat: number; lon: number; x: number; y: number; rec: number }> };
const pages: Page[] = [];
for (const l of readFileSync(join(out, 'map-points.tsv'), 'utf8').split('\n').slice(1)) {
  const c = l.split('\t');
  if (c[0] !== 'usgs') continue;
  pages.push({ key: c[1], page: c[2], grown: c[3], places: c[5].split(';').filter(Boolean).map((p) => { const [lat, lon] = p.split(',').map(Number); const [x, y] = albers(lat, lon); return { lat, lon, x, y, rec: 0 }; }) });
}
const all = pages.flatMap((p) => p.places);
// A grid of 50 km squares over the places, so a polygon's box finds the places in it without reading them all.
const CELL = 50_000;
const grid = new Map<string, typeof all>();
for (const p of all) { const k = `${Math.floor(p.x / CELL)},${Math.floor(p.y / CELL)}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(p); }
function inBox(x0: number, y0: number, x1: number, y1: number): typeof all {
  const found: typeof all = [];
  for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) {
    for (const p of grid.get(`${i},${j}`) ?? []) if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1) found.push(p);
  }
  return found;
}
console.log(`usgs: ${pages.length} pages, ${n(all.length)} places`);

// ---- A member of the zip as a stream --------------------------------------------------------------------------------

type Member = { name: string; method: number; csize: number; usize: number; off: number };
const fd = openSync(ZIP, 'r');
const list = members(fd, fstatSync(fd).size) as Member[];
function stream(name: string): { m: Member; s: NodeJS.ReadableStream } {
  const mem = list.find((x) => x.name.endsWith(name));
  if (!mem || mem.method !== 8) throw new Error(`no deflated member ${name} in the archive`);
  const h = Buffer.alloc(30);
  readSync(fd, h, 0, 30, mem.off);
  if (h.readUInt32LE(0) !== 0x04034b50) throw new Error(`${name}: no local header where the directory says`);
  const start = mem.off + 30 + h.readUInt16LE(26) + h.readUInt16LE(28);
  return { m: mem, s: createReadStream(ZIP, { start, end: start + mem.csize - 1 }).pipe(createInflateRaw()) };
}

/** Bytes pulled from a stream in order: `take(n)` gives the next n, `skip(n)` passes over them without keeping them. */
function puller(s: NodeJS.ReadableStream) {
  const it = (s as AsyncIterable<Buffer>)[Symbol.asyncIterator]();
  let cur: Buffer = Buffer.alloc(0), at = 0, done = false;
  async function more(): Promise<boolean> { const r = await it.next(); if (r.done) { done = true; return false; } cur = r.value; at = 0; return true; }
  return {
    async take(len: number): Promise<Buffer | null> {
      if (cur.length - at >= len) { const b = cur.subarray(at, at + len); at += len; return b; }
      const parts: Buffer[] = [cur.subarray(at)];
      let have = cur.length - at;
      while (have < len) { if (!(await more())) return null; const need = Math.min(len - have, cur.length); parts.push(cur.subarray(0, need)); at = need; have += need; }
      return Buffer.concat(parts, len);
    },
    async skip(len: number): Promise<boolean> {
      let left = len - (cur.length - at);
      if (left <= 0) { at += len; return true; }
      while (left > 0) { if (!(await more())) return false; if (cur.length >= left) { at = left; left = 0; } else left -= cur.length; }
      return true;
    },
    get ended() { return done; }
  };
}

// ---- The polygons ---------------------------------------------------------------------------------------------------

const t0 = Date.now();
const shp = stream('SGMC_Geology.shp');
const p = puller(shp.s);
const head = await p.take(100);
if (!head || head.readInt32BE(0) !== 9994 || head.readInt32LE(32) !== 5) throw new Error('SGMC_Geology.shp is not a shapefile of polygons');
let records = 0, tested = 0, hits = 0, twice = 0;
for (;;) {
  const rh = await p.take(8);
  if (!rh) break;
  const rec = rh.readInt32BE(0), bytes = rh.readInt32BE(4) * 2;
  records++;
  const top = await p.take(Math.min(bytes, 44));
  if (!top) throw new Error(`record ${rec}: the file ends inside it`);
  if (bytes < 44 || top.readInt32LE(0) !== 5) { await p.skip(bytes - top.length); continue; } // a null shape
  const found = inBox(top.readDoubleLE(4), top.readDoubleLE(12), top.readDoubleLE(20), top.readDoubleLE(28));
  if (!found.length) { if (!(await p.skip(bytes - 44))) throw new Error(`record ${rec}: the file ends inside it`); continue; }
  const body = await p.take(bytes - 44);
  if (!body) throw new Error(`record ${rec}: the file ends inside it`);
  tested++;
  const parts = top.readInt32LE(36), points = top.readInt32LE(40);
  const starts: number[] = [];
  for (let i = 0; i < parts; i++) starts.push(body.readInt32LE(4 * i));
  starts.push(points);
  const xy = 4 * parts;
  for (const pt of found) {
    let inside = false;
    for (let r = 0; r < parts; r++) {
      for (let i = starts[r], j = starts[r + 1] - 1; i < starts[r + 1]; j = i++) {
        const xi = body.readDoubleLE(xy + 16 * i), yi = body.readDoubleLE(xy + 16 * i + 8), xj = body.readDoubleLE(xy + 16 * j), yj = body.readDoubleLE(xy + 16 * j + 8);
        if (yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi) + xi) inside = !inside;
      }
    }
    if (!inside) continue;
    if (pt.rec) twice++; else { pt.rec = rec; hits++; }
  }
}
console.log(`usgs: ${n(records)} polygons read in ${Math.round((Date.now() - t0) / 1000)} s; ${n(tested)} tested point by point; ${n(hits)} of ${n(all.length)} places inside one${twice ? `; ${n(twice)} places inside a second polygon too (the first is kept)` : ''}`);

// ---- The table's rows for the polygons hit --------------------------------------------------------------------------

const want = new Set(all.filter((x) => x.rec).map((x) => x.rec));
const dbf = stream('SGMC_Geology.dbf');
const d = puller(dbf.s);
const dh = await d.take(32);
if (!dh) throw new Error('SGMC_Geology.dbf is empty');
const rows = dh.readUInt32LE(4), headBytes = dh.readUInt16LE(8), recBytes = dh.readUInt16LE(10);
const fields: Array<{ name: string; at: number; len: number }> = [];
const fh = await d.take(headBytes - 32);
if (!fh) throw new Error('SGMC_Geology.dbf ends inside its header');
for (let o = 0, at = 1; o + 32 <= fh.length && fh[o] !== 0x0d; o += 32) { const len = fh[o + 16]; fields.push({ name: fh.subarray(o, o + 11).toString('latin1').replace(/\0.*$/, ''), at, len }); at += len; }
const fieldOf = (name: string) => { const f = fields.find((x) => x.name === name); if (!f) throw new Error(`SGMC_Geology.dbf has no field ${name}`); return f; };
const F1 = fieldOf('MAJOR1'), FS = fieldOf('STATE'), FG = fieldOf('GENERALIZE');
const unit = new Map<number, { major: string; state: string; general: string }>();
for (let i = 1; i <= rows; i++) {
  if (!want.has(i)) { if (!(await d.skip(recBytes))) throw new Error(`the table ends at row ${i} of ${rows}`); continue; }
  const r = await d.take(recBytes);
  if (!r) throw new Error(`the table ends at row ${i} of ${rows}`);
  const text = (f: { at: number; len: number }) => r.subarray(f.at, f.at + f.len).toString('utf8').trim();
  unit.set(i, { major: text(F1), state: text(FS), general: text(FG) });
}
closeSync(fd);
if (rows !== records) console.log(`usgs: the table has ${n(rows)} rows and the shapes ${n(records)}: NOT the same count`);

// ---- The lines ------------------------------------------------------------------------------------------------------

const FLOOR_SHARE = 0.1, FLOOR_MIN = 2, NAMED = 3;
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const outRows = ['key\tpage\tgrown\tplaces\ton_the_map\ttally\tline'];
const seen = new Map<string, number>(), general = new Map<string, number>();
let withLine = 0;
for (const pg of pages) {
  const tally = new Map<string, number>();
  let off = 0;
  for (const pt of pg.places) {
    const u = pt.rec ? unit.get(pt.rec) : undefined;
    if (!u) { off++; continue; }
    const rock = u.major || '(no major rock type given)';
    tally.set(rock, (tally.get(rock) ?? 0) + 1);
    seen.set(rock, (seen.get(rock) ?? 0) + 1);
    general.set(u.general || '(none)', (general.get(u.general || '(none)') ?? 0) + 1);
  }
  const on = pg.places.length - off;
  const order = [...tally].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  const named = order.filter(([, k]) => k >= FLOOR_MIN && k >= FLOOR_SHARE * on).slice(0, NAMED);
  const more = order.length - named.length;
  let line = '';
  if (on >= 3) {
    line = named.length
      ? `Mapped rock under its places, counted by the ${n(on)} places on the map: ${named.map(([r, k]) => `${lower(r)} (${n(k)})`).join(', ')}${more ? `, and ${more} more` : ''}.${off ? ` ${n(off)} places are not mapped here.` : ''}`
      : `Its ${n(on)} places on the map lie on ${order.length} mapped rock types, none holding a tenth of them.`;
    line += ' USGS State Geologic Map Compilation, version 1.1 (2017), public domain.';
    withLine++;
  }
  outRows.push([pg.key, pg.page, pg.grown, pg.places.length, on, order.map(([r, k]) => `${r} ${k}`).join('; '), line].join('\t'));
}
writeFileSync(join(out, 'map-usgs.tsv'), outRows.join('\n') + '\n');
const top = (mp: Map<string, number>, k: number) => [...mp].sort((a, b) => b[1] - a[1]).slice(0, k).map(([r, c]) => `${r} ${n(c)}`).join('; ');
console.log(`usgs: ${withLine} of ${pages.length} pages get a line; ${seen.size} rock types (MAJOR1) under the places: ${top(seen, 14)}`);
console.log(`usgs: the compilation's generalised class under the same places: ${top(general, 10)}`);
console.log(`usgs: wrote ${join(out, 'map-usgs.tsv')}`);
