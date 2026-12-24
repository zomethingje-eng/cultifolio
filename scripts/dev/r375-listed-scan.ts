// Round 375: every page of a plant CITES lists in Appendix I or II, as `asServed` gives it, searched for a place finer than 0.1 degree: any of
// the page's exact figures in any number or text. Prints field names and counts, never a coordinate or a name. Nothing is written.
//   node --import tsx scripts/dev/r375-listed-scan.ts <corpus dir> <i/n>
import { readFileSync } from 'node:fs';
import { asServed, roundedFor } from '../../src/lib/core/cites-points';
const [dir, shard] = process.argv.slice(2), [i, n] = shard.split('/').map(Number);
const ix = JSON.parse(readFileSync(`${dir}/index.json`, 'utf8')), rows = (Array.isArray(ix) ? ix : (Object.values(ix).find(Array.isArray) as any[])) as Array<{ key: string }>;
const decimals = (x: number) => (String(x).split('.')[1] ?? '').length;
const out: Record<string, number> = {}, add = (k: string) => (out[k] = (out[k] ?? 0) + 1);
for (let k = i; k < rows.length; k += n) {
  let d: any; try { d = JSON.parse(readFileSync(`${dir}/${rows[k].key}.json`, 'utf8')); } catch { add('unread'); continue; }
  add('pages');
  const photos = (d.photos ?? []) as Array<{ place?: string }>; if (photos.some((p) => p.place)) add('pages with a photograph\'s words of place, stored');
  const s: any = asServed(d); if (JSON.stringify(s.photos ?? []).includes('"place"')) add('FOUND photos.place');
  if (!roundedFor(d.cites)) continue;
  add('listed');
  if (d.centroid && (d.occurrences?.open ?? []).some((p: unknown[]) => p[0] === d.centroid.lat && p[1] === d.centroid.lon)) add('listed, marker one open record');
  // Exact figures of three decimals and more: a shorter one is met by chance in a temperature.
  const exact = new Set<string>(); for (const p of [...(d.occurrences?.open ?? []), ...(d.climate?.edge ?? []), d.centroid && [d.centroid.lat, d.centroid.lon], d.climate?.at && [d.climate.at.lat, d.climate.at.lon]].filter(Boolean) as number[][]) for (const x of p.slice(0, 2)) if (typeof x === 'number' && decimals(x) >= 3) exact.add(String(Math.abs(x)));
  const seen = new Set<string>();
  const walk = (o: unknown, p: string): void => {
    if (typeof o === 'number') { if (exact.has(String(Math.abs(o)))) seen.add(`number ${p}`); }
    else if (typeof o === 'string') { for (const m of o.match(/\d+\.\d{3,}/g) ?? []) if (exact.has(m)) seen.add(`text ${p}`); }
    else if (Array.isArray(o)) o.forEach((x) => walk(x, `${p}[]`));
    else if (o && typeof o === 'object') for (const [a, b] of Object.entries(o)) walk(b, `${p}.${a}`);
  };
  walk(s, ''); for (const x of seen) add(`FOUND ${x}`);
  for (const [a, b] of [['centroid', s.centroid], ['climate.at', s.climate?.at]] as const) if (b && (decimals(b.lat) > 1 || decimals(b.lon) > 1)) add(`FOUND fine ${a}`);
}
console.log(JSON.stringify(out));
