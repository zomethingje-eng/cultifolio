// Round 441: `r414-gauges.ts` for the high plain over Chile's border (`climate.gauges` with `gaugePlain`), on pages already built, by the builder's
// own reading with the ecoregion map. Only pages the strip alone does not mark are touched. Names and counts only; no position is printed. A page whose
// records, cells or months do not come out as the page has them is left and named. Nothing is asked of a source. Without --write it only counts.
//   node --max-old-space-size=9000 --import tsx scripts/dev/r441-plain.ts <corpus dir> <points.json> <climate dir> <ecoregions dir> <out.json> [--write] [--also=<key>,...]
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import { fileEcoregionSource } from '../../src/lib/climate/ecoregion-file';
import { makeClimateProvider } from '../../src/lib/climate/provider';
import { keptSpotOf } from '../../src/lib/climate/kept-spot';
import { drawnLandOf, gaugeLandOf } from '../../src/lib/dossier/build';
import { regionTester, SHAPES_FILE, type ShapesFile } from '../../src/lib/dossier/tdwg-shapes';
import { fileGridSource } from '../file-grid';

const write = process.argv.includes('--write'), [dir, list, clim, ecoDir, out] = process.argv.slice(2).filter((a) => !a.startsWith('--')), also = new Set(process.argv.find((a) => a.startsWith('--also='))?.slice(7).split(','));
const regions = regionTester(JSON.parse(readFileSync(SHAPES_FILE, 'utf8')) as ShapesFile);
const read = async (id: string) => { const f = `${clim}/power-cache/${id}.json`; return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null; };
const ecoregions = fileEcoregionSource(ecoDir);
if (!ecoregions) throw new Error(`no ecoregion map in ${ecoDir}`);
const provider = makeClimateProvider({ ecoregions, grid: fileGridSource(`${clim}/climate.grid`, `${clim}/climate.json`), fetcher: (async () => ({ status: 'skipped', detail: 'nothing is asked' })) as never, powerCache: { get: read, set: async () => {} } as never });
const pages = JSON.parse(readFileSync(list, 'utf8')) as Record<string, Array<[number, number]>>;
const rows: Array<{ key: string; name: string; cells: number; same: boolean; g: 'high' | null; had: string | null; strip: string | null; rain: number }> = [], n = { read: 0, written: 0, already: 0 };
for (const [key, points] of Object.entries(pages)) {
  if (!points.length || !existsSync(`${dir}/${key}.json`)) continue;
  const f = `${dir}/${key}.json`, d = JSON.parse(readFileSync(f, 'utf8')), c = d.climate;
  if (c?.status !== 'ok' || c.coarse) continue;
  n.read++;
  const r = await provider.envelope(points, { ...drawnLandOf(d.distribution?.native ?? [], regions), ...gaugeLandOf(regions), today: d.built.slice(0, 10), keep: keptSpotOf(d), asRead: true });
  if (r.status !== 'ok') { rows.push({ key, name: d.name.scientific, cells: 0, same: false, g: null, had: null, strip: null, rain: 0 }); continue; }
  const same = r.records === c.records && r.cells === c.cells && JSON.stringify(r.months) === JSON.stringify(c.months);
  rows.push({ key, name: d.name.scientific, cells: r.cells, same, g: r.gaugePlain ? 'high' : null, had: c.gauges ?? null, strip: r.gauges && !r.gaugePlain ? 'high' : null, rain: Math.round(c.annualRain?.p50 ?? 0) });
  if (!r.gaugePlain || !(same || also.has(key))) continue;
  if (c.gauges === r.gauges && c.gaugePlain) { n.already++; continue; }
  n.written++;
  if (!write) continue;
  c.gauges = r.gauges;
  c.gaugePlain = true;
  const tmp = `${f}.${process.pid}.tmp`; writeFileSync(tmp, JSON.stringify(d)); renameSync(tmp, f);
}
writeFileSync(out, JSON.stringify(rows));
{ const x = rows.filter((r) => r.g); console.log('on the plain', x.length, x.map((r) => `${r.name} (${r.cells} cells, ${r.rain} mm${r.same ? '' : ', not as the page has it'})`).sort().join('; ')); console.log('the strip marks otherwise than the page', rows.filter((r) => !r.g && r.strip !== r.had).map((r) => r.name).join('; ') || 'none'); }
console.log('not as the page has it:', rows.filter((r) => !r.same).length, rows.filter((r) => !r.same && r.g).map((r) => `${r.name} (${r.g})`).join('; ') || 'none of them marked');
console.log(write ? 'written' : 'counted only', JSON.stringify(n));
