/**
 * Rounds 165 and 166 (the charts hand-off's 59 and 60): read every page with a climate in the corpus and say
 *  1. how many pages a small chart under "The year at the habitat" held at its fixed span's edge (round 164's SPANS):
 *     a month's median, or its 10th or 90th percentile, beyond the span, for each measure;
 *  2. whether any large chart's band could run past its own scale (the temperature chart's scale is made from the days'
 *     90th and the nights' 10th percentile only);
 *  3. the minimum spans by the hand-off's two rules, from every page whose row is drawn: day length, the 90th percentile
 *     of the line's swing over the year; the other measures, the 75th percentile of the range with the shaded spread.
 * Run from the repo: node --import tsx scripts/dev/r165-scales.ts [corpus dir, default static/s/v3]
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { dayLengths } from '../../src/lib/climate/day-length';

const dir = process.argv[2] ?? 'static/s/v3';
const OLD = { day: [0, 24], rh: [40, 75], vpd: [0, 2], wind: [0, 6], cloud: [0, 100] } as const;
type K = keyof typeof OLD;
const FIELD: Record<Exclude<K, 'day'>, string> = { rh: 'rh', vpd: 'vpdKpa', wind: 'windMs', cloud: 'cloudPct' };
type M = Record<string, number | undefined>;

const ranges: Record<K, number[]> = { day: [], rh: [], vpd: [], wind: [], cloud: [] };
const swings: Record<K, number[]> = { day: [], rh: [], vpd: [], wind: [], cloud: [] };
const heldLine: Record<K, string[]> = { day: [], rh: [], vpd: [], wind: [], cloud: [] };
const heldBand: Record<K, string[]> = { day: [], rh: [], vpd: [], wind: [], cloud: [] };
const anyHeld = new Set<string>();
const tempOut: string[] = [];
let pages = 0, withClimate = 0;

for (const f of readdirSync(dir)) {
  if (!/^k\d+\.json$/.test(f)) continue;
  pages++;
  let d: { key?: string; name?: { scientific?: string }; climate?: { status?: string; months?: M[]; p10?: M[]; p90?: M[]; at?: { lat?: number } } };
  try { d = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch { continue; }
  const c = d.climate;
  if (c?.status !== 'ok' || c.months?.length !== 12 || c.p10?.length !== 12 || c.p90?.length !== 12 || typeof c.at?.lat !== 'number') continue;
  withClimate++;
  const id = `${f.slice(0, -5)} ${d.name?.scientific ?? ''}`;
  // The day length: no band; its line from the typical cell's latitude, as the page draws it.
  const dl = dayLengths(c.at.lat);
  const dlo = Math.min(...dl), dhi = Math.max(...dl);
  swings.day.push(dhi - dlo); ranges.day.push(dhi - dlo);
  for (const k of ['rh', 'vpd', 'wind', 'cloud'] as const) {
    const fld = FIELD[k];
    const v = c.months.map((m) => m[fld]), lo = c.p10.map((m) => m[fld]), hi = c.p90.map((m) => m[fld]);
    if (v.some((x) => typeof x !== 'number')) continue; // the row is not drawn
    const vv = v as number[];
    swings[k].push(Math.max(...vv) - Math.min(...vv));
    const band = lo.every((x) => typeof x === 'number') && hi.every((x) => typeof x === 'number');
    const all = band ? [...vv, ...(lo as number[]), ...(hi as number[])] : vv;
    ranges[k].push(Math.max(...all) - Math.min(...all));
    const [a, b] = OLD[k];
    if (vv.some((x) => x < a || x > b)) { heldLine[k].push(id); anyHeld.add(id); }
    if (band && [...(lo as number[]), ...(hi as number[])].some((x) => x < a || x > b)) { heldBand[k].push(id); anyHeld.add(id); }
  }
  // The temperature chart: is any drawn band outside the scale the page makes (the days' 90th, the nights' 10th)?
  const top = Math.max(...c.p90.map((m) => m.tmax as number)), bot = Math.min(...c.p10.map((m) => m.tmin as number));
  const drawn = [...c.p10.map((m) => m.tmax as number), ...c.p90.map((m) => m.tmin as number), ...c.months.flatMap((m) => [m.tmax as number, m.tmin as number])];
  if (drawn.some((x) => x > top || x < bot)) tempOut.push(id);
}

const q = (xs: number[], p: number) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))]; };
console.log(`read ${pages} pages in ${dir}; ${withClimate} with a climate`);
console.log('\n1. Held at the edge of round 164\'s fixed spans (pages):');
for (const k of ['rh', 'vpd', 'wind', 'cloud'] as const) console.log(`  ${k}: line ${heldLine[k].length}, band ${heldBand[k].length} (of ${ranges[k].length} drawn)`);
console.log(`  any measure: ${anyHeld.size} pages`);
console.log(`  e.g. ${[...anyHeld].slice(0, 5).join('; ')}`);
for (const n of ['Ceropegia sahyadrica', 'Drosera stenopetala', 'Welwitschia mirabilis']) console.log(`  ${n}: ${(['rh', 'vpd', 'wind', 'cloud'] as const).filter((k) => heldLine[k].some((x) => x.endsWith(n)) || heldBand[k].some((x) => x.endsWith(n))).join(', ') || 'none'}`);
console.log(`\n2. Temperature chart, a band past its own scale: ${tempOut.length} pages${tempOut.length ? ` (${tempOut.slice(0, 5).join('; ')})` : ''}`);
console.log('\n3. Spans from every page whose row is drawn:');
for (const k of ['day', 'rh', 'vpd', 'wind', 'cloud'] as const) console.log(`  ${k}: n ${ranges[k].length}; swing p50 ${q(swings[k], 0.5).toFixed(2)} p75 ${q(swings[k], 0.75).toFixed(2)} p90 ${q(swings[k], 0.9).toFixed(2)}; range with band p50 ${q(ranges[k], 0.5).toFixed(2)} p75 ${q(ranges[k], 0.75).toFixed(2)} p90 ${q(ranges[k], 0.9).toFixed(2)}`);
