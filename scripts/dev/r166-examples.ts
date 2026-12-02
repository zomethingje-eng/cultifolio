/**
 * Round 166: the scale each small chart takes on the pages the hand-off names, how many pages say "wider scale" for each
 * measure, and pages for the tests' edge cases (cloud cover near 0%, day length 0 to 24 h).
 * Run from the repo: node --import tsx scripts/dev/r166-examples.ts [corpus dir]
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { dayLengths } from '../../src/lib/climate/day-length';
import { smallScale, type SmallKey } from '../../src/lib/climate/small-scale';

const dir = process.argv[2] ?? 'static/s/v3';
const F: Record<Exclude<SmallKey, 'day'>, string> = { rh: 'rh', vpd: 'vpdKpa', wind: 'windMs', cloud: 'cloudPct' };
type M = Record<string, number | undefined>;
const wider: Record<SmallKey, number> = { day: 0, rh: 0, vpd: 0, wind: 0, cloud: 0 };
const drawn: Record<SmallKey, number> = { day: 0, rh: 0, vpd: 0, wind: 0, cloud: 0 };
const lowCloud: string[] = [], polar: string[] = [];
const named = new Set(['Ceropegia sahyadrica', 'Drosera stenopetala', 'Welwitschia mirabilis']);
for (const f of readdirSync(dir)) {
  if (!/^k\d+\.json$/.test(f)) continue;
  let d: { slug?: string; name?: { scientific?: string }; climate?: { status?: string; months?: M[]; p10?: M[]; p90?: M[]; at?: { lat?: number } } };
  try { d = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch { continue; }
  const c = d.climate;
  if (c?.status !== 'ok' || c.months?.length !== 12 || c.p10?.length !== 12 || c.p90?.length !== 12 || typeof c.at?.lat !== 'number') continue;
  const out: string[] = [];
  const dl = dayLengths(c.at.lat);
  const sd = smallScale('day', dl);
  drawn.day++; if (sd.wider) wider.day++;
  out.push(`day ${Math.min(...dl).toFixed(1)}-${Math.max(...dl).toFixed(1)} -> ${sd.lo.toFixed(2)}..${sd.hi.toFixed(2)}${sd.wider ? ' wider' : ''}`);
  if (Math.min(...dl) === 0 && Math.max(...dl) === 24 && polar.length < 3) polar.push(`${d.slug}`);
  for (const k of ['rh', 'vpd', 'wind', 'cloud'] as const) {
    const v = c.months.map((m) => m[F[k]]);
    if (v.some((x) => typeof x !== 'number')) continue;
    const all = [...v, ...c.p10.map((m) => m[F[k]]), ...c.p90.map((m) => m[F[k]])];
    const s = smallScale(k, all);
    drawn[k]++; if (s.wider) wider[k]++;
    const nums = all.filter((x): x is number => typeof x === 'number');
    out.push(`${k} ${Math.min(...nums)}-${Math.max(...nums)} (line ${Math.min(...(v as number[]))}-${Math.max(...(v as number[]))}) -> ${s.lo.toFixed(2)}..${s.hi.toFixed(2)}${s.wider ? ' wider' : ''}`);
    if (k === 'cloud' && Math.max(...nums) <= 8 && lowCloud.length < 3) lowCloud.push(`${d.slug} ${Math.min(...nums)}-${Math.max(...nums)}`);
  }
  if (named.has(d.name?.scientific ?? '')) console.log(`${d.slug} (${f}, lat ${c.at.lat}):\n  ${out.join('\n  ')}`);
}
console.log('\n"wider scale" pages by measure:');
for (const k of Object.keys(wider) as SmallKey[]) console.log(`  ${k}: ${wider[k]} of ${drawn[k]} (${((100 * wider[k]) / drawn[k]).toFixed(1)}%)`);
console.log(`cloud cover all within 0 to 8%: ${lowCloud.join('; ') || 'none'}`);
console.log(`day length 0 to 24 h: ${polar.join('; ') || 'none'}`);
