// The reviewer's reply 92, 1: do weather cells of 80% land or more read a coast's coldest nights nearer the truth than cells 50 to 80% land?
// Read against NOAA's own coastal stations (GHCN-Daily, public domain; the owner's yes of 23 December 2026). Trial only: no page is written.
//   node --import tsx scripts/dev/r376-stations.ts select  <dir> <climate dir>   lists -> chosen.json, before any station's nights are read
//   node --import tsx scripts/dev/r376-stations.ts power   <dir> <climate dir>   the NASA POWER cells not on the PC, one at a time
//   node --import tsx scripts/dev/r376-stations.ts compare <dir> <climate dir>
// The rule of choice: lows in 20 or more of 1981 to 2024 by NOAA's inventory; the station's own weather cell 50 to 80% land by the site's own
// measure; its longest record per cell; up to 8 a coast. The cell in reach: the nearest of 80% land or more, within 150 km, that holds a grid cell
// whose coldest month's nights are within 2 °C of the station's own, as the page's rule asks. Both are corrected to the station's height.
// A second table, added after the first was read, since Chile, South Africa and Madagascar have no station of 20 full years: 20 years of 250 days
// or more, and all three read on the station's own days alone, so that its gaps are the same gaps in each. It is said apart and never added in.
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileGridSource } from '../file-grid';
import { landShareOfFile } from '../power-land-file';
import { decodeCell } from '../../src/lib/climate/grid';
import { powerCell, fetchPowerSeries, type PowerSeries } from '../../src/lib/climate/power';
import { makeFetcher } from '../../src/lib/dossier/fetch';
const [cmd, dir, clim] = process.argv.slice(2);
const COASTS: Record<string, [number, number, number, number]> = { 'Canaries and Madeira': [27, 33.5, -18.5, -13], Chile: [-56, -17, -76, -68], 'South Africa and Namibia': [-35.5, -17, 11, 33.5], Mediterranean: [30, 46, -6, 37], 'California and Baja': [22, 42, -125, -109], 'Florida and the Gulf': [24, 31, -98, -79.5], Australia: [-44, -10, 112, 154], 'Madagascar and Mascarenes': [-26, -11, 43, 58] };
const PER = 8, REACH_KM = 150;
type Row = { id: string; name: string; coast: string; lat: number; lon: number; el: number; span: number; own: string; ownLand: number; reach?: string; reachLand?: number; km?: number };
const km = (a: number, b: number, c: number, d: number) => { const r = Math.PI / 180, x = (d - b) * r * Math.cos(((a + c) / 2) * r), y = (c - a) * r; return 6371 * Math.hypot(x, y); };
const grid = fileGridSource(`${clim}/climate.grid`, `${clim}/climate.json`), seen = new Map<string, number | null>(), lands = new Map<string, number>();
/** The coldest month's mean night of the grid cell at a point; null over the sea. */
async function cold(lat: number, lon: number): Promise<number | null> {
  const h = await grid.header(); let c; try { c = await grid.cell(lat, lon); } catch { return null; } if (!c) return null;
  if (!seen.has(c.id)) { const v = decodeCell(h, c.buf), t = v.months.map((m) => m.tasmin ?? NaN); seen.set(c.id, v.elevationM != null && t.length === 12 && t.every(Number.isFinite) ? Math.min(...t) : null); }
  return seen.get(c.id)!;
}
const pointsOf = (la0: number, lo0: number) => Array.from({ length: 25 }, (_, k) => [la0 - 0.25 + (Math.floor(k / 5) + 0.5) * 0.1, lo0 - 0.3125 + ((k % 5) + 0.5) * 0.125] as const);
const share = landShareOfFile(); // round 391: the share of the cell itself, where round 376 had a sample's
async function landOf(la: number, lo: number) { return share(la, lo); }
const file = (id: string) => `${clim}/power-cache/${id}.json`, chosen = () => JSON.parse(readFileSync(`${dir}/chosen.json`, 'utf8')) as Row[];

