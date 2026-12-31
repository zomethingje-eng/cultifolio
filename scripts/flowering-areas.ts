/**
 * Round 451: GBIF's download of flowering observations by area, turned once into counts by Kew's region, which the index step reads
 * (src/lib/dossier/flowering-regions.ts says the rule the page lists by).
 *
 *   node --import tsx scripts/flowering-areas.ts bulk/flowering-2026-12-31
 *
 * The download (scripts/bulk-fetch's credentials; its request is request.json in that folder) is iNaturalist's research-grade observations
 * marked "flowers", counted by taxon, month, country and GADM's first-level area, with each group's mean position rounded to a degree's
 * hundredth. An area is given the region of Kew's that most of its observations' mean points fall in, by the builder's own outlines; a row
 * with no area, or whose area has no point on land, is left out and counted. What is written holds the taxon's keys, the region, the month
 * and the count, and no position: <folder>/regions.tsv, with regions.json beside it (the download's key and DOI, and what was left out).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { regionTester, SHAPES_FILE } from '../src/lib/dossier/tdwg-shapes';
import type { FloweringRow, FloweringTable } from '../src/lib/dossier/flowering-gbif';

export interface AreaRow { taxon: string; accepted: string; species: string; month: number; area: string; lat: number; lon: number; n: number }
/** Each area's region: the one most of its observations' points fall in; an area with no point in a region has none. */
export function areaRegions(rows: Iterable<AreaRow>, landOf: (lat: number, lon: number) => string | undefined): Map<string, string> {
  const votes = new Map<string, Map<string, number>>();
  for (const r of rows) {
    if (!r.area) continue;
    const code = landOf(r.lat, r.lon), v = votes.get(r.area) ?? votes.set(r.area, new Map()).get(r.area)!;
    if (code) v.set(code, (v.get(code) ?? 0) + r.n);
  }
  return new Map([...votes].flatMap(([a, v]) => { const top = [...v].sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1))[0]; return top ? [[a, top[0]] as const] : []; }));
}

/** The counted file as the index step reads it: the newest dated folder of bulk's that holds one, or null. */
export function loadFloweringRegions(bulk: string, folders: readonly string[] = ['flowering-2026-12-31']): { table: Pick<FloweringTable, 'rows' | 'byKey'> & FloweringTable; dl: { doi: string; made: string } } | null {
  const dir = [...folders].reverse().map((f) => join(bulk, f)).find((d) => existsSync(join(d, 'regions.tsv')) && existsSync(join(d, 'regions.json')));
  if (!dir) return null;
  const dl = JSON.parse(readFileSync(join(dir, 'regions.json'), 'utf8')) as { doi: string; made: string };
  const rows: FloweringRow[] = [], byKey = new Map<number, number[]>();
  for (const line of readFileSync(join(dir, 'regions.tsv'), 'utf8').split('\n')) {
    if (!line) continue;
    const [taxon, accepted, species, region, month, n] = line.split('\t');
    const r: FloweringRow = { taxon: Number(taxon) || undefined, accepted: Number(accepted) || undefined, species: Number(species) || undefined, region, month: Number(month), n: Number(n) };
    const i = rows.push(r) - 1;
    for (const k of new Set([r.taxon, r.accepted, r.species])) if (k) { const l = byKey.get(k); if (l) l.push(i); else byKey.set(k, [i]); }
  }
  const observations = rows.reduce((a, r) => a + r.n, 0);
  return { table: { rows, byKey, read: { lines: rows.length, rows: rows.length, observations, notFlowers: 0, noMonth: 0, noKey: 0, bad: 0 } }, dl };
}

function main(dir: string): void {
  const t0 = Date.now(), n = (x: number) => x.toLocaleString('en-GB');
  const key = readFileSync(join(dir, 'key.txt'), 'utf8').trim();
  const about = JSON.parse(readFileSync(join(dir, 'about.json'), 'utf8')) as { doi: string; made: string };
  const tar = process.platform === 'win32' ? 'C:/Windows/System32/tar.exe' : 'bsdtar';
  const lines = execFileSync(tar, ['-xOf', join(dir, 'flower.zip')], { maxBuffer: 1.5e9 }).toString('utf8').split('\n');
  const col = Object.fromEntries(lines[0].trim().split('\t').map((h, i) => [h, i]));
  for (const need of ['taxonkey', 'acceptedtaxonkey', 'specieskey', 'month', 'level1gid', 'lat', 'lon', 'n']) if (!(need in col)) throw new Error(`the download has no column "${need}"`);
  const rows: AreaRow[] = lines.slice(1).filter(Boolean).map((l) => { const f = l.trimEnd().split('\t'), g = f[col.level1gid]; return { taxon: f[col.taxonkey], accepted: f[col.acceptedtaxonkey], species: f[col.specieskey], month: Number(f[col.month]), area: g === 'null' || g === '\\N' ? '' : g, lat: Number(f[col.lat]), lon: Number(f[col.lon]), n: Number(f[col.n]) }; });
  const tester = regionTester(JSON.parse(readFileSync(SHAPES_FILE, 'utf8'))), memo = new Map<string, string | undefined>();
  const landOf = (lat: number, lon: number) => { const k = `${lat},${lon}`; if (!memo.has(k)) memo.set(k, tester.landOf(lat, lon)[0]); return memo.get(k); };
  const area = areaRegions(rows, landOf), sums = new Map<string, number>();
  let all = 0, noArea = 0, noLand = 0, noMonth = 0;
  for (const r of rows) {
    all += r.n;
    const region = area.get(r.area);
    if (!r.area) { noArea += r.n; continue; }
    if (!region) { noLand += r.n; continue; }
    if (!(r.month >= 1 && r.month <= 12)) { noMonth += r.n; continue; }
    const k = [r.taxon, r.accepted, r.species, region, r.month].join('\t');
    sums.set(k, (sums.get(k) ?? 0) + r.n);
  }
  writeFileSync(join(dir, 'regions.tsv'), [...sums].map(([k, c]) => `${k}\t${c}`).sort().join('\n') + '\n');
  writeFileSync(join(dir, 'regions.json'), JSON.stringify({ key, ...about, observations: all, areas: area.size, noArea, noLand, noMonth }, null, 1) + '\n');
  console.log(`flowering-areas: ${n(all)} observations in ${n(rows.length)} rows; ${n(area.size)} areas in a region of Kew's; left out: ${n(noArea)} with no area, ${n(noLand)} in an area with no point on land, ${n(noMonth)} with no month; ${n(sums.size)} rows written (${Math.round((Date.now() - t0) / 1000)} s)`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv[2]);
