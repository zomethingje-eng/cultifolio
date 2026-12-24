// Round 391: which built pages read another climate once a weather cell's share of land is counted from the elevation map
// (`$climate/power-land`). Each page's climate is read again from its own records (`r372-points.ts`) by the builder's rule, its spot kept while it
// fits. A page whose weather cells all stand on the same side of both lines as before cannot change and is not read. Writes nothing to a page.
//   node --import tsx scripts/dev/r391-land-moves.ts <points.json> <corpus dir> <climate dir> <out.json> [shard/of]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { LAND_BEST, LAND_MIN, makeClimateProvider } from '../../src/lib/climate/provider';
import { keptSpotOf } from '../../src/lib/climate/kept-spot';
import { powerCell, type PowerSeries } from '../../src/lib/climate/power';
import { decodeCell } from '../../src/lib/climate/grid';
import { meanOfLows, usdaOfMean } from '../../src/lib/dossier/hardiness';
import { fileGridSource } from '../file-grid';
import { landShareOfFile } from '../power-land-file';
import { drawnLandOf } from '../../src/lib/dossier/build';
import { regionTester, SHAPES_FILE, type ShapesFile } from '../../src/lib/dossier/tdwg-shapes';
const [pts, dir, clim, out, shard = '0/1'] = process.argv.slice(2), [me, of] = shard.split('/').map(Number);
const grid = fileGridSource(`${clim}/climate.grid`, `${clim}/climate.json`), share = landShareOfFile(), h = await grid.header();
const old = new Map<string, number>(), side = (x: number) => (x >= LAND_BEST ? 2 : x >= LAND_MIN ? 1 : 0);
/** Whether a weather cell stands on another side of a line by the old sample of 25 grid cells. */
async function crossed(lat: number, lon: number): Promise<boolean> {
  const pc = powerCell(lat, lon);
  if (!old.has(pc.id)) {
    let n = 0;
    for (let k = 0; k < 25; k++) { try { const c = await grid.cell(pc.lat - 0.25 + (Math.floor(k / 5) + 0.5) * 0.1, pc.lon - 0.3125 + ((k % 5) + 0.5) * 0.125); if (c && decodeCell(h, c.buf).elevationM != null) n++; } catch { /* outside the grid: not land */ } }
    old.set(pc.id, n / 25);
  }
  return side(old.get(pc.id)!) !== side(share(lat, lon));
}
const held = new Map<string, PowerSeries | null>(), unread = new Set<string>();
const power = { get: async (id: string) => { let v = held.get(id); if (v === undefined) { const f = `${clim}/power-cache/${id}.json`; v = existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as PowerSeries) : null; if (!v) unread.add(id); } held.delete(id); held.set(id, v); if (held.size > 120) held.delete(held.keys().next().value!); return v; }, set: async () => {} };
const provider = makeClimateProvider({ grid, fetcher: (async () => ({ status: 'skipped', detail: 'nothing is asked' })) as never, powerCache: power as never, ...(process.env.OLD_SHARE ? {} : { landShare: share }) });
const regions = regionTester(JSON.parse(readFileSync(SHAPES_FILE, 'utf8')) as ShapesFile);
const rows: object[] = []; let seen = 0, same = 0, i = -1; const t0 = Date.now();
for (const [key, points] of Object.entries(JSON.parse(readFileSync(pts, 'utf8')) as Record<string, Array<[number, number]>>)) {
  if (++i % of !== me) continue; seen++;
  let any = false; const cells = new Set<string>();
  for (const [la, lo] of points) { const id = powerCell(la, lo).id; if (cells.has(id)) continue; cells.add(id); if (await crossed(la, lo)) { any = true; break; } }
  if (!any) { same++; continue; }
  const d = JSON.parse(readFileSync(`${dir}/${key}.json`, 'utf8')), c = d.climate; if (c?.status !== 'ok' || c.coarse) continue;
  const r = await provider.envelope(points, { ...drawnLandOf(d.distribution?.native ?? [], regions), today: '2026-12-24', keep: keptSpotOf(d) });
  if (r.status !== 'ok') { rows.push({ key, slug: d.slug, left: r.status }); continue; }
  const m = (x: typeof c) => { const l = (x.extremes ?? x.extremesSea)?.lows; return l ? +meanOfLows(l)!.toFixed(2) : null; }, a = m(c), b = m(r);
  rows.push({ key, slug: d.slug, records: r.records === c.records, land: [c.landFraction, r.landFraction], cell: [c.cell, r.cell], moved: r.cell !== c.cell, mean: [a, b], zone: [a, b].map((x) => (x == null ? null : usdaOfMean(x).zone)), low: [(c.extremes ?? c.extremesSea)?.minAbs ?? null, r.extremes?.minAbs ?? null], span: JSON.stringify(r.alike ?? null) !== JSON.stringify(c.alike ?? null) });
}
writeFileSync(out, JSON.stringify(rows)); console.log(`${shard}: ${seen} pages, ${same} with no weather cell over a line, ${rows.length} read; ${unread.size} weather cells not on the PC; ${Math.round((Date.now() - t0) / 1000)} s`);
