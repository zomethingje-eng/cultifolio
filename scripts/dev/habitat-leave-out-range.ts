/**
 * Round 347, step 2 of the coordinator's choice (c): the taken records of habitat-leave-out-count.ts, each tested for each
 * of its pages as the build reads a record (round 300's pilot's order: no point, a botanic garden, herbarium or zoo within
 * 1 km, a dataset's default point, the page's native range), and each page's share of the records it reads, its
 * denominator from its own dossier (`occurrences.admitted`, the in-range records counted by why each is in range).
 *
 *   npx tsx scripts/dev/habitat-leave-out-range.ts --out <dir> [--tags dwca,sql] [--pages static/s/v3]
 *
 * Reads <out>/taken-<tag>.tsv; writes <out>/rows-range.tsv and <out>/pages-range.tsv. Reads only; fetches nothing.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { rangeTest } from '../../src/lib/dossier/build';
import { regionTester, SHAPES_FILE, type ShapesFile } from '../../src/lib/dossier/tdwg-shapes';
import { parsePlaces, PlaceIndex } from '../../src/lib/dossier/clean';
import { parseDefaultPoints } from '../../src/lib/dossier/default-points';
import { tallyTaken, takenRow, VERDICTS, TAKEN_HEADER, type TakenRow, type Verdict } from '../lists/habitat-leave-out';

const args = process.argv.slice(2);
const opt = (k: string, d?: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const outDir = opt('--out');
if (!outDir) { console.error('usage: --out <dir> [--tags dwca,sql] [--pages static/s/v3]'); process.exit(2); }
const tags = opt('--tags', 'dwca,sql')!.split(',');
const pagesDir = opt('--pages', 'static/s/v3')!;
const t0 = Date.now();

if (!existsSync(SHAPES_FILE)) { console.error(`no ${SHAPES_FILE}: the range cannot be tested`); process.exit(2); }
const regions = regionTester(JSON.parse(readFileSync(SHAPES_FILE, 'utf8')) as ShapesFile);
const INSTITUTIONS = 'scripts/institutions.txt', DEFAULT_POINTS = 'scripts/default-points.txt';
for (const f of [INSTITUTIONS, DEFAULT_POINTS]) if (!existsSync(f)) { console.error(`no ${f}: the build's record rules cannot be applied`); process.exit(2); }
const places = new PlaceIndex(parsePlaces(readFileSync(INSTITUTIONS, 'utf8')));
const defaults = parseDefaultPoints(readFileSync(DEFAULT_POINTS, 'utf8'));
type PageFile = { distribution?: { native?: Array<{ code?: string; box?: { s: number; w: number; n: number; e: number } }> }; occurrences?: { rangeTested?: boolean; admitted?: Record<string, number> } };
const files = new Map<string, PageFile>();
const fileOf = (page: string) => {
  if (!files.has(page)) { const f = `${pagesDir}/${page}.json`; files.set(page, existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as PageFile) : {}); }
  return files.get(page)!;
};
const tests = new Map<string, ReturnType<typeof rangeTest> | null>();
const testOf = (page: string) => {
  if (!tests.has(page)) { const d = fileOf(page); tests.set(page, d.occurrences?.rangeTested ? (rangeTest(d.distribution?.native ?? [], regions) ?? null) : null); }
  return tests.get(page)!;
};
const verdictOf = (r: TakenRow, page: string): Verdict => {
  const lat = Number(r.decimalLatitude), lon = Number(r.decimalLongitude);
  if (r.decimalLatitude === '' || r.decimalLongitude === '' || !Number.isFinite(lat) || !Number.isFinite(lon)) return 'no point';
  if (places.near(lat, lon)) return 'institution';
  const rl = +lat.toFixed(3), ro = +lon.toFixed(3), unc = r.coordinateUncertaintyInMeters === '' ? NaN : Number(r.coordinateUncertaintyInMeters);
  if (defaults.has(`${rl},${ro}`) && !(unc <= 10_000)) return 'default point';
  const t = testOf(page);
  if (!t) return 'not tested';
  return t.admitBy(rl, ro, r.countryCode || null, r.stateProvince || null) ? 'in' : 'out';
};
// The records a page reads, by its dossier: the in-range records, counted by why each is in range (build.ts, `admitted`).
const readsOf = (page: string) => { const a = fileOf(page).occurrences?.admitted; return a ? Object.values(a).reduce((x, y) => x + y, 0) : null; };

const rows: TakenRow[] = [];
for (const t of tags) {
  const f = `${outDir}/taken-${t}.tsv`;
  if (!existsSync(`${outDir}/count-${t}.done`)) { console.error(`count-${t}.done is not there: that pass did not finish`); process.exit(2); }
  const lines = readFileSync(f, 'utf8').split('\n');
  if (lines[0] !== TAKEN_HEADER.join('\t')) { console.error(`${f}: not a taken file of this round`); process.exit(2); }
  for (const l of lines.slice(1)) if (l) rows.push(takenRow(l));
}
const { byRow, pages } = tallyTaken(rows, verdictOf, readsOf);
const tsv = (rs: Array<Array<string | number>>) => rs.map((r) => r.join('\t')).join('\n') + '\n';
writeFileSync(`${outDir}/rows-range.tsv`, tsv([['row', 'records', ...VERDICTS.map((v) => `record-pages: ${v}`)], ...[...byRow].sort((a, b) => b[1].records - a[1].records).map(([r, v]) => [r, v.records, ...VERDICTS.map((k) => v[k])])]));
writeFileSync(`${outDir}/pages-range.tsv`, tsv([['page', 'taken', 'taken it reads', 'records it reads (dossier)', 'share'], ...pages.map((p) => [p.page, p.taken, p.takenRead, p.reads ?? '', p.share === null ? '' : p.share.toFixed(4)])]));
const tenth = pages.filter((p) => (p.share ?? 0) >= 0.1), tenth10 = tenth.filter((p) => (p.reads ?? 0) >= 10);
const done = `done: ${rows.length} taken records, ${pages.length} pages with one; ${tenth.length} pages would lose a tenth or more of the records they read (${tenth10.length} reading ten or more); ${pages.filter((p) => p.reads === null).length} pages with no in-range tally (${((Date.now() - t0) / 1000).toFixed(0)} s)`;
writeFileSync(`${outDir}/range.done`, done + '\n');
console.log(`range: ${done}`);
