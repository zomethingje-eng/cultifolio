// The span line's count (reviewer's reply 83): for every page, the places as typical as the nearest (within 0.5 °C of it, their
// weather cell mostly land), the NASA POWER squares they stand in, and which of those are not on the PC. Nothing is fetched.
//   node --import tsx scripts/dev/r373-fair-squares.ts <points.json> <climate dir> <out.json>
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { makeClimateProvider } from '../../src/lib/climate/provider';
import { powerCell } from '../../src/lib/climate/power';
import { quantile } from '../../src/lib/core/extremes';
import { cellOf, cellCentre } from '../../src/lib/climate/grid';
import { fileGridSource } from '../file-grid';
const [pts, dir, out] = process.argv.slice(2);
const grid = fileGridSource(`${dir}/climate.grid`, `${dir}/climate.json`), h = await grid.header();
const provider = makeClimateProvider({ grid, fetcher: (async () => { throw new Error('nothing is fetched'); }) as never, noExtremes: true });
const colds = new Map<string, number | null>(), lands = new Map<string, number>(), have = new Map<string, boolean>();
async function cold(lat: number, lon: number): Promise<{ id: string; lat: number; lon: number; cold: number } | null> {
  const c = cellOf(h, lat, lon), m = cellCentre(h, c.row, c.col);
  if (!colds.has(c.id)) { const r = await provider.at(m.lat, m.lon); colds.set(c.id, r.status === 'ok' ? Math.min(...r.months.map((x) => x.tmin)) : null); }
  const t = colds.get(c.id)!;
  return t == null ? null : { id: c.id, ...m, cold: t };
}
async function land(lat: number, lon: number): Promise<number> {
  const p = powerCell(lat, lon);
  if (!lands.has(p.id)) { let on = 0; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if (await cold(p.lat - 0.2 + i * 0.1, p.lon - 0.25 + j * 0.125).catch(() => null)) on++; lands.set(p.id, on / 25); }
  return lands.get(p.id)!;
}
const rows: Array<{ key: string; squares: string[]; missing: string[] }> = [];
for (const [key, points] of Object.entries(JSON.parse(readFileSync(pts, 'utf8')) as Record<string, Array<[number, number]>>)) {
  const by = new Map<string, NonNullable<Awaited<ReturnType<typeof cold>>>>();
  for (const [la, lo] of points) { const c = await cold(la, lo); if (c) by.set(c.id, c); }
  let cells = [...by.values()];
  const north = cells.filter((c) => c.lat >= 10).length, south = cells.filter((c) => c.lat <= -10).length;
  if (Math.min(north, south)) cells = cells.filter((c) => (north >= south ? c.lat > -10 : c.lat < 10));
  if (cells.length < 3) continue;
  const m = quantile(cells.map((c) => c.cold).sort((a, b) => a - b), 0.5), d = (c: { cold: number }) => Math.abs(c.cold - m), d0 = Math.min(...cells.map(d));
  const squares = new Set<string>();
  for (const c of cells) if (d(c) <= d0 + 0.5 + 1e-9 && (await land(c.lat, c.lon)) >= 0.5) squares.add(powerCell(c.lat, c.lon).id);
  for (const s of squares) if (!have.has(s)) have.set(s, existsSync(`${dir}/power-cache/${s}.json`));
  rows.push({ key, squares: [...squares], missing: [...squares].filter((s) => !have.get(s)) });
}
writeFileSync(out, JSON.stringify(rows));
console.log(`${rows.length} pages`);
