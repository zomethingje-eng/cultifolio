// Round 414: what the rain gauges of northern Chile say of pages already built (`climate.gauges`), by the builder's own reading: each page's
// climate is read again from its own records' points (`r372-points.ts`) with its spot kept, and only that field is taken, with its `gaugeGap`. Names and counts
// only; no position is printed. A page whose records, cells or months do not come out as the page has them is left and named. Nothing is
// asked of a source. Without --write it only counts; a second run writes nothing. --also=<key> takes a page whose records differ, for a reason its record gives.
//   node --max-old-space-size=9000 --import tsx scripts/dev/r414-gauges.ts <corpus dir> <points.json> <climate dir> <out.json> [--write]
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import { STRIP_SOUTH } from '../../src/lib/climate/rain-gauges';
import { makeClimateProvider } from '../../src/lib/climate/provider';
import { keptSpotOf } from '../../src/lib/climate/kept-spot';
import { drawnLandOf, gaugeLandOf } from '../../src/lib/dossier/build';
import { regionTester, SHAPES_FILE, type ShapesFile } from '../../src/lib/dossier/tdwg-shapes';
import { fileGridSource } from '../file-grid';

const write = process.argv.includes('--write'), [dir, list, clim, out] = process.argv.slice(2).filter((a) => !a.startsWith('--')), also = new Set(process.argv.find((a) => a.startsWith('--also='))?.slice(7).split(','));
const regions = regionTester(JSON.parse(readFileSync(SHAPES_FILE, 'utf8')) as ShapesFile);
const read = async (id: string) => { const f = `${clim}/power-cache/${id}.json`; return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null; };
const provider = makeClimateProvider({ grid: fileGridSource(`${clim}/climate.grid`, `${clim}/climate.json`), fetcher: (async () => ({ status: 'skipped', detail: 'nothing is asked' })) as never, powerCache: { get: read, set: async () => {} } as never });
const pages = JSON.parse(readFileSync(list, 'utf8')) as Record<string, Array<[number, number]>>;
const rows: Array<{ key: string; name: string; cells: number; same: boolean; g: 'high' | null; gap: number; rain: number }> = [], n = { read: 0, written: 0, already: 0 };
for (const [key, points] of Object.entries(pages)) {
  const near = points.filter(([a, b]) => a <= -17 && a >= -STRIP_SOUTH - 0.05 && b > -72 && b < -66);
  if (!near.length || !existsSync(`${dir}/${key}.json`)) continue;
  const f = `${dir}/${key}.json`, d = JSON.parse(readFileSync(f, 'utf8')), c = d.climate;
  if (c?.status !== 'ok' || c.coarse) continue;
  n.read++;
  const r = await provider.envelope(points, { ...drawnLandOf(d.distribution?.native ?? [], regions), ...gaugeLandOf(regions), today: d.built.slice(0, 10), keep: keptSpotOf(d), asRead: true });
  if (r.status !== 'ok') { rows.push({ key, name: d.name.scientific, cells: 0, same: false, g: null, gap: 0, rain: 0 }); continue; }
  const same = r.records === c.records && r.cells === c.cells && JSON.stringify(r.months) === JSON.stringify(c.months);
  rows.push({ key, name: d.name.scientific, cells: r.cells, same, g: r.gauges ?? null, gap: r.gaugeGap ?? 0, rain: Math.round(c.annualRain?.p50 ?? 0) });
  if (!r.gauges || !(same || also.has(key))) continue;
  if (c.gauges === r.gauges && c.gaugeGap === r.gaugeGap) { n.already++; continue; }
  n.written++;
  if (!write) continue;
  c.gauges = r.gauges;
  if (r.gaugeGap) c.gaugeGap = r.gaugeGap; else delete c.gaugeGap;
  const tmp = `${f}.${process.pid}.tmp`; writeFileSync(tmp, JSON.stringify(d)); renameSync(tmp, f);
}
writeFileSync(out, JSON.stringify(rows));
{ const x = rows.filter((r) => r.g); console.log('high', x.length, x.map((r) => r.name).sort().join('; ')); const y = x.filter((r) => r.gap); console.log('on the gap', y.length, y.map((r) => `${r.name} ${r.gap} of ${r.cells}`).sort().join('; ')); }
console.log('not as the page has it:', rows.filter((r) => !r.same).length, rows.filter((r) => !r.same && r.g).map((r) => `${r.name} (${r.g})`).join('; ') || 'none of them marked');
console.log(write ? 'written' : 'counted only', JSON.stringify(n));
