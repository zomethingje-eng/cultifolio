// Round 372: the proof, before any builder change, of a steadier way to choose a page's typical spot. Nothing is fetched: it
// reads the points of `r372-points.ts`, the climate grid and the NASA POWER cache; a spot whose POWER square is not in the
// cache is counted, never guessed.
//
// The pages: every page whose average coldest night moved by more than 2 °C in the pass of 22 December 2026 with its records
// within 5% (1,291), and 705 of the pages with records within 5% that moved less. Two ways the records barely change:
//   - `<old points>`: the file before that pass against its file;
//   - `drop`: the new file's records against the same with a random 5% left out (seeded; three draws a page).
//
//   node --import tsx scripts/dev/r372-typical-proof.ts <pages.json> <old points|drop> <new points> <climate dir> <out.json> [--shard i/n]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { makeClimateProvider } from '../../src/lib/climate/provider';
import { powerCell, type PowerSeries } from '../../src/lib/climate/power';
import { yearLows } from '../../src/lib/climate/year-lows';
import { quantile } from '../../src/lib/core/extremes';
import { cellOf, cellCentre } from '../../src/lib/climate/grid';
import { fileGridSource } from '../file-grid';

const [list, oldFile, newFile, climateDir, out] = process.argv.slice(2);
const shardAt = process.argv.indexOf('--shard');
const [shard, shards] = shardAt >= 0 ? process.argv[shardAt + 1].split('/').map(Number) : [0, 1];
type Points = Record<string, Array<[number, number]>>;
const olds = oldFile === 'drop' ? null : (JSON.parse(readFileSync(oldFile, 'utf8')) as Points), news = JSON.parse(readFileSync(newFile, 'utf8')) as Points;
let seed = 372;
const rand = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const grid = fileGridSource(`${climateDir}/climate.grid`, `${climateDir}/climate.json`);
const h = await grid.header();
const provider = makeClimateProvider({ grid, fetcher: (async () => { throw new Error('nothing is fetched'); }) as never, noExtremes: true });

interface Cell { id: string; lat: number; lon: number; n: number; cold: number; warm: number; rain: number; elev?: number; v: number[] }
const land = new Map<string, Cell | null>();
async function cellAt(lat: number, lon: number): Promise<Cell | null> {
  const c = cellOf(h, lat, lon);
  if (land.has(c.id)) return land.get(c.id)!;
  const m = cellCentre(h, c.row, c.col);
  const r = await provider.at(m.lat, m.lon);
  let x: Cell | null = null;
  if (r.status === 'ok') {
    const mo = r.months;
    const elev = /ETOPO 2022, (-?\d+) m/.exec(r.src?.elevation ?? '');
    x = { id: c.id, lat: m.lat, lon: m.lon, n: 0, cold: Math.min(...mo.map((y) => y.tmin)), warm: Math.max(...mo.map((y) => y.tmax)), rain: mo.reduce((a, y) => a + y.precipMm, 0), elev: elev ? Number(elev[1]) : undefined, v: mo.flatMap((y) => [y.tmin, y.tmax]) };
  }
  land.set(c.id, x);
  return x;
}
const fraction = new Map<string, number>();
async function landFraction(lat: number, lon: number): Promise<number> {
  const pc = powerCell(lat, lon);
  if (fraction.has(pc.id)) return fraction.get(pc.id)!;
  let on = 0, n = 0;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { n++; if (await cellAt(pc.lat - 0.2 + i * 0.1, pc.lon - 0.25 + j * 0.125).catch(() => null)) on++; }
  fraction.set(pc.id, on / n);
  return on / n;
}

async function cellsOf(points: Array<[number, number, ...unknown[]]>): Promise<Cell[]> {
  const by = new Map<string, Cell>();
  for (const [lat, lon] of points) {
    const c = await cellAt(lat, lon);
    if (!c) continue;
    const e = by.get(c.id);
    if (e) e.n++; else by.set(c.id, { ...c, n: 1 });
  }
  const all = [...by.values()];
  const north = all.filter((c) => c.lat >= 10).length, south = all.filter((c) => c.lat <= -10).length;
  return Math.min(north, south) ? all.filter((c) => (north >= south ? c.lat > -10 : c.lat < 10)) : all;
}

