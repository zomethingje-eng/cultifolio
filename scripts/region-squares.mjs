/**
 * Round 451: which of Kew's regions (TDWG's level 3) a town is in, small enough for the reader's own device to look up, so that a
 * page can say "native to Pennsylvania" with no position sent. From the outlines the builder places records by
 * (scripts/tdwg3-shapes.json: Natural Earth, public domain), drawn on a grid of 0.02 of a degree, about 2 km.
 *
 *   node scripts/region-squares.mjs            writes src/lib/where/region-squares.json
 *
 * One entry a square of a degree that holds land, by its south-west corner: the region's code where there is one, else the square's
 * fifty rows from the north, each its runs ("0:30,1:20" of the codes named first; a row like the one above is ""). Water in such a square is given the nearest
 * region of the square, so a town on a quay is in its own.
 */
import { readFileSync, writeFileSync } from 'node:fs';
const PER = 50, W = 360 * PER, H = 180 * PER, file = JSON.parse(readFileSync('scripts/tdwg3-shapes.json', 'utf8'));
const codes = Object.keys(file.shapes).sort(), grid = new Uint16Array(W * H);
const draw = (polys, id) => {
  for (const rings of polys) {
    const rows = new Map();
    for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [x1, y1] = ring[j].map((v) => v / 1000), [x2, y2] = ring[i].map((v) => v / 1000);
      if (y1 === y2) continue;
      const lo = Math.min(y1, y2), hi = Math.max(y1, y2);
      for (let r = Math.max(0, Math.ceil((90 - hi) * PER - 0.5)); r <= Math.min(H - 1, Math.floor((90 - lo) * PER - 0.5)); r++) {
        const y = 90 - (r + 0.5) / PER;
        if (y < lo || y >= hi) continue;
        (rows.get(r) ?? rows.set(r, []).get(r)).push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
      }
    }
    for (const [r, xs] of rows) {
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let c = Math.ceil((xs[k] + 180) * PER - 0.5); c <= Math.floor((xs[k + 1] + 180) * PER - 0.5); c++) grid[r * W + (((c % W) + W) % W)] = id;
    }
  }
};
codes.forEach((c, i) => draw(file.shapes[c], i + 1));
for (const [c, polys] of Object.entries(file.islands ?? {})) { const i = codes.indexOf(c); if (i >= 0) draw(polys, i + 1); }
const out = {};
for (let lat = 89; lat >= -90; lat--) for (let lon = -180; lon < 180; lon++) {
  const r0 = (89 - lat) * PER, c0 = (lon + 180) * PER, cell = new Uint16Array(PER * PER), seen = new Set();
  for (let r = 0; r < PER; r++) for (let c = 0; c < PER; c++) { const v = grid[(r0 + r) * W + c0 + c]; cell[r * PER + c] = v; if (v) seen.add(v); }
  if (!seen.size) continue;
  const key = `${lat},${lon}`, ids = [...seen].sort((a, b) => a - b);
  if (ids.length === 1) { out[key] = codes[ids[0] - 1]; continue; }
  let edge = []; for (let k = 0; k < cell.length; k++) if (cell[k]) edge.push(k);
  while (edge.length) { const next = []; for (const k of edge) { const r = Math.floor(k / PER), c = k % PER; for (const [a, b] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) if (a >= 0 && a < PER && b >= 0 && b < PER && !cell[a * PER + b]) { cell[a * PER + b] = cell[k]; next.push(a * PER + b); } } edge = next; }
  let above = ''; const rows = [];
  for (let r = 0; r < PER; r++) { const runs = []; for (let c = 0; c < PER;) { const v = cell[r * PER + c]; let n = 1; while (c + n < PER && cell[r * PER + c + n] === v) n++; runs.push(ids.indexOf(v).toString(36) + (n === PER ? '' : n.toString(36))); c += n; } const s = runs.join(','); rows.push(s === above ? '' : s); above = s; }
  out[key] = [ids.map((i) => codes[i - 1]).join(' '), rows.join('/')];
}
const text = JSON.stringify(out); writeFileSync('src/lib/where/region-squares.json', text + '\n');
const many = Object.values(out).filter(Array.isArray).length;
console.log(`${Object.keys(out).length} squares with land, ${many} with more than one region; ${text.length} B`);
