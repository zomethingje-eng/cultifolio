// Round 276 (UX-4's round 111): the trial the owner reads before the page ships. Every page of the index matched to the
// Red List by src/lib/dossier/redlist.ts, from IUCN's answers in <bulk>/redlist/<version>/ and the page table
// <bulk>/ux4/pages.jsonl. Writes <bulk>/ux4/redlist-trial-top300.tsv, redlist-trial-by-name.tsv, redlist-trial-all.tsv and
// prints the counts. Nothing is shown on a page; the files stay in bulk/, out of git.
//   node --import tsx scripts/dev/ux4-redlist-trial.ts <bulk dir> <version>
import { readFileSync, writeFileSync } from 'node:fs';
import { redListIndex, matchRedList, categoryWords, assessedYear, type RedListAssessment, type RedListCategoryRow } from '../../src/lib/dossier/redlist';

const [bulk, version] = process.argv.slice(2);
const dir = `${bulk}/redlist/${version}`;
const xs = readFileSync(`${dir}/plantae.jsonl`, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as RedListAssessment);
const cats = (JSON.parse(readFileSync(`${dir}/categories.json`, 'utf8')) as { red_list_categories: RedListCategoryRow[] }).red_list_categories;
const read = JSON.parse(readFileSync(`${dir}/read.json`, 'utf8')) as { day: string };
const idx = redListIndex(xs);
type Row = { key: string; name: string; grown: number; p627: string | null; kewName: string | null; homo: string[] };
const pages = readFileSync(`${bulk}/ux4/pages.jsonl`, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as Row).sort((a, b) => b.grown - a.grown);

const tally = new Map<string, number>(), tally1000 = new Map<string, number>(), why = new Map<string, number>();
const inc = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
const lines: string[] = [];
const cat = new Map<string, number>();
let noWords = 0, published = 0;
pages.forEach((p, i) => {
  const names = [...new Set([p.name, ...(p.kewName && p.kewName !== p.name ? [p.kewName] : []), ...(p.homo ?? [])])];
  const m = matchRedList({ iucnId: p.p627, names }, idx);
  const kind = m.status === 'taken' ? `taken by ${m.how}` : m.status === 'none' ? 'no global assessment' : 'not taken';
  inc(tally, kind);
  if (i < 1000) inc(tally1000, kind);
  if (m.status === 'not-taken') inc(why, m.why.replace(/\d+/g, 'N').replace(/: .*$/, '').replace(/is of .*, not/, 'is of an infraspecific taxon, not'));
  let words = '', year = '', as = '';
  if (m.status === 'taken') {
    words = categoryWords(m.a.red_list_category_code, cats) ?? '';
    if (!words) noWords++;
    inc(cat, words || `(code ${m.a.red_list_category_code}, no words)`);
    const y = assessedYear(m.a);
    year = y ? `${y.year}${y.from === 'published' ? ' (published)' : ''}` : '';
    if (y?.from === 'published') published++;
    as = m.a.taxon_scientific_name.toLowerCase() !== p.name.toLowerCase() ? m.a.taxon_scientific_name : '';
  }
  lines.push([i + 1, p.name, p.grown, kind, m.status === 'taken' ? (m.how === 'synonym' ? `synonym ${m.via}` : m.how) : '', as, words, year, m.status === 'taken' ? m.a.url : m.status === 'not-taken' ? m.why : ''].join('\t'));
});
const head = 'rank\tpage\tgrown\tresult\tmatched by\tassessed as\tcategory\tyear\tlink or why\n';
writeFileSync(`${bulk}/ux4/redlist-trial-all.tsv`, head + lines.join('\n') + '\n');
writeFileSync(`${bulk}/ux4/redlist-trial-top300.tsv`, head + lines.slice(0, 300).join('\n') + '\n');
writeFileSync(`${bulk}/ux4/redlist-trial-by-name.tsv`, head + lines.slice(0, 1000).filter((l) => /\ttaken by (name|synonym)\t/.test(l)).join('\n') + '\n');
console.log(`Red List ${version}, read ${read.day}: ${xs.length} latest global assessments of Plantae; ${idx.bySis.size} taxa`);
console.log('whole index:', Object.fromEntries(tally));
console.log('1,000 most grown:', Object.fromEntries(tally1000));
console.log('not taken, why:', Object.fromEntries(why));
console.log('categories taken:', Object.fromEntries([...cat].sort((a, b) => b[1] - a[1])));
console.log(`taken with no words for the code: ${noWords}; year from publication (no assessment date): ${published}`);
