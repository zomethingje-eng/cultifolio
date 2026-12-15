/**
 * The trial of round 264's line above the search results (UX-3 round 110, item A; the owner's answer of 14 December
 * 2026: no reorder, the line; "the trial counts how many of the 5,244 searches show the line"). For the English names
 * the sources give the 1,000 species iNaturalist records most in cultivation (the index's `common` and `commons`), and the
 * hand-off's own cases, every search whose answer carries the line (`mostGrownUnder` in src/lib/core/search.ts): the
 * first result, the species the line names, and their counts. The order of the results is not changed and is not
 * compared. Reads the index only, over the whole index as the search ranks it; writes the list for the owner to read.
 *
 * The live search answers a word too common to rank on the fly (a heavy key, src/lib/core/search-files.ts) from the
 * answers the build keeps, and gives no line there: this trial counts every search by the rule, so its count is the
 * most the live search can show.
 *
 *   npx tsx scripts/search-lift-trial.ts [--index static/s/v3/index.json] [--out bulk/search/lift-trial] [--top 1000]
 */
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { prepare, search, mostGrownUnder, GROWN_LINE_RATIO, GROWN_AMONG_NAMES } from '../src/lib/core/search';
import { mostGrownText } from '../src/lib/core/grown-line';

const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const INDEX = arg('--index', 'static/s/v3/index.json');
const OUT = arg('--out', 'bulk/search/lift-trial');
const TOP = Number(arg('--top', '1000'));

type Row = { slug: string; name: string; grown?: number; common?: string; commons?: string[] };
const raw = JSON.parse(readFileSync(INDEX, 'utf8'));
const index: Row[] = Array.isArray(raw) ? raw : (Object.values(raw).find(Array.isArray) as Row[]);
console.log(`search line trial, ${new Date().toISOString()}: read ${INDEX}, ${index.length} species; the line where a species grown ${GROWN_LINE_RATIO} times the first result or more, and ${GROWN_AMONG_NAMES} times or more, carries every word typed in an English name`);
const prepared = prepare(index as never[]);
const top = [...index].filter((r) => (r.grown ?? 0) > 0).sort((a, b) => (b.grown ?? 0) - (a.grown ?? 0)).slice(0, TOP);
const names = new Set<string>();
for (const r of top) for (const n of [r.common, ...(r.commons ?? [])]) if (n && n.trim()) names.add(n.trim());
// The hand-off's own cases, read whatever the list holds
const CASES = ['pothos', 'redwood', 'christmas cactus', 'Pothos chinensis', 'dandelion', 'loquat', 'almond', 'peyote', 'Indian-dope', 'wax begonia', 'tomato', 'basil', 'monstera', 'snake plant', 'lavender', 'apple', 'coffee', 'avocado', 'fiddle leaf fig', 'venus flytrap', 'peace lily', 'spider plant', 'jade plant', 'cannabis', 'aloe vera', 'ginkgo', 'oak', 'mint', 'rose', 'orchid', 'cactus', 'bamboo'];
for (const n of CASES) names.add(n);
const label = (r: Row | undefined) => (r ? `${r.name} (${r.grown ?? 0}${r.common ? ', ' + r.common : ''})` : 'none');
const lines: string[] = [];
const cases: string[] = [];
let asked = 0;
for (const q of names) {
  asked++;
  const ranked = search(prepared as never, q) as unknown as Row[];
  const m = mostGrownUnder(ranked as never[], q) as unknown as Row | null;
  if (m) lines.push([q, label(ranked[0]), label(m), mostGrownText({ slug: m.slug, name: m.name, ...(m.common ? { common: m.common } : {}), grown: m.grown ?? 0 })].join('\t'));
  if (CASES.includes(q)) cases.push(`${q}: first ${label(ranked[0])}; ${m ? `the line: ${label(m)}` : 'no line'}`);
}
mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/line.tsv`, ['search\tfirst result\tthe line names\tthe line', ...lines].join('\n') + '\n');
console.log(`${asked} searches (the English names of the ${top.length} most grown, and the hand-off's ${CASES.length} cases); ${lines.length} show the line`);
for (const l of lines) console.log('  ' + l.split('\t').slice(0, 3).join('  |  '));
console.log('the cases:');
for (const c of cases) console.log('  ' + c);
console.log(`wrote ${OUT}/line.tsv`);
