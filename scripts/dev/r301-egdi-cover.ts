/**
 * Round 301b (the reviewer's reply 29, d): which TDWG level-3 regions EGDI's surface lithology of Europe holds. Its
 * Zenodo record names no country but Turkey, so the list is our reading of the map: each region whose box meets the
 * map's, sampled at 0.1°, its points inside the region's shape (no buffer) read on the prepared raster. A region is held
 * where at least half its points lie on a mapped unit (a rock type, or water or ice the map draws), and listed as partly
 * held where some do. Read-only: it writes scripts/ground/egdi-cover.txt and nothing else.
 *
 *   npx tsx scripts/dev/r301-egdi-cover.ts <bulk>/data1/18-egdi-lithology/prepared
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { egdiMap } from '../ground/maps';
import { OFF_MAP } from '../../src/lib/dossier/ground';
import { regionTester, SHAPES_FILE, type ShapesFile } from '../../src/lib/dossier/tdwg-shapes';
import { regionOf } from '../../src/lib/browse/tdwg';

const map = egdiMap(process.argv[2]);
if (!map) throw new Error('no prepared EGDI map in ' + process.argv[2]);
const file = JSON.parse(readFileSync(SHAPES_FILE, 'utf8')) as ShapesFile & { shapes: Record<string, number[][][][]> };
const regions = regionTester(file, 0);
const STEP = 0.1;
const out: string[] = [];
for (const [code, polys] of Object.entries(file.shapes)) {
  let w = 180, e = -180, s = 90, n = -90;
  for (const poly of polys) for (const ring of poly) for (const [x, y] of ring) { w = Math.min(w, x / 1000); e = Math.max(e, x / 1000); s = Math.min(s, y / 1000); n = Math.max(n, y / 1000); }
  if (e < -32 || w > 46 || n < 26 || s > 72) continue; // the map's box, with a margin
  let pts = 0, on = 0;
  for (let lat = Math.ceil(s / STEP) * STEP; lat <= n; lat += STEP) for (let lon = Math.ceil(w / STEP) * STEP; lon <= e; lon += STEP) {
    if (!regions.inRegion(lat, lon, code)) continue;
    pts++;
    if (map.at(lat, lon) !== OFF_MAP) on++;
  }
  if (!pts || !on) continue;
  out.push([code, regionOf(code)?.name ?? '?', (on / pts).toFixed(3), String(pts), on / pts >= 0.5 ? 'held' : 'partly'].join('\t'));
}
out.sort((a, b) => a.localeCompare(b));
writeFileSync('scripts/ground/egdi-cover.txt', `# Round 301b: the TDWG level-3 regions EGDI's map holds (scripts/dev/r301-egdi-cover.ts, ${map.label}); code, name, share of the region's points at 0.1° on a mapped unit, points, held (half or more) or partly.\n${out.join('\n')}\n`);
console.log(out.filter((l) => l.endsWith('held')).length, 'held,', out.filter((l) => l.endsWith('partly')).length, 'partly');
