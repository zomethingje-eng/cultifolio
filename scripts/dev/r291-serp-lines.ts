/**
 * Round 291 (DATA-1's step 0, source 19, counted once its file was there): the ultramafic (serpentine) polygons of the
 * Americas under the recorded places of real pages. Read-only: builds no page and asks nothing of the internet.
 *
 *   npx tsx scripts/dev/r291-serp-lines.ts <bulk dir> <index.json> <corpus dir> <out dir> [--pages 400]
 *
 * The archive (geodatabase_Americas.zip, 1.3 MB) is read in memory, its .shp, .dbf and .prj members only; nothing is
 * unpacked to disk and nothing in it is run. The polygons are in latitude and longitude on WGS 84, as the places are.
 *
 * What it reports:
 *  - the file: polygons by the source's own GeogUnit, and their sizes beside the size of a place. A place is a cell
 *    of the climate grid (0.05 degrees, about 5.5 km at the equator) holding a wild record, read at its centre;
 *  - the reach: pages Kew gives as native in Northern or Southern America (its continents 7 and 8);
 *  - example lines from two sets of pages, by their open-licence records' cells: the most grown pages native to the
 *    Americas only, and the most grown pages native to California alone or to Cuba alone (endemics of two places the
 *    file maps closely: the United States holds 1,190 of its 1,617 polygons and Cuba 497,858 ha; the script prints the
 *    file's own count by unit);
 *  - for each page, the places whose centre lies in a polygon (even-odd over all rings, so a hole is a hole), and the
 *    places whose cell touches a polygon's bounding box (an upper bound for "the cell holds mapped ultramafic rock").
 *
 * Writes <out>/map-serp.tsv.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { unzipSync, strFromU8 } from 'fflate';
import { loadPlaces, siteOf, type Entry } from './r290-data1-lib';

const args = process.argv.slice(2).filter((a: string, i: number, all: string[]) => !a.startsWith('--') && !(i > 0 && all[i - 1].startsWith('--')));
const [bulk, indexFile, corpus, out] = args;
if (!bulk || !indexFile || !corpus || !out) { console.error('usage: npx tsx scripts/dev/r291-serp-lines.ts <bulk dir> <index.json> <corpus dir> <out dir> [--pages 400]'); process.exit(2); }
const PAGES = Number(process.argv[process.argv.indexOf('--pages') + 1]) || 400;
const n = (x: number) => x.toLocaleString('en-GB');
const CELL = 0.05;

// ---- The polygons ---------------------------------------------------------------------------------------------------

const z = unzipSync(readFileSync(join(bulk, 'data1', '19-ultramafic-americas', 'geodatabase_Americas.zip')), { filter: (f) => /serp_comb_americas\.(shp|dbf|prj)$/.test(f.name) });
const member = (ext: string) => { const k = Object.keys(z).find((x) => x.endsWith(ext)); if (!k) throw new Error(`the archive holds no ${ext}`); return Buffer.from(z[k].buffer, z[k].byteOffset, z[k].byteLength); };
const prj = strFromU8(member('.prj'));
if (!/^GEOGCS\["GCS_WGS_1984"/.test(prj)) throw new Error(`the polygons are not in latitude and longitude on WGS 84: ${prj.slice(0, 80)}`);
const shp = member('.shp'), dbf = member('.dbf');
if (shp.readInt32BE(0) !== 9994 || shp.readInt32LE(32) !== 5) throw new Error('serp_comb_americas.shp is not a shapefile of polygons');

type Poly = { rec: number; box: [number, number, number, number]; starts: number[]; xy: Buffer; unit: string; lithology: string; source: string; ha: number };
const polys: Poly[] = [];
const rows = dbf.readUInt32LE(4), headBytes = dbf.readUInt16LE(8), recBytes = dbf.readUInt16LE(10);
const fields: Array<{ name: string; at: number; len: number }> = [];
for (let o = 32, at = 1; o + 32 <= headBytes && dbf[o] !== 0x0d; o += 32) { const len = dbf[o + 16]; fields.push({ name: dbf.subarray(o, o + 11).toString('latin1').replace(/\0.*$/, ''), at, len }); at += len; }
const field = (name: string) => { const f = fields.find((x) => x.name === name); if (!f) throw new Error(`the table has no field ${name}`); return f; };
const FU = field('GeogUnit'), FL = field('Lithology'), FS = field('Source'), FA = field('Area_ha');
const cellOf = (i: number, f: { at: number; len: number }) => dbf.subarray(headBytes + i * recBytes + f.at, headBytes + i * recBytes + f.at + f.len).toString('utf8').trim();
for (let o = 100, i = 0; o + 8 <= shp.length; i++) {
  const rec = shp.readInt32BE(o), bytes = shp.readInt32BE(o + 4) * 2, b = shp.subarray(o + 8, o + 8 + bytes);
  o += 8 + bytes;
  if (bytes < 44 || b.readInt32LE(0) !== 5) continue; // a null shape
  const parts = b.readInt32LE(36), points = b.readInt32LE(40);
  const starts: number[] = [];
  for (let p = 0; p < parts; p++) starts.push(b.readInt32LE(44 + 4 * p));
  starts.push(points);
  polys.push({ rec, box: [b.readDoubleLE(4), b.readDoubleLE(12), b.readDoubleLE(20), b.readDoubleLE(28)], starts, xy: b.subarray(44 + 4 * parts), unit: cellOf(i, FU), lithology: cellOf(i, FL), source: String(Number(cellOf(i, FS))), ha: Number(cellOf(i, FA)) });
}
if (polys.length !== rows) console.log(`serp: the table has ${n(rows)} rows and the shapes ${n(polys.length)}: NOT the same count`);
const byUnit = new Map<string, { k: number; ha: number }>();
for (const p of polys) { const u = byUnit.get(p.unit) ?? { k: 0, ha: 0 }; u.k++; u.ha += p.ha; byUnit.set(p.unit, u); }
const areas = polys.map((p) => p.ha).sort((a, b) => a - b);
const pct = (q: number) => areas[Math.min(areas.length - 1, Math.floor(q * areas.length))];
// A cell of 0.05 degrees at latitude 40 is about 5.6 km by 4.3 km: 2,370 hectares; at the equator 3,090.
const CELL_HA = 2370;
console.log(`serp: ${n(polys.length)} polygons, ${n(Math.round(areas.reduce((a, b) => a + b, 0)))} ha in all; by the file's GeogUnit: ${[...byUnit].sort((a, b) => b[1].ha - a[1].ha).map(([u, v]) => `${u} ${n(v.k)} (${n(Math.round(v.ha))} ha)`).join(', ')}`);
console.log(`serp: a polygon's area: median ${n(Math.round(pct(0.5)))} ha, a tenth under ${n(Math.round(pct(0.1)))} ha, a tenth over ${n(Math.round(pct(0.9)))} ha; ${n(areas.filter((a) => a < CELL_HA).length)} of ${n(areas.length)} are smaller than one place's cell at latitude 40 (${n(CELL_HA)} ha)`);

function inside(p: Poly, lon: number, lat: number): boolean {
  let hit = false;
  for (let r = 0; r + 1 < p.starts.length; r++) {
    for (let i = p.starts[r], j = p.starts[r + 1] - 1; i < p.starts[r + 1]; j = i++) {
      const xi = p.xy.readDoubleLE(16 * i), yi = p.xy.readDoubleLE(16 * i + 8), xj = p.xy.readDoubleLE(16 * j), yj = p.xy.readDoubleLE(16 * j + 8);
      if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit;
    }
  }
  return hit;
}
// The polygons by one-degree square, so a place finds the few near it.
const near = new Map<string, Poly[]>();
for (const p of polys) for (let i = Math.floor(p.box[0] - CELL); i <= Math.floor(p.box[2] + CELL); i++) for (let j = Math.floor(p.box[1] - CELL); j <= Math.floor(p.box[3] + CELL); j++) { const k = `${i},${j}`; (near.get(k) ?? near.set(k, []).get(k)!).push(p); }

// ---- The pages ------------------------------------------------------------------------------------------------------

const index = JSON.parse(readFileSync(indexFile, 'utf8')) as Entry[];
const site = siteOf(index);
const places = await loadPlaces(bulk, new Set(index.filter((e) => e.key.startsWith('k')).map((e) => e.key.slice(1))));
const nat = (e: Entry) => places.get(e.key.slice(1));
const AMERICAS = new Set(['7', '8']);
const any = index.filter((e) => [...(nat(e)?.continents ?? [])].some((c) => AMERICAS.has(c)));
const only = any.filter((e) => [...nat(e)!.continents].every((c) => AMERICAS.has(c)));
const alone = (area: string) => index.filter((e) => { const p = nat(e); return !!p && p.native.size === 1 && p.native.has(area); });
const cal = alone('CAL'), cub = alone('CUB');
console.log(`serp: reach by Kew's native range: ${n(any.length)} pages native in Northern or Southern America (${n(only.length)} native nowhere else); of the 1,000 most grown ${n(any.filter((e) => site.top.has(e.key)).length)}; by group ${site.groups.map((g) => `${g.label} ${n(any.filter((e) => g.keys.has(e.key)).length)}`).join(', ')}`);
console.log(`serp: pages native to California alone ${n(cal.length)}, to Cuba alone ${n(cub.length)}`);

const byGrown = (xs: Entry[]) => [...xs].sort((a, b) => (site.rank.get(a.key) ?? 1e9) - (site.rank.get(b.key) ?? 1e9) || (a.name < b.name ? -1 : 1));
const sets: Array<[string, Entry[], number]> = [['americas', byGrown(only), PAGES], ['california', byGrown(cal), Math.round(PAGES / 2)], ['cuba', byGrown(cub), Math.round(PAGES / 2)]];
const outRows = ['set\tkey\tpage\tgrown\tplaces\tcentre_in_a_polygon\tcell_touches_a_box\tunits\tlithology\tline'];
const done = new Set<string>();
for (const [set, cands, want] of sets) {
  let taken = 0, read = 0, withCentre = 0, withFloor = 0, withTouch = 0, allPlaces = 0, allCentre = 0;
  const examples: string[] = [];
  for (const e of cands) {
    if (taken >= want || read >= want * 5) break;
    if (done.has(e.key)) continue;
    read++;
    let d: { occurrences?: { open?: Array<[number, number, ...unknown[]]> } };
    try { d = JSON.parse(readFileSync(join(corpus, `${e.key}.json`), 'utf8')); } catch { continue; }
    const cells = new Map<string, [number, number]>();
    for (const p of d.occurrences?.open ?? []) { const row = Math.floor((90 - p[0]) / CELL), c = Math.floor((p[1] + 180) / CELL); cells.set(`${row}:${c}`, [90 - (row + 0.5) * CELL, -180 + (c + 0.5) * CELL]); }
    if (cells.size < 3) continue;
    taken++;
    done.add(e.key);
    let centre = 0, touch = 0;
    const units = new Map<string, number>(), lith = new Map<string, number>();
    for (const [lat, lon] of cells.values()) {
      const c = near.get(`${Math.floor(lon)},${Math.floor(lat)}`) ?? [];
      const hit = c.find((p) => lon >= p.box[0] && lon <= p.box[2] && lat >= p.box[1] && lat <= p.box[3] && inside(p, lon, lat));
      if (hit) { centre++; units.set(hit.unit, (units.get(hit.unit) ?? 0) + 1); lith.set(hit.lithology, (lith.get(hit.lithology) ?? 0) + 1); }
      if (hit || c.some((p) => lon + CELL / 2 >= p.box[0] && lon - CELL / 2 <= p.box[2] && lat + CELL / 2 >= p.box[1] && lat - CELL / 2 <= p.box[3])) touch++;
    }
    allPlaces += cells.size; allCentre += centre;
    if (centre) withCentre++;
    if (touch) withTouch++;
    // Round 277's floor: named at a tenth of the places and at least two.
    const floor = centre >= 2 && centre >= 0.1 * cells.size;
    if (floor) withFloor++;
    const line = floor ? `Mapped rock under its places: ultramafic rock (serpentine) under ${n(centre)} of its ${n(cells.size)} places. Geodatabase of ultramafic soils of the Americas, Dryad, version 3 (2024), CC0.` : '';
    if (centre && examples.length < 12) examples.push(`${e.name} ${centre} of ${cells.size}`);
    outRows.push([set, e.key, e.name, e.grown ?? '', cells.size, centre, touch, [...units].map(([u, k]) => `${u} ${k}`).join('; '), [...lith].map(([u, k]) => `${u} ${k}`).join('; '), line].join('\t'));
  }
  console.log(`serp: ${set}: ${n(taken)} pages with three places or more (from ${n(read)} dossiers read), ${n(allPlaces)} places; ${n(withCentre)} pages hold a place whose centre is in a polygon (${n(allCentre)} places); ${n(withFloor)} reach the floor and would carry a line; ${n(withTouch)} hold a place whose cell touches a polygon's box. ${examples.length ? `First: ${examples.join('; ')}.` : ''}`);
}
writeFileSync(join(out, 'map-serp.tsv'), outRows.join('\n') + '\n');
console.log(`serp: wrote ${join(out, 'map-serp.tsv')}`);