const med = (xs: number[]) => quantile([...xs].sort((a, b) => a - b), 0.5);
const byId = (a: Cell, b: Cell) => (a.id < b.id ? -1 : 1);
/** The order each rule tries the cells in; the first of twelve whose POWER square is mostly land is taken, as today. */
const RULES: Record<string, (cells: Cell[]) => Cell[]> = {
  /** Today's (round ninety): the coldest month alone, equals within 0.5 °C, the most recorded first. */
  today: (cells) => {
    const m = med(cells.map((c) => c.cold)), d = (c: Cell) => Math.abs(c.cold - m), d0 = Math.min(...cells.map(d));
    const near = cells.filter((c) => d(c) <= d0 + 0.5 + 1e-9).sort((a, b) => b.n - a.n || d(a) - d(b) || byId(a, b));
    return [...near, ...cells.filter((c) => !near.includes(c)).sort((a, b) => d(a) - d(b) || byId(a, b))];
  },
  /** The coldest month and the warmest, each from its own median. */
  year: (cells) => {
    const mc = med(cells.map((c) => c.cold)), mw = med(cells.map((c) => c.warm)), d = (c: Cell) => Math.abs(c.cold - mc) + Math.abs(c.warm - mw);
    return [...cells].sort((a, b) => d(a) - d(b) || byId(a, b));
  },
  /** The whole year: the twelve months' nights and days, each from its own median; the coldest month counted again. */
  months: (cells) => {
    const m = cells[0].v.map((_, i) => med(cells.map((c) => c.v[i]))), mc = med(cells.map((c) => c.cold));
    const d = (c: Cell) => c.v.reduce((a, x, i) => a + Math.abs(x - m[i]), 0) / c.v.length + Math.abs(c.cold - mc);
    return [...cells].sort((a, b) => d(a) - d(b) || byId(a, b));
  },
  /** The whole year and the rain: 0.3 of a doubling of the year's rain counts as one degree. */
  rain: (cells) => {
    const l = (c: Cell) => Math.log2(c.rain + 50);
    const mc = med(cells.map((c) => c.cold)), mw = med(cells.map((c) => c.warm)), mr = med(cells.map(l));
    const d = (c: Cell) => Math.abs(c.cold - mc) + Math.abs(c.warm - mw) + Math.abs(l(c) - mr) / 0.3;
    return [...cells].sort((a, b) => d(a) - d(b) || byId(a, b));
  },
  /** As `rain`, the coldest month counted twice: the headline figure is a cold one. */
  cold2: (cells) => {
    const l = (c: Cell) => Math.log2(c.rain + 50);
    const mc = med(cells.map((c) => c.cold)), mw = med(cells.map((c) => c.warm)), mr = med(cells.map(l));
    const d = (c: Cell) => 2 * Math.abs(c.cold - mc) + Math.abs(c.warm - mw) + Math.abs(l(c) - mr) / 0.3;
    return [...cells].sort((a, b) => d(a) - d(b) || byId(a, b));
  },
  /** As `rain`, by the worst of the three. */
  worst: (cells) => {
    const l = (c: Cell) => Math.log2(c.rain + 50);
    const mc = med(cells.map((c) => c.cold)), mw = med(cells.map((c) => c.warm)), mr = med(cells.map(l));
    const d = (c: Cell) => Math.max(Math.abs(c.cold - mc), Math.abs(c.warm - mw), Math.abs(l(c) - mr) / 0.3);
    return [...cells].sort((a, b) => d(a) - d(b) || byId(a, b));
  },
  /** The cell nearest all the others in those three figures together, no median taken. */
  medoid: (cells) => {
    const l = cells.map((c) => Math.log2(c.rain + 50) / 0.3);
    const d = new Map(cells.map((c, i) => [c, cells.reduce((a, x, j) => a + Math.hypot(c.cold - x.cold, c.warm - x.warm, l[i] - l[j]), 0)]));
    return [...cells].sort((a, b) => d.get(a)! - d.get(b)! || byId(a, b));
  }
};
/**
 * The place a page already names, kept while it still fits: a record still stands in its cell, and by the rule's own
 * measure it is as good as the best place to within the allowance. `null`: choose again.
 */
