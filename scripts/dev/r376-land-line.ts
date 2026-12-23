// The reviewer's reply 91, item 4: pages whose cold figures come from a weather cell 50 to 80% land. How many have a cell of 80% or
// more in reach under the present rule, what it reads instead, and how many would have none. Nothing is asked of a source or written to a page.
//   node --import tsx scripts/dev/r376-land-line.ts <points.json> <corpus dir> <climate dir> <out.json> [line]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { makeClimateProvider } from '../../src/lib/climate/provider';
import type { PowerSeries } from '../../src/lib/climate/power';
import { meanOfLows, usdaOfMean } from '../../src/lib/dossier/hardiness';
import { fileGridSource } from '../file-grid';
import { drawnLandOf } from '../../src/lib/dossier/build';
import { regionTester, SHAPES_FILE, type ShapesFile } from '../../src/lib/dossier/tdwg-shapes';
const [pts, dir, clim, out, line = '0.8'] = process.argv.slice(2), landMin = Number(line);
const held = new Map<string, PowerSeries | null>();
const power = { get: async (id: string) => { let v = held.get(id); if (v === undefined) { const f = `${clim}/power-cache/${id}.json`; v = existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as PowerSeries) : null; } held.delete(id); held.set(id, v); if (held.size > 300) held.delete(held.keys().next().value!); return v; }, set: async () => {} };
const provider = makeClimateProvider({ grid: fileGridSource(`${clim}/climate.grid`, `${clim}/climate.json`), fetcher: (async () => ({ status: 'skipped', detail: 'nothing is asked' })) as never, powerCache: power as never, landMin });
const regions = regionTester(JSON.parse(readFileSync(SHAPES_FILE, 'utf8')) as ShapesFile);
const rows: object[] = [];
for (const [key, points] of Object.entries(JSON.parse(readFileSync(pts, 'utf8')) as Record<string, Array<[number, number]>>)) {
  const f = `${dir}/${key}.json`; if (!existsSync(f)) continue;
  const d = JSON.parse(readFileSync(f, 'utf8')), c = d.climate;
  if (c?.status !== 'ok' || c.coarse || c.landFraction == null) continue;
  const row: Record<string, unknown> = { key, land: c.landFraction }; rows.push(row);
  if (c.landFraction < 0.5 || c.landFraction >= landMin || !c.extremes?.lows) continue;
  const mean = meanOfLows(c.extremes.lows)!; Object.assign(row, { slug: d.slug, mean: +mean.toFixed(2), abs: c.extremes.minAbs, zone: usdaOfMean(mean).zone });
  if (!points.length) { row.left = 'no points on the PC'; continue; }
  const r = await provider.envelope(points, { ...drawnLandOf(d.distribution?.native ?? [], regions), today: '2026-12-23' });
  if (r.status !== 'ok') { row.left = r.status; continue; }
  if ((r.landFraction ?? 0) < landMin) { row.none = true; continue; }
  const to = r.extremes?.lows ? meanOfLows(r.extremes.lows)! : null;
  row.to = { land: r.landFraction, ...(to == null ? { unread: true } : { mean: +to.toFixed(2), abs: r.extremes!.minAbs, zone: usdaOfMean(to).zone }) };
}
writeFileSync(out, JSON.stringify(rows));
