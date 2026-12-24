// Round 391: the names left out of the most recorded species' records (scripts/most-recorded.json, `unplaced`), each read again
// as an autonym now is: which are the page's plant. Prints; with --write takes those out of the list, and drops `out` where what
// is left is no more than a twentieth of the page's records (`names18.json`: each page's counts by name, as round 382 took them).
//   node --import tsx scripts/dev/r391-names-in.ts <names18.json> <bulk dir> [--write]
import { readFileSync, writeFileSync } from 'node:fs';
import { scan } from '../kew-names-load';
import { loadBackbone } from '../backbone-load';
import { KewNamesIndex, words } from '../../src/lib/dossier/kew-names';
import { kewReading } from '../../src/lib/dossier/extra-keys';
type Page = { slug: string; gk: number; entry: string; same: number; lacks: number; other: number; left: number; lk: Array<{ k: number; n: number; label: string }> };
const [file, bulk] = process.argv.slice(2), pages = new Map((JSON.parse(readFileSync(file, 'utf8')) as Page[]).map((p) => [p.gk, p]));
const path = 'scripts/most-recorded.json', m = JSON.parse(readFileSync(path, 'utf8')), un = m.sample.unplaced as Record<string, { keys: number[]; out?: boolean }>;
const names = new Set<string>();
for (const p of pages.values()) for (const l of p.lk) { names.add(words(l.label.replace(/\s+[A-ZÁ(].*$/, ''))); names.add(l.label.split(/\s+/).slice(0, 2).join(' ').toLowerCase()); names.add(l.label.split(/\s+/).slice(0, 2).join(' ')); }
const idx = new KewNamesIndex(); let rows = 0;
await scan(`${bulk}/wcvp_names.csv`, (r) => names.has(words(r.name)), (r) => { idx.add({ ...r }); rows++; });
const bb = (await loadBackbone(`${bulk}/backbone/simple.txt.gz`, names))!;
console.log(names.size, 'names,', rows, "of Kew's rows");
for (const [k, u] of Object.entries(un)) {
  const p = pages.get(Number(k))!, stays: number[] = [];
  for (const key of u.keys) {
    const l = p.lk.find((x) => x.k === key), us = bb.usage(key), r = us ? kewReading(us, idx, (x) => bb.usage(x)) : null;
    const of = new Set((r?.rows ?? []).map((x) => (x as { accepted?: string; id: string }).accepted || (x as { id: string }).id)), is = of.size === 1 && of.has(p.entry);
    console.log(p.slug, l?.label, l?.n, us ? '' : 'no usage', r ? ('why' in r ? r.why : `${r.how}: ${[...of]} against ${p.entry}`) : '', is ? 'THE PLANT' : 'stays');
    if (!is) stays.push(key);
  }
  const n = p.lk.filter((x) => stays.includes(x.k)).reduce((t, x) => t + x.n, 0), all = p.same + p.lacks + p.other, share = all ? n / all : 0;
  console.log('  ', p.slug, 'left', n, 'of', all, (100 * share).toFixed(1) + '%', u.out ? 'was out' : '', u.out && share <= 0.05 ? 'NO LONGER OUT' : '');
  if (stays.length) { const was = u.out; un[k] = { keys: stays, ...(was && share > 0.05 ? { out: true } : {}) }; } else delete un[k];
}
if (process.argv.includes('--write')) { writeFileSync(path, readFileSync(path, 'utf8').replace(/"unplaced":\s*\{[\s\S]*?\}\s*\}/, `"unplaced": ${JSON.stringify(un)}}`)); JSON.parse(readFileSync(path, 'utf8')); console.log('written'); }