const KEEPS: Record<string, { from: string; still: (cells: Cell[], c: Cell) => boolean }> = {
  'today, kept within 0.5': { from: 'today', still: (cells, c) => fromMedian(cells, c) <= 0.5 },
  'today, kept within 1': { from: 'today', still: (cells, c) => fromMedian(cells, c) <= 1 },
  'rain, kept within 1': { from: 'rain', still: (cells, c) => fromMedian(cells, c) <= 1 && Math.abs(c.warm - med(cells.map((x) => x.warm))) <= 1.5 },
  'medoid, kept within 5%': { from: 'medoid', still: (cells, c) => { const l = (x: Cell) => Math.log2(x.rain + 50) / 0.3, sum = (y: Cell) => cells.reduce((t, x) => t + Math.hypot(y.cold - x.cold, y.warm - x.warm, l(y) - l(x)), 0); return sum(c) <= 1.05 * Math.min(...cells.map(sum)); } }
};
/**
 * The rule as the reviewer's reply 83 has it: (a) a kept record in the cell, (b) within 1 °C of the best place's distance, (c) the climate's
 * records not up or down by half or more since the place was chosen, (d) its weather cell mostly land and its height within 1,000 m.
 */
async function keptAsAsked(before: Cell[], cells: Cell[], c: Cell): Promise<string> {
  const n = (xs: Cell[]) => xs.reduce((t, x) => t + x.n, 0), was = n(before), now = n(cells);
  if (fromMedian(cells, c) > 1) return 'b';
  if (now >= 1.5 * was || now <= 0.5 * was) return 'c';
  lowAt(c);
  const p = power.get(powerCell(c.lat, c.lon).id);
  if ((await landFraction(c.lat, c.lon)) < 0.5 || (p?.elev != null && c.elev != null && Math.abs(p.elev - c.elev) > 1000)) return 'd';
  return '';
}
/** The figures of every place as typical as the best (within 0.5 °C of it): the reviewer's second question. */
async function fairLows(cells: Cell[]): Promise<{ lows: number[]; places: number }> {
  const near = cells.filter((c) => fromMedian(cells, c) <= 0.5), lows: number[] = [];
  let places = 0;
  for (const c of near) { if ((await landFraction(c.lat, c.lon)) < 0.5) continue; places++; const l = lowAt(c); if (l != null) lows.push(l); }
  return { lows, places };
}
const fromMedian = (cells: Cell[], c: Cell) => { const m = med(cells.map((x) => x.cold)); return Math.abs(c.cold - m) - Math.min(...cells.map((x) => Math.abs(x.cold - m))); };
async function pick(order: Cell[]): Promise<Cell> {
  for (const c of order.slice(0, 12)) if ((await landFraction(c.lat, c.lon)) >= 0.5) return c;
  return order[0];
}

/** The average coldest night of the year at a spot, as the pages give it; null where its POWER square is not in the cache. */
const power = new Map<string, { mean: number; elev?: number } | null>();
const lapse = 6.5 / 1000;
function lowAt(c: Cell): number | null {
  const pc = powerCell(c.lat, c.lon);
  if (!power.has(pc.id)) {
    const f = `${climateDir}/power-cache/${pc.id}.json`;
    if (!existsSync(f)) power.set(pc.id, null);
    else { const ps = JSON.parse(readFileSync(f, 'utf8')) as PowerSeries; const l = yearLows(ps.series); power.set(pc.id, l ? { mean: l.t.filter((x): x is number => x != null).reduce((a, x, _i, t) => a + x / t.length, 0), elev: ps.elevationM } : null); }
  }
  const p = power.get(pc.id);
  return p ? p.mean + (p.elev != null && c.elev != null ? (p.elev - c.elev) * lapse : 0) : null;
}
const km = (a: Cell, b: Cell) => { const r = Math.PI / 180, x = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };

