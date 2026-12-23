// Round 374: the span of the typical places (`$climate/alike`) for pages already built, by the builder's own rule: each page's
// climate is read again from its own records (`r372-points.ts`) with its spot kept, and only its span is taken, into <out.json>; `r374-span-write.ts` puts it in the pages. A
// page whose spot, records, cells or months do not come out exactly as the page has them is left as it is and listed. Nothing is asked of a source.
//   node --import tsx scripts/dev/r374-span-fill.ts <points.json> <corpus dir> <climate dir> <out.json> [--again]
// --again: takes from <out.json> the pages whose weather cells were all read, and works out the others once more.
// --land=0.8: as if a weather cell of that much land were taken wherever a page has one in reach (the reviewer's reply 91, item 4).
// --moves: only the pages <out.json> found outside their span, into <out>-moves.json, to set one rule beside another.
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import type { SquareLow } from '../../src/lib/climate/alike';
import { makeClimateProvider } from '../../src/lib/climate/provider';
import { keptSpotOf, NEARER_BY_C } from '../../src/lib/climate/kept-spot';
import type { PowerSeries } from '../../src/lib/climate/power';
import { farFromMiddle, outside, spanOf, cardLine } from '../../src/lib/core/alike-words';
import { meanOfLows, usdaOfMean } from '../../src/lib/dossier/hardiness';
import { fileGridSource } from '../file-grid';
import { drawnLandOf } from '../../src/lib/dossier/build';
import { regionTester, SHAPES_FILE, type ShapesFile } from '../../src/lib/dossier/tdwg-shapes';

const [pts, dir, clim, out] = process.argv.slice(2);
const best = Number(process.argv.find((a) => a.startsWith('--land='))?.slice(7) ?? 0);
// The last 300 weather cells are kept in memory: many pages stand in the same ones.
// --lows=a.json,b.json: the cells' lows from `r374-square-lows.ts`; a cell they lack is read whole.
const lows = new Map<string, SquareLow | null>((process.argv.find((a) => a.startsWith('--lows='))?.slice(7).split(',') ?? []).flatMap((f) => Object.entries(JSON.parse(readFileSync(f, 'utf8')) as Record<string, SquareLow | null>)));
const held = new Map<string, PowerSeries | null>();
const power = {
  get: async (id: string) => {
    let v = held.get(id);
    if (v === undefined) { const f = `${clim}/power-cache/${id}.json`; v = existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as PowerSeries) : null; }
    held.delete(id); held.set(id, v); if (held.size > 300) held.delete(held.keys().next().value!);
    return v;
  },
  set: async () => {}
};
const provider = makeClimateProvider({ grid: fileGridSource(`${clim}/climate.grid`, `${clim}/climate.json`), fetcher: (async () => ({ status: 'skipped', detail: 'nothing is asked' })) as never, powerCache: power as never, ...(best ? { landBest: best } : {}), squareLows: lows });
const distanceKm = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => { const r = Math.PI / 180, q = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(q)); };
const regions = regionTester(JSON.parse(readFileSync(SHAPES_FILE, 'utf8')) as ShapesFile);
const was = new Map<string, { alike?: { squares: number; read: number } }>(process.argv.includes('--again') || process.argv.includes('--spot') || process.argv.includes('--moves') ? (JSON.parse(readFileSync(out, 'utf8')) as Array<{ key: string }>).map((r) => [r.key, r] as const) : []);
const rows: object[] = [];
for (const [key, points] of Object.entries(JSON.parse(readFileSync(pts, 'utf8')) as Record<string, Array<[number, number]>>)) {
  const w = was.get(key); if (process.argv.includes('--spot') && (w as { left?: string })?.left !== 'another spot') { if (w) rows.push(w); continue; } if (process.argv.includes('--moves')) { if (!(w as { move?: object })?.move) continue; } else if (w?.alike && w.alike.read === w.alike.squares) { rows.push(w); continue; }
  const f = `${dir}/${key}.json`; if (!existsSync(f)) continue;
  const d = JSON.parse(readFileSync(f, 'utf8')), c = d.climate;
  if (c?.status !== 'ok' || c.coarse || !c.extremes?.lows) continue;
  const r = await provider.envelope(points, { ...drawnLandOf(d.distribution?.native ?? [], regions), today: d.built.slice(0, 10), keep: keptSpotOf(d), asRead: true });
  const same = r.status === 'ok' && r.records === c.records && r.cells === c.cells && JSON.stringify(r.months) === JSON.stringify(c.months);
  // A page read at a cell part sea, with a better one in reach: it moves by the line, not by the middle.
  if (best && r.status === 'ok' && same && r.cell !== c.cell && (c.landFraction ?? 1) < best && (r.landFraction ?? 0) >= best) {
    const from = meanOfLows(c.extremes.lows)!, to = r.extremes?.lows ? meanOfLows(r.extremes.lows)! : null;
    if (to == null) { rows.push({ key, slug: d.slug, left: 'a better cell, not read' }); continue; }
    rows.push({ key, slug: d.slug, built: d.built, cell: r.cell, meanC: +to.toFixed(2), ...(r.alike ? { alike: r.alike } : {}), out: null, span: !!r.alike && !!spanOf(r.alike), move: { by: 'land', land: [c.landFraction, r.landFraction], cell: [c.cell, r.cell], mean: [+from.toFixed(2), +to.toFixed(2)], low: [c.extremes.minAbs, r.extremes!.minAbs], zone: [usdaOfMean(from).zone, usdaOfMean(to).zone], km: Math.round(distanceKm(c.at, r.at)), off: null, out: false } });
    continue;
  }
  if (r.status !== 'ok' || r.cell !== c.cell || !same || !r.alike) { rows.push({ key, slug: d.slug, left: r.status !== 'ok' ? r.status : r.cell !== c.cell ? 'another spot' : !same ? 'other records' : 'no span' }); continue; }
  const meanC = meanOfLows(c.extremes.lows)!;
  rows.push({ key, slug: d.slug, built: d.built, cell: c.cell, meanC: +meanC.toFixed(2), alike: r.alike, line: cardLine(r.alike, 'metric'), out: outside(r.alike, meanC), span: !!spanOf(r.alike) });
  // The reviewer's reply 90: one test for every built page, and the place it chooses afresh by the rule a new page's is.
  if (farFromMiddle(r.alike, meanC)) {
    const a = await provider.envelope(points, { ...drawnLandOf(d.distribution?.native ?? [], regions), today: '2026-12-23' });
    // As `kept-spot.ts` e: a place no nearer the middle by half a degree is no reason to move.
    if (a.status === 'ok' && a.extremes?.lows && Math.abs(meanC - r.alike.mid!) >= Math.abs(meanOfLows(a.extremes.lows)! - r.alike.mid!) + NEARER_BY_C) {
      const to = meanOfLows(a.extremes.lows)!;
      Object.assign(rows.at(-1)!, { move: { cell: [c.cell, a.cell], mean: [+meanC.toFixed(2), +to.toFixed(2)], low: [c.extremes.minAbs, a.extremes.minAbs], zone: [usdaOfMean(meanC).zone, usdaOfMean(to).zone], km: Math.round(distanceKm(c.at, a.at)), at: [c.at, a.at], place: c.place ?? null, out: a.alike ? outside(a.alike, to) : null, off: [Math.abs(meanC - r.alike.mid!), Math.abs(to - (a.alike?.mid ?? to))].map((x) => +x.toFixed(2)) } });
    }
  }
}
writeFileSync(process.argv.includes('--moves') ? out.replace('.json', '-moves.json') : out, JSON.stringify(rows));