if (cmd === 'select') {
  const years = new Map<string, number>();
  for (const l of readFileSync(`${dir}/lists/ghcnd-inventory.txt`, 'latin1').split('\n')) if (l.slice(31, 35) === 'TMIN') years.set(l.slice(0, 11), Math.min(+l.slice(41, 45), 2024) - Math.max(+l.slice(36, 40), 1981) + 1);
  const by = new Map<string, Row[]>();
  for (const l of readFileSync(`${dir}/lists/ghcnd-stations.txt`, 'latin1').split('\n')) {
    const id = l.slice(0, 11), span = years.get(id) ?? 0; if (span < 20) continue;
    if (process.argv.includes('--held') && !existsSync(`${dir}/stations/${id}.csv.gz`)) continue; // only stations fetched before
    const lat = +l.slice(12, 20), lon = +l.slice(21, 30), el = +l.slice(31, 37), coast = Object.keys(COASTS).find((k) => { const [s, n, w, e] = COASTS[k]; return lat >= s && lat <= n && lon >= w && lon <= e; });
    if (!coast || el < -50) continue;
    by.set(coast, [...(by.get(coast) ?? []), { id, name: l.slice(41, 71).trim(), coast, lat, lon, el, span, own: powerCell(lat, lon).id, ownLand: 0 }]);
  }
  const out: Row[] = [];
  for (const [coast, rows] of by) {
    const used = new Set<string>(); let kept = 0, part = 0;
    for (const r of rows.sort((a, b) => b.span - a.span || (a.id < b.id ? -1 : 1))) {
      const c = powerCell(r.lat, r.lon); if (used.has(c.id)) continue;
      r.ownLand = await landOf(c.lat, c.lon); if (r.ownLand < 0.5 - 1e-9 || r.ownLand >= 0.8 - 1e-9) continue;
      used.add(c.id); part++; if (kept >= PER) continue;
      // The station's own ground: its grid cell, or where that is sea the nearest of the cell's own sampled points on land.
      let own = await cold(r.lat, r.lon);
      if (own == null) for (const [a, b] of [...pointsOf(c.lat, c.lon)].sort((p, q) => km(r.lat, r.lon, ...p) - km(r.lat, r.lon, ...q))) if ((own = await cold(a, b)) != null) break;
      const near = []; for (let i = -3; i <= 3; i++) for (let j = -4; j <= 4; j++) if (i || j) near.push([c.lat + i * 0.5, c.lon + j * 0.625, km(r.lat, r.lon, c.lat + i * 0.5, c.lon + j * 0.625)] as const);
      for (const [la, lo, d] of near.sort((p, q) => p[2] - q[2])) {
        if (d > REACH_KM) break;
        if ((await landOf(la, lo)) < 0.8 - 1e-9) continue;
        let fits = false; for (const [a, b] of pointsOf(la, lo)) { const t = await cold(a, b); if (t != null && Math.abs(t - own!) <= 2) { fits = true; break; } }
        if (fits) { r.reach = powerCell(la, lo).id; r.reachLand = await landOf(la, lo); r.km = Math.round(d); break; }
      }
      if (r.reach) { out.push(r); kept++; }
    }
    console.log(`${coast}: ${rows.length} stations with 20 years, ${part} part-sea weather cells, ${kept} chosen`);
  }
  writeFileSync(`${dir}/chosen.json`, JSON.stringify(out, null, 1));
  const cells = new Set(out.flatMap((r) => [r.own, r.reach!])); console.log(`${out.length} stations; ${cells.size} weather cells, ${[...cells].filter((c) => !existsSync(file(c))).length} not on the PC`);
} else if (cmd === 'power') {
  const f = makeFetcher(), list = [...new Set(chosen().flatMap((r) => [r.own, r.reach!]))].filter((c) => !existsSync(file(c))); let n = 0;
  for (const id of list) { const [a, b] = id.split('_').map(Number), r = await fetchPowerSeries(f, a, b); if (r.status !== 'ok') { console.log(`${id}: ${r.status}; stopped after ${n} of ${list.length}`); process.exit(1); } const t = `${file(id)}.${process.pid}.tmp`; writeFileSync(t, JSON.stringify(r.data)); renameSync(t, file(id)); n++; }
  console.log(`${n} weather cells read, none failed`);
} else {
  const lowsOf = (days: Iterable<[string, number]>) => { const m = new Map<string, [number, number]>(); for (const [d, v] of days) { const y = d.slice(0, 4), h = m.get(y); if (h) { h[0] = Math.min(h[0], v); h[1]++; } else m.set(y, [v, 1]); } return m; };
  const power = (id: string, el: number, on?: Set<string>) => { const p = JSON.parse(readFileSync(file(id), 'utf8')) as PowerSeries, dm = Math.round(el - (p.elevationM ?? el)); return { dm, lows: lowsOf(p.series.dates.map((d, i) => [d, p.series.tmin[i] - dm * 0.0065] as [string, number]).filter(([d]) => !on || on.has(d))) }; };
  const res: Array<Row & { years: number; station: number; ownC: number; reachC: number; dm: [number, number]; gaps?: true }> = [], left: string[] = [];
  for (const r of chosen()) {
    const f = `${dir}/stations/${r.id}.csv.gz`; if (!existsSync(f)) { left.push(`${r.id}: no file`); continue; }
    if (!existsSync(file(r.own)) || !existsSync(file(r.reach!))) { left.push(`${r.id}: a weather cell not read`); continue; }
    const days: Array<[string, number]> = []; for (const l of gunzipSync(readFileSync(f)).toString('latin1').split('\n')) { const x = l.split(','); if (x[2] === 'TMIN' && !x[5] && x[1] >= '19810101' && x[1] < '20250101') days.push([`${x[1].slice(0, 4)}-${x[1].slice(4, 6)}-${x[1].slice(6)}`, +x[3] / 10]); }
    const st = lowsOf(days), at = (n: number) => [...st].filter(([, v]) => v[1] >= n).map(([y]) => y), full = at(347), gaps = full.length < 20, ys = gaps ? at(250) : full; if (ys.length < 20) { left.push(`${r.id}: ${full.length} full years, ${ys.length} of 250 days`); continue; }
    const on = gaps ? new Set(days.map(([d]) => d)) : undefined;
    const a = power(r.own, r.el, on), b = power(r.reach!, r.el, on); if (Math.abs(a.dm) > 1000 || Math.abs(b.dm) > 1000) { left.push(`${r.id}: over 1,000 m from a cell`); continue; }
    const mean = (m: Map<string, [number, number]>) => ys.reduce((s, y) => s + m.get(y)![0], 0) / ys.length;
    res.push({ ...r, years: ys.length, station: +mean(st).toFixed(2), ownC: +mean(a.lows).toFixed(2), reachC: +mean(b.lows).toFixed(2), dm: [a.dm, b.dm], ...(gaps ? { gaps } : {}) });
  }
  writeFileSync(`${dir}/compared.json`, JSON.stringify(res, null, 1));
  const med = (x: number[]) => { const s = [...x].sort((p, q) => p - q); return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : NaN; };
  const line = (n: string, x: typeof res) => { const e = x.map((r) => [r.ownC - r.station, r.reachC - r.station]); console.log(`${n}: ${x.length} stations; the 80% cell nearer at ${e.filter(([p, q]) => Math.abs(q) < Math.abs(p)).length}; missed by, median: part-sea ${med(e.map(([p]) => Math.abs(p))).toFixed(1)}, 80% ${med(e.map(([, q]) => Math.abs(q))).toFixed(1)}; warm (+) or cold (-), median: ${med(e.map(([p]) => p)).toFixed(1)}, ${med(e.map(([, q]) => q)).toFixed(1)}`); };
  for (const r of res) console.log(`${r.gaps ? 'with gaps: ' : ''}${r.coast} | ${r.name} | ${r.el} m | ${r.years} y | station ${r.station} | part-sea ${r.ownC} (${Math.round(r.ownLand * 100)}%, ${r.dm[0]} m) | 80% ${r.reachC} (${Math.round(r.reachLand! * 100)}%, ${r.km} km, ${r.dm[1]} m)`);
  for (const g of [false, true]) { const part = res.filter((r) => !!r.gaps === g); for (const c of Object.keys(COASTS)) { const x = part.filter((r) => r.coast === c); if (x.length) line(`${g ? 'with gaps: ' : ''}${c}`, x); } line(g ? 'With gaps, all' : 'All', part); } console.log('left out:', left.join('; ') || 'none');
}