interface Page { key: string; name: string; test: boolean; was: [number, number]; cell: [string, string] }
interface Move { low: [number, number] | null; km: number; warm: number; off: [number, number]; same: boolean }
const pages = (JSON.parse(readFileSync(list, 'utf8')) as Page[]).filter((_, i) => i % shards === shard);
const rows: Array<{ key: string; name: string; test: boolean; cells: number; agree: [boolean, boolean]; moves: Record<string, Move[]>; why: string[]; fair: Array<{ mid: [number, number] | null }>; spread: { places: number; known: number; range: number } }> = [];
for (const e of pages) {
  const b = news[e.key] ?? [];
  seed = 372 + Number(e.key.slice(1));
  const from = olds ? [olds[e.key] ?? []] : [0, 1, 2].map(() => b.filter(() => rand() >= 0.05));
  const q = await cellsOf(b), ps = await Promise.all(from.map(cellsOf));
  if (q.length < 3 || ps.some((p) => p.length < 3)) continue;
  const moves: Record<string, Move[]> = {};
  let agree: [boolean, boolean] = [false, false];
  const mc = med(q.map((c) => c.cold)), mw = med(q.map((c) => c.warm));
  for (const [r, order] of Object.entries(RULES)) {
    const t = await pick(order(q));
    moves[r] = [];
    for (const p of ps) {
      const s = await pick(order(p));
      if (r === 'today') agree = [s.id === e.cell[0], t.id === e.cell[1]];
      const ls = lowAt(s), lt = lowAt(t);
      moves[r].push({ low: ls != null && lt != null ? [ls, lt] : null, km: Math.round(km(s, t)), warm: t.warm - s.warm, off: [t.cold - mc, t.warm - mw], same: s.id === t.id });
    }
  }
  for (const [r, k] of Object.entries(KEEPS)) {
    moves[r] = [];
    for (const p of ps) {
      const s = await pick(RULES[k.from](p)), there = q.find((c) => c.id === s.id);
      const t = there && k.still(q, there) ? there : await pick(RULES[k.from](q));
      const ls = lowAt(s), lt = lowAt(t);
      moves[r].push({ low: ls != null && lt != null ? [ls, lt] : null, km: Math.round(km(s, t)), warm: t.warm - s.warm, off: [t.cold - mc, t.warm - mw], same: s.id === t.id });
    }
  }
  const why: string[] = [], fair: Array<{ mid: [number, number] | null }> = [];
  moves['as asked, (a) to (d)'] = [];
  const fq = await fairLows(q);
  for (const p of ps) {
    const s = await pick(RULES.today(p)), there = q.find((c) => c.id === s.id);
    const w = there ? await keptAsAsked(p, q, there) : 'a', t = there && !w ? there : await pick(RULES.today(q));
    why.push(w);
    const ls = lowAt(s), lt = lowAt(t);
    moves['as asked, (a) to (d)'].push({ low: ls != null && lt != null ? [ls, lt] : null, km: Math.round(km(s, t)), warm: t.warm - s.warm, off: [t.cold - mc, t.warm - mw], same: s.id === t.id });
    const fp = await fairLows(p);
    fair.push({ mid: fp.lows.length && fq.lows.length ? [med(fp.lows), med(fq.lows)] : null });
  }
  // What changing the rule itself would do once, on the same records: today's place against the medoid's.
  { const s = await pick(RULES.today(q)), t = await pick(RULES.medoid(q)), ls = lowAt(s), lt = lowAt(t);
    moves['switched to medoid'] = [{ low: ls != null && lt != null ? [ls, lt] : null, km: Math.round(km(s, t)), warm: t.warm - s.warm, off: [t.cold - mc, t.warm - mw], same: s.id === t.id }]; }
  rows.push({ key: e.key, name: e.name, test: e.test, cells: q.length, agree, moves, why, fair, spread: { places: fq.places, known: fq.lows.length, range: fq.lows.length ? Math.max(...fq.lows) - Math.min(...fq.lows) : 0 } });
}
writeFileSync(out, JSON.stringify(rows));
console.log(`shard ${shard}/${shards}: ${rows.length} of ${pages.length} pages read`);
