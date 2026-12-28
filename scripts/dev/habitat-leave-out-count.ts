/**
 * The owner's count of D48: wild records with a "leave out" hit of the habitat word list, and the pages that would lose a
 * tenth or more of their wild records (scripts/lists/habitat-leave-out.ts says what is counted and why every licence).
 *
 *   npx tsx scripts/dev/habitat-leave-out-count.ts --zip bulk/occurrence.zip --tag dwca --out <dir> [--limit-gb 1]
 *   npx tsx scripts/dev/habitat-leave-out-count.ts --zip bulk/data1-counts/gbif-0006111-261214114630708/<file>.zip --member csv --tag sql --out <dir>
 *   npx tsx scripts/dev/habitat-leave-out-count.ts --merge dwca,sql --out <dir>
 *
 * Reads the records zip, the corpus's pages (--pages, static/s/v3) and the word list (--version, 1.4); writes only under
 * --out, which must be outside bulk\ and static\s: count-<tag>.json (the counts and the source), pages-<tag>.tsv (every page
 * with a wild record: wild, with coordinates, taken, taken with coordinates, the two shares), terms-<tag>.tsv, samples-<tag>.tsv
 * (200 taken records for the hand check, drawn evenly) and count-<tag>.done. --merge adds two tags' files into one
 * (count-all.*). --every (round 357) reads the species still queued as well. --part i/n counts every n-th record only, so n
 * processes read one archive side by side; --merge dwca-p1of4,dwca-p2of4,... --as dwca adds them into the whole and joins
 * their taken records. Fetches nothing. Run under the PC lease.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync, createWriteStream } from 'node:fs';
import { resolve, sep } from 'node:path';
import { memberStream } from '../lists/zip-member';
import { readPages, readUnder, pageMap, queuedPages, sourceOf } from '../lists/habitat-pass';
import { readKeyLines } from '../read-keys';
import { everySpecies, ADDED_FILE, SECOND_FILE, SECOND_HELD_FILE } from '../select-species-lib';
import { matcherOf } from '../../src/lib/dossier/habitat-words';
import { countPass, mergeCounts, pageShares, summary, VERDICTS, TAKEN_HEADER, type LeaveOutCounts, type PageCount, type Verdict, type VerdictOf } from '../lists/habitat-leave-out';
import { rangeTest } from '../../src/lib/dossier/build';
import { regionTester, SHAPES_FILE, type ShapesFile } from '../../src/lib/dossier/tdwg-shapes';
import { parsePlaces, PlaceIndex } from '../../src/lib/dossier/clean';
import { parseDefaultPoints } from '../../src/lib/dossier/default-points';

const args = process.argv.slice(2);
const opt = (k: string, d?: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const outDir = opt('--out');
if (!outDir) { console.error('usage: --zip <archive> [--member occurrence.txt|csv] [--tag dwca] --out <dir> [--pages dir] [--infra file] [--version 1.4] [--limit-gb N] | --merge a,b --out <dir>'); process.exit(2); }
for (const held of ['bulk', 'static']) if ((resolve(outDir) + sep).toLowerCase().includes(`${sep}${held}${sep}`)) { console.error(`--out is under ${held}\\: this count writes outside bulk\\ and static\\s`); process.exit(2); }
mkdirSync(outDir, { recursive: true });
const GB = 1e9;
const tsv = (rows: Array<Array<string | number>>) => rows.map((r) => r.map((v) => String(v).replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n') + '\n';

function write(tag: string, c: LeaveOutCounts, meta: Record<string, unknown>) {
  const s = summary(c);
  const shares = pageShares(c.pages);
  writeFileSync(`${outDir}/pages-${tag}.tsv`, tsv([['page', 'wild', 'wild with coordinates', 'read by the page', 'taken', 'taken with coordinates', 'taken of those read', 'share', 'share with coordinates', 'share of those read'],
    ...shares.map((p) => [p.page, p.wild, p.wildPoint, p.read, p.out, p.outPoint, p.outRead, p.share.toFixed(4), p.sharePoint.toFixed(4), p.shareRead.toFixed(4)])]));
  writeFileSync(`${outDir}/terms-${tag}.tsv`, tsv([['term', 'records'], ...[...c.terms].sort((a, b) => b[1] - a[1]).map(([t, n]) => [t, n])]));
  writeFileSync(`${outDir}/rows-${tag}.tsv`, tsv([['row', 'records', ...VERDICTS.map((v) => `first page: ${v}`)], ...[...c.rows].sort((a, b) => b[1] - a[1]).map(([r, n]) => [r, n, ...VERDICTS.map((v) => c.rowVerdicts.get(r)?.[v] ?? 0)])]));
  writeFileSync(`${outDir}/row-samples-${tag}.tsv`, tsv([['row', 'records of the row', 'gbifID', 'link', 'pages', 'licence', 'first page reads it', 'field', 'words', 'note'],
    ...[...c.rows].sort((a, b) => b[1] - a[1]).flatMap(([r, n]) => (c.rowSamples.get(r) ?? []).map((x) => [r, n, x.gbifID, `https://www.gbif.org/occurrence/${x.gbifID}`, x.pages.join(' '), x.license, x.verdict, x.field, x.words, x.note]))]));
  writeFileSync(`${outDir}/samples-${tag}.tsv`, tsv([['gbifID', 'link', 'pages', 'licence', 'field', 'term', 'words', 'note'],
    ...c.samples.map((x) => [x.gbifID, `https://www.gbif.org/occurrence/${x.gbifID}`, x.pages.join(' '), x.license, x.field, x.term, x.words, x.note])]));
  const json = { ...meta, summary: s, counts: { lines: c.lines, bytes: c.bytes, records: c.records, noPage: c.noPage, notWild: c.notWild, wild: c.wild, withNote: c.withNote, out: c.out, open: c.open },
    pages: Object.fromEntries([...c.pages]), terms: Object.fromEntries(c.terms), rows: Object.fromEntries(c.rows), rowSamples: Object.fromEntries(c.rowSamples), rowVerdicts: Object.fromEntries(c.rowVerdicts), samples: c.samples };
  writeFileSync(`${outDir}/count-${tag}.json`, JSON.stringify(json, null, 1) + '\n');
  const done = `done: ${c.records} records read; ${c.wild} wild on a page, ${c.withNote} with a note, ${c.out} taken by "leave out"; ${s.pages} pages, ${s.pagesWithOut} with a taken record; losing a tenth or more: ${s.tenth} of their wild records, ${s.tenthPoint} of those with coordinates, ${s.tenthRead} of those the page reads (${s.tenthRead10} reading ten or more)`;
  writeFileSync(`${outDir}/count-${tag}.done`, done + '\n');
  console.log(`count: ${done}`);
}

const merge = opt('--merge');
if (merge) {
  const read = (t: string): LeaveOutCounts => {
    const j = JSON.parse(readFileSync(`${outDir}/count-${t}.json`, 'utf8')) as { counts: Omit<LeaveOutCounts, 'pages' | 'terms' | 'rows' | 'rowSamples' | 'rowVerdicts' | 'samples'>; pages: Record<string, PageCount>; terms: Record<string, number>; rows: Record<string, number>; rowSamples: Record<string, LeaveOutCounts['samples']>; rowVerdicts: Record<string, Record<Verdict, number>>; samples: LeaveOutCounts['samples'] };
    return { ...j.counts, pages: new Map(Object.entries(j.pages)), terms: new Map(Object.entries(j.terms)), rows: new Map(Object.entries(j.rows)), rowSamples: new Map(Object.entries(j.rowSamples)), rowVerdicts: new Map(Object.entries(j.rowVerdicts)), samples: j.samples };
  };
  const tags = merge.split(',');
  for (const t of tags) if (!existsSync(`${outDir}/count-${t}.done`)) { console.error(`count-${t}.done is not there: that pass did not finish`); process.exit(2); }
  const as = opt('--as', 'all')!;
  const parts = tags.map((t) => /-p(\d+)of(\d+)(-first[\d.]+gb)?$/.exec(t));
  if (parts.some(Boolean)) {
    const of = parts[0]?.[2];
    if (parts.some((p) => p?.[2] !== of) || tags.length !== Number(of) || new Set(parts.map((p) => p![1])).size !== Number(of)) { console.error(`--merge of parts needs every part of one pass, once: ${tags.join(', ')}`); process.exit(2); }
    const takens = tags.map((t) => readFileSync(`${outDir}/taken-${t}.tsv`, 'utf8').split('\n'));
    writeFileSync(`${outDir}/taken-${as}.tsv`, [takens[0][0], ...takens.flatMap((l) => l.slice(1).filter(Boolean)), ''].join('\n'));
  }
  write(as, tags.map(read).reduce((a, b) => mergeCounts(a, b)), { merged: tags });
  process.exit(0);
}

const zip = opt('--zip');
if (!zip) { console.error('--zip or --merge is needed'); process.exit(2); }
const member = opt('--member', 'occurrence.txt')!;
const limitGb = opt('--limit-gb') ? Number(opt('--limit-gb')) : undefined;
const partOf = /^(\d+)\/(\d+)$/.exec(opt('--part', '') ?? '');
const part = partOf ? { i: +partOf[1], of: +partOf[2] } : undefined;
if (opt('--part') && (!part || part.i < 1 || part.i > part.of)) { console.error('--part is i/n, i from 1 to n'); process.exit(2); }
const tag = `${opt('--tag', 'dwca')}${part ? `-p${part.i}of${part.of}` : ''}${limitGb ? `-first${limitGb}gb` : ''}`;
const version = opt('--version', '1.4')!; // round 347's count was of 1.4's list; 1.5 is D150's outcome
const listDir = opt('--list-dir', 'scripts/lists/habitat-words')!;
const pagesDir = opt('--pages', 'static/s/v3')!;

const t0 = Date.now();
// Round 357: --every reads the notes of every species queued too, whose pages the next days build from the same download.
const text = (f: string) => (existsSync(f) ? readFileSync(f, 'utf8') : null);
const every = args.includes('--every') ? everySpecies(readFileSync('scripts/species-list.txt', 'utf8'), text(ADDED_FILE), text('scripts/species-queue.txt'), text(SECOND_FILE), text(SECOND_HELD_FILE)) : [];
const pages = [...readPages(pagesDir), ...queuedPages(every, readKeyLines())];
const map = pageMap(pages);
const under = readUnder(opt('--infra', 'scripts/extra-keys-infra.txt')!);
// Kew's genera for the plant's-name rule, as round 300's pilot reads them: the first word of every page's accepted name.
const index = JSON.parse(readFileSync(`${pagesDir}/index.json`, 'utf8')) as Array<{ key: string; name: string }>;
const genera = new Set([...index, ...every].map((e) => e.name.split(' ')[0]).filter((g) => /^\p{Lu}\p{Ll}+$/u.test(g)));
const m = matcherOf(readFileSync(`${listDir}/habitat-words-v${version}.csv`, 'utf8'), readFileSync(`${listDir}/habitat-words-v${version}.json`, 'utf8'), genera);
// How the build reads a record for a page, as round 300's pilot reads it (build.ts's readRecords' order, the same functions):
// the page's native range tested on first need, from its own file.
if (!existsSync(SHAPES_FILE)) { console.error(`no ${SHAPES_FILE}: the range cannot be tested`); process.exit(2); }
const regions = regionTester(JSON.parse(readFileSync(SHAPES_FILE, 'utf8')) as ShapesFile);
const INSTITUTIONS = 'scripts/institutions.txt', DEFAULT_POINTS = 'scripts/default-points.txt';
for (const f of [INSTITUTIONS, DEFAULT_POINTS]) if (!existsSync(f)) { console.error(`no ${f}: the build's record rules cannot be applied`); process.exit(2); }
const places = new PlaceIndex(parsePlaces(readFileSync(INSTITUTIONS, 'utf8')));
const defaults = parseDefaultPoints(readFileSync(DEFAULT_POINTS, 'utf8'));
type PageFile = { distribution?: { native?: Array<{ code?: string; box?: { s: number; w: number; n: number; e: number } }> }; occurrences?: { rangeTested?: boolean } };
const tests = new Map<string, ReturnType<typeof rangeTest> | null>();
const testOf = (page: string) => {
  if (!tests.has(page)) {
    const f = `${pagesDir}/${page}.json`;
    const d = existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as PageFile) : {};
    tests.set(page, d.occurrences?.rangeTested ? (rangeTest(d.distribution?.native ?? [], regions) ?? null) : null);
  }
  return tests.get(page)!;
};
const verdictOf: VerdictOf = (r, page) => {
  const lat = Number(r.decimalLatitude), lon = Number(r.decimalLongitude);
  if (r.decimalLatitude === '' || r.decimalLongitude === '' || !Number.isFinite(lat) || !Number.isFinite(lon)) return 'no point';
  if (places.near(lat, lon)) return 'institution';
  const rl = +lat.toFixed(3), ro = +lon.toFixed(3), unc = r.coordinateUncertaintyInMeters === '' ? NaN : Number(r.coordinateUncertaintyInMeters);
  if (defaults.has(`${rl},${ro}`) && !(unc <= 10_000)) return 'default point';
  const t = testOf(page);
  if (!t) return 'not tested';
  return t.admitBy(rl, ro, r.countryCode || null, r.stateProvince || null) ? 'in' : 'out';
};
const tPages = (Date.now() - t0) / 1000;
console.log(`count: ${pages.length} pages, ${map.size} keys, word list ${version}, ${genera.size} genera (${tPages.toFixed(0)} s)`);

const { stream, entry } = memberStream(zip, member === 'csv' ? (n) => n.endsWith('.csv') : member);
const source = sourceOf(zip);
console.log(`count: ${zip} ${entry.name}, ${(entry.size / GB).toFixed(1)} GB unpacked; ${source.words}`);
const t1 = Date.now();
const say = (c: LeaveOutCounts) => {
  const s = (Date.now() - t1) / 1000, rate = c.bytes / s;
  console.log(`count: ${(c.bytes / GB).toFixed(1)} GB in ${s.toFixed(0)} s (${(rate / 1e6).toFixed(0)} MB/s; the whole at this rate ${((entry.size / rate) / 60).toFixed(0)} min): ${c.records} records, ${c.wild} wild on a page, ${c.withNote} with a note, ${c.out} taken`);
};
// The range test on every wild record cut the read to a third (19 MB/s on the first gigabyte), so by default the pass writes
// the taken records to a file and habitat-leave-out-range.ts tests those alone (the coordinator's choice (c), 19 December);
// --range tests every record here.
const takenPath = `${outDir}/taken-${tag}.tsv`;
const takenOut = createWriteStream(takenPath, { encoding: 'utf8' });
takenOut.write(TAKEN_HEADER.join('\t') + '\n');
const c = await countPass(stream, map, under, m, { part, limitBytes: limitGb ? limitGb * GB : undefined, every: 10 * GB, progress: say, verdictOf: args.includes('--range') ? verdictOf : undefined, onTaken: (l) => { takenOut.write(l + '\n'); } });
await new Promise<void>((r) => takenOut.end(() => r()));
stream.destroy();
const secs = (Date.now() - t1) / 1000;
say(c);
const read = c.bytes;
if (part && part.i !== 1) c.bytes = 0; // every part reads the same bytes: the first says them, so the parts add to the whole
write(tag, c, { stamp: `the habitat words' count of D48, ${new Date().toISOString().slice(0, 10)}: ${source.words}; ${zip} ${entry.name}${limitGb ? `, the first ${limitGb} GB only` : ''}; word list ${version}; wild as the build reads wild, every licence`,
  source, member: entry.name, unpacked: entry.size, read, ...(part ? { part } : {}), seconds: Math.round(secs), rateMBs: Math.round(read / secs / 1e6), wholeMinutes: Math.round(entry.size / (read / secs) / 60) });
