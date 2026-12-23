// Round 374 (the reviewer's reply 90): round 372's column A again, through the builder's own code, with the fifth condition for keeping a
// place. A page begins where the one-time move leaves it; then one record in twenty is left out at random, three times, and it is built
// again with its place to keep. Counted: how often its average coldest night moves by more than 2 °C. Nothing is asked of a source;
// only pages whose weather cells are all on this PC.
//   node --import tsx scripts/dev/r374-steady.ts <points.json> <corpus dir> <climate dir> <out.json> <one page in n>
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { makeClimateProvider } from '../../src/lib/climate/provider';
import { keptSpotOf } from '../../src/lib/climate/kept-spot';
import { farFromMiddle } from '../../src/lib/core/alike-words';
import { meanOfLows } from '../../src/lib/dossier/hardiness';
import { fileGridSource } from '../file-grid';
import { drawnLandOf } from '../../src/lib/dossier/build';
import { regionTester, SHAPES_FILE, type ShapesFile } from '../../src/lib/dossier/tdwg-shapes';

const [pts, dir, clim, out, every] = process.argv.slice(2);
const held = new Map<string, unknown>();
const power = { get: async (id: string) => { let v = held.get(id); if (v === undefined) { const f = `${clim}/power-cache/${id}.json`; v = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null; } held.delete(id); held.set(id, v); if (held.size > 300) held.delete(held.keys().next().value!); return v; }, set: async () => {} };
const provider = makeClimateProvider({ grid: fileGridSource(`${clim}/climate.grid`, `${clim}/climate.json`), fetcher: (async () => ({ status: 'skipped', detail: 'nothing is asked' })) as never, powerCache: power as never });
const regions = regionTester(JSON.parse(readFileSync(SHAPES_FILE, 'utf8')) as ShapesFile);
let seed = 374;
const rand = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rows: object[] = [];
for (const [key, points] of Object.entries(JSON.parse(readFileSync(pts, 'utf8')) as Record<string, Array<[number, number]>>)) {
  if (rand() * Number(every) >= 1 || !existsSync(`${dir}/${key}.json`)) continue;
  const d = JSON.parse(readFileSync(`${dir}/${key}.json`, 'utf8')), land = drawnLandOf(d.distribution?.native ?? [], regions);
  if (d.climate?.status !== 'ok' || d.climate.coarse || !d.climate.extremes?.lows) continue;
  let a = await provider.envelope(points, { ...land, today: '2026-12-23', keep: keptSpotOf(d), asRead: true });
  if (a.status !== 'ok' || !a.extremes?.lows || !a.alike || a.alike.read < a.alike.squares) continue;
  const moved = farFromMiddle(a.alike, meanOfLows(a.extremes.lows)!);
  if (moved) a = await provider.envelope(points, { ...land, today: '2026-12-23' });
  if (a.status !== 'ok' || !a.extremes?.lows) continue;
  const from = meanOfLows(a.extremes.lows)!, by: number[] = [];
  for (let i = 0; i < 3; i++) {
    const b = await provider.envelope(points.filter(() => rand() >= 0.05), { ...land, today: '2027-01-02', keep: { cell: a.cell!, on: '2026-12-23', records: a.records } });
    if (b.status === 'ok' && b.extremes?.lows) by.push(+(meanOfLows(b.extremes.lows)! - from).toFixed(2));
  }
  rows.push({ key, slug: d.slug, moved, squares: a.alike?.squares ?? 0, by });
}
writeFileSync(out, JSON.stringify(rows));
