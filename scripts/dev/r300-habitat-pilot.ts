/**
 * Round 300: the habitat words' pilot, from the pass's notes files (never the archive), by the reviewer's word list.
 *
 *   npx tsx scripts/dev/r300-habitat-pilot.ts --notes bulk/data1-counts/habitat/notes-dwca.tsv [--notes <another>]
 *       --out <dir> [--list-dir scripts/lists/habitat-words] [--version 1.1] [--pages static/s/v3] [--seed 301]
 *       [--v1 <version 1's pilot folder>] [--before <the 1.1 pilot's folder> --lines 18,43,125,249,264]
 *
 * Version 1.1 (the reviewer's reply 14): a page reads only its wild records inside Kew's native range, by the build's own
 * rangeTest over the page's native regions and scripts/tdwg3-shapes.json (a page the build did not range-test keeps all);
 * the same text from the same dataset counts once on a page; a record hitting "leave out" is left out and never quoted;
 * the plant's-name rule takes Kew's genera as the corpus's index names them (each page's first word).
 *
 * Writes, each opening with the list's version and the draw's settings:
 *   coverage.md       by genus: pages, pages with a note, records, collections, collections with a hit, the three states
 *   pages.tsv         each page with notes: counts, state, the line, the index fact, the quotations and their links
 *   hits-300.tsv      the hand check: the record's address, the field, the note whole, the term, the row's id
 *   skips-100.tsv     skips at random across the reasons, with the note
 *   unmatched-100.tsv notes that matched nothing, at random
 *   hits-by-row.tsv   every row of the list with its counted hits in the 12 genera
 *   ten-pages.md      ten pages' words as a page would read them (five lines, three quotations only, two foot reasons)
 *   dataset-texts-40.tsv the 40 commonest pairs of dataset and text, with their records, pages and genera
 *   left-out.tsv      every record left out as cultivated, with its note
 *   v1.2-check.md     with --before: the "boulder" rows before and after, and the named lines read again
 *   v1-mistakes.md    with --v1: version 1's 15 wrong hits and the skips the reviewer named wrong, each read again
 */
import { readFileSync, writeFileSync, mkdirSync, createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { noteRow, NOTES_HEADER, type NoteRow } from '../../src/lib/dossier/habitat-records';
import { matcherOf } from '../../src/lib/dossier/habitat-words';
import { rangeTest } from '../../src/lib/dossier/build';
import { regionTester, SHAPES_FILE, type ShapesFile } from '../../src/lib/dossier/tdwg-shapes';
import { parsePlaces, PlaceIndex } from '../../src/lib/dossier/clean';
import { parseDefaultPoints } from '../../src/lib/dossier/default-points';
import { existsSync } from 'node:fs';
import { pilot, outputHead, PILOT_GENERA, RULE_IN_LIST, CLAUSE_QUESTION, tenPages, type RangeVerdict } from '../lists/habitat-pilot';
import type { SkipReason } from '../../src/lib/dossier/habitat-words';

const args = process.argv.slice(2);
const opt = (k: string, d?: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const all = (k: string) => args.flatMap((a, i) => (a === k ? [args[i + 1]] : []));
const notesFiles = all('--notes'), outDir = opt('--out');
if (!notesFiles.length || !outDir) { console.error('usage: --notes <file> [--notes <file>] --out <dir> [--list-dir dir] [--version 1] [--pages dir] [--seed 300]'); process.exit(2); }
const dir = opt('--list-dir', 'scripts/lists/habitat-words')!, v = opt('--version', '1.1')!;
const pagesDir = opt('--pages', 'static/s/v3')!;
const index = JSON.parse(readFileSync(`${pagesDir}/index.json`, 'utf8')) as Array<{ key: string; name: string }>;
// Kew's genera for the plant's-name rule (the list's settings, binomial): the first word of every page's accepted name.
const genera = new Set(index.map((e) => e.name.split(' ')[0]).filter((g) => /^\p{Lu}\p{Ll}+$/u.test(g)));
const m = matcherOf(readFileSync(`${dir}/habitat-words-v${v}.csv`, 'utf8'), readFileSync(`${dir}/habitat-words-v${v}.json`, 'utf8'), genera);
const seed = Number(opt('--seed', '301'));
const pages = new Map(index.filter((e) => PILOT_GENERA.includes(e.name.split(' ')[0])).map((e) => [e.key, e.name]));

// Kew's native range by the build's own test: each pilot page's native regions, tested as the build tests a record.
if (!existsSync(SHAPES_FILE)) { console.error(`no ${SHAPES_FILE}: the range cannot be tested`); process.exit(2); }
const regions = regionTester(JSON.parse(readFileSync(SHAPES_FILE, 'utf8')) as ShapesFile);
type PageFile = { distribution?: { native?: Array<{ code?: string; box?: { s: number; w: number; n: number; e: number } }> }; occurrences?: { rangeTested?: boolean } };
// The build's own lists, read as build-dossiers reads them: the places within 1 km of which a record is planted or
// placed at its keeper's address, and the datasets' default points.
const INSTITUTIONS = 'scripts/institutions.txt', DEFAULT_POINTS = 'scripts/default-points.txt';
for (const f of [INSTITUTIONS, DEFAULT_POINTS]) if (!existsSync(f)) { console.error(`no ${f}: the build's record rules cannot be applied`); process.exit(2); }
const places = new PlaceIndex(parsePlaces(readFileSync(INSTITUTIONS, 'utf8')));
const defaults = parseDefaultPoints(readFileSync(DEFAULT_POINTS, 'utf8'));
const tests = new Map<string, ReturnType<typeof rangeTest> | null>();
for (const key of pages.keys()) {
  const d = JSON.parse(readFileSync(`${pagesDir}/${key}.json`, 'utf8')) as PageFile;
  tests.set(key, d.occurrences?.rangeTested ? (rangeTest(d.distribution?.native ?? [], regions) ?? null) : null);
}
/** A record by the build's rules, in readRecords' order (build.ts): the same functions, called as the build calls them. */
const inRange = (r: NoteRow): RangeVerdict => {
  const lat = Number(r.decimalLatitude), lon = Number(r.decimalLongitude);
  if (r.decimalLatitude === '' || r.decimalLongitude === '' || !Number.isFinite(lat) || !Number.isFinite(lon)) return 'no point';
  if (places.near(lat, lon)) return 'institution';
  const rl = +lat.toFixed(3), ro = +lon.toFixed(3), unc = r.coordinateUncertaintyInMeters === '' ? NaN : Number(r.coordinateUncertaintyInMeters);
  if (defaults.has(`${rl},${ro}`) && !(unc <= 10_000)) return 'default point';
  const t = tests.get(r.page);
  if (!t) return 'not tested';
  return t.admitBy(rl, ro, r.countryCode || null, r.stateProvince || null) ? 'in' : 'out';
};

const rows: NoteRow[] = [];
for (const f of notesFiles) {
  let header = false;
  for await (const line of createInterface({ input: createReadStream(f, { encoding: 'utf8' }), crlfDelay: Infinity })) {
    if (line.startsWith('#') || !line) continue;
    if (!header) { if (line !== NOTES_HEADER.join('\t')) throw new Error(`${f}: not a notes file of this round`); header = true; continue; }
    const r = noteRow(line);
    if (pages.has(r.page)) rows.push(r);
  }
}
const p = pilot(rows, pages, m, seed, inRange);
const head = outputHead(m, seed).join('\n') + '\n';
const tsv = (xs: Array<Array<string | number>>) => xs.map((x) => x.map((c) => String(c).replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n') + '\n';
mkdirSync(outDir, { recursive: true });
const t = p.genera.reduce((a, g) => ({ pages: a.pages + g.pages, withNotes: a.withNotes + g.withNotes, records: a.records + g.records, inRange: a.inRange + g.inRange, outside: a.outside + g.outside, noPoint: a.noPoint + g.noPoint, institution: a.institution + g.institution, defaultPoint: a.defaultPoint + g.defaultPoint, untested: a.untested + g.untested, repeats: a.repeats + g.repeats, leftOut: a.leftOut + g.leftOut, collections: a.collections + g.collections, withHit: a.withHit + g.withHit }), { pages: 0, withNotes: 0, records: 0, inRange: 0, outside: 0, noPoint: 0, institution: 0, defaultPoint: 0, untested: 0, repeats: 0, leftOut: 0, collections: 0, withHit: 0 });
const reasons = new Map<string, number>();
for (const s of p.skips) reasons.set(s.reason, (reasons.get(s.reason) ?? 0) + 1);
writeFileSync(`${outDir}/coverage.md`, [
  head, `# Round 300's pilot: coverage`, '',
  `Word list version ${m.version}. The clause question of version 1 is ruled (reply 14): \`not_after\` and \`not_before\` look inside the clause, as this matcher read them.`, '',
  '## Coverage', '', `Read from ${notesFiles.join(', ')}.`, '',
  "A page reads its records as the build reads them (build.ts, readRecords; the same functions): a record with no point is not read; nor one within 1 km of a botanic garden, herbarium or zoo (scripts/institutions.txt, PlaceIndex.near); nor one at a dataset's default point unless placed to within 10 km (scripts/default-points.txt); nor one outside Kew's native range (rangeTest over the page's native regions and scripts/tdwg3-shapes.json, the point to three decimals, the country and state); a page the build did not range-test reads every record it holds with a point. Then, on each page, the same text from the same dataset counts once (the first record by id), a collection (one collector, number and day) counts once, and a collection hitting \"leave out\" (cultivated) is left out of the count and never quoted.", '',
  '| Genus | Pages | Pages with a note | Note rows | No point | Within 1 km of a garden, herbarium or zoo | At a default point | Outside the native range | In range | Page not range-tested (kept) | Repeats of a dataset\'s text | Collections | Left out (cultivated) | Counted collections with a hit | Nothing (<3) | Quotations only (3 to 9) | Quotations, no term in a tenth (10+) | Line (10+) |', '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|',
  ...p.genera.map((g) => `| *${g.genus}* | ${g.pages} | ${g.withNotes} | ${g.records} | ${g.noPoint} | ${g.institution} | ${g.defaultPoint} | ${g.outside} | ${g.inRange} | ${g.untested} | ${g.repeats} | ${g.collections + g.leftOut} | ${g.leftOut} | ${g.withHit} | ${g.nothing} | ${g.quotations} | ${g.unnamed} | ${g.line} |`),
  `| All | ${t.pages} | ${t.withNotes} | ${t.records} | ${t.noPoint} | ${t.institution} | ${t.defaultPoint} | ${t.outside} | ${t.inRange} | ${t.untested} | ${t.repeats} | ${t.collections + t.leftOut} | ${t.leftOut} | ${t.withHit} | | | | |`, '',
  `Counted hits (a collection once a term): ${p.hits.length}; sampled: ${p.sample.length}. Skips: ${p.skips.length} (${[...reasons].sort((a, b) => b[1] - a[1]).map(([r, n]) => `${r} [${RULE_IN_LIST[r as SkipReason]}] ${n}`).join(', ')}). Notes that matched nothing: ${p.unmatched.length}. Records left out as cultivated: ${p.leftOut.length} hits on ${t.leftOut} collections (left-out.tsv).`, '',
  `Notes holding U+FFFD (a letter lost before GBIF's file; the bytes are EF BF BD in the source, so they are read as written and a word with it matches nothing): ${(['habitat', 'occurrenceRemarks', 'fieldNotes'] as const).map((f) => `${f} ${rows.filter((r) => r[f]?.includes('�')).length}`).join(', ')}, of ${rows.length} rows.`, ''
].join('\n'));
writeFileSync(`${outDir}/pages.tsv`, head + tsv([['genus', 'page', 'name', 'note rows', 'in range', 'repeats', 'left out', 'counted collections', 'with a hit', 'state', 'line or credit', 'index fact', 'quotation 1', 'link 1', 'quotation 2', 'link 2', 'foot'], ...p.pageRows.map((r) => {
  const h = r.habitat, q = h.state === 'nothing' ? [] : h.quotations;
  return [r.genus, r.page, r.name, r.records, r.inRange, r.repeats, r.leftOut, r.collections, r.withHit, h.state, h.state === 'line' ? h.line : h.state === 'unnamed' ? h.credit : '', h.state === 'line' || h.state === 'unnamed' ? h.fact : '', q[0]?.words ?? '', q[0]?.link ?? '', q[1]?.words ?? '', q[1]?.link ?? '', h.state === 'nothing' ? h.foot : ''];
})]));
writeFileSync(`${outDir}/hits-300.tsv`, head + tsv([['#', 'right? (y/n)', 'record', 'field', 'note', 'term', 'row', 'words matched', 'language of the row', 'genus', 'page'], ...p.sample.map((h, i) => [i + 1, '', h.link, h.field, h.note, h.term, h.rowId, h.words, h.lang, h.genus, h.page])]));
writeFileSync(`${outDir}/skips-100.tsv`, head + tsv([['#', 'reason', 'rule in the list', 'record', 'field', 'note', 'term', 'row', 'words', 'genus', 'page'], ...p.skipSample.map((s, i) => [i + 1, s.reason, RULE_IN_LIST[s.reason as SkipReason], s.link, s.field, s.note, s.term, s.rowId, s.words, s.genus, s.page])]));
writeFileSync(`${outDir}/unmatched-100.tsv`, head + tsv([['#', 'record', 'field', 'note', 'genus', 'page'], ...p.unmatchedSample.map((u, i) => [i + 1, u.link, u.field, u.note, u.genus, u.page])]));
writeFileSync(`${outDir}/hits-by-row.tsv`, head + tsv([['row', 'term', 'group', 'language', 'pattern', 'endings', 'field', 'counted hits'], ...m.rows.map((r) => [r.id, r.term, r.group, r.lang, r.pattern, r.endings, r.field, r.group === 'leave out' ? p.leftOut.filter((h) => h.rowId === r.id).length : p.byRow.get(r.id) ?? 0])]));
writeFileSync(`${outDir}/ten-pages.md`, head + tenPages(p.pageRows, seed, m.version).join('\n'));
writeFileSync(`${outDir}/dataset-texts-40.tsv`, head + tsv([['#', 'dataset', 'text', 'records', 'pages', 'genera'], ...p.datasetTexts.slice(0, 40).map((d, i) => [i + 1, d.dataset ? `https://www.gbif.org/dataset/${d.dataset}` : '(no dataset key)', d.text, d.records, d.pages.size, [...d.genera].join(', ')])]));
writeFileSync(`${outDir}/left-out.tsv`, head + tsv([['#', 'record', 'field', 'note', 'row', 'words', 'genus', 'page'], ...p.leftOut.map((h, i) => [i + 1, h.link, h.field, h.note, h.rowId, h.words, h.genus, h.page])]));

// Version 1's mistakes read again (reply 14: the 15 wrong hits by line, and the skips he named wrong).
const v1 = opt('--v1');
if (v1) {
  const WRONG_HITS = [7, 58, 67, 84, 214, 216, 225, 226, 229, 230, 245, 249, 260, 264, 283];
  const WRONG_SKIPS = [5, 16, 27, 49, 60, 71, 26, 48, 92, 7, 40, 51, 62, 10, 21, 54, 76, 87, 98];
  const table = (f: string) => readFileSync(`${v1}/${f}`, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).slice(1).map((l) => l.split('\t'));
  const hitsV1 = table('hits-300.tsv'), skipsV1 = table('skips-100.tsv');
  const again = (field: string, note: string, term: string) => {
    const g = m.matchRecord([{ field, text: note }]);
    return g.leftOut.size ? 'left out as cultivated' : g.terms.has(term) ? 'counted' : g.terms.has(term === 'bog' ? 'bog or moor' : term) ? 'counted (as bog or moor)' : 'not counted';
  };
  const hitLines = WRONG_HITS.map((n) => { const r = hitsV1.find((x) => x[0] === String(n))!; const v = again(r[3], r[4], r[5]); return { n, r, v, changed: !v.startsWith('counted') }; });
  const skipLines = WRONG_SKIPS.map((n) => { const r = skipsV1.find((x) => x[0] === String(n))!; const v = again(r[4], r[5], r[6]); return { n, r, v, changed: v.startsWith('counted') }; });
  writeFileSync(`${outDir}/v1-mistakes.md`, [head, "# Version 1's mistakes, read again by version 1.1", '',
    `Version 1's 15 wrong hits (reply 14, part 1): **${hitLines.filter((x) => x.changed).length} of 15 no longer counted.** The skips he named wrong (reply 14, part 2, and the version 1.1 note: 19 of his about 25; the other six he did not name by line): **${skipLines.filter((x) => x.changed).length} of 19 now counted.**`, '',
    '## The 15 wrong hits', '', '| Line | Term | Note | Now |', '|---:|---|---|---|', ...hitLines.map((x) => `| ${x.n} | ${x.r[5]} | ${x.r[4].replace(/\|/g, '/')} | ${x.v} |`), '',
    '## The 19 wrong skips named', '', '| Line | Reason then | Term | Note | Now |', '|---:|---|---|---|---|', ...skipLines.map((x) => `| ${x.n} | ${x.r[1]} | ${x.r[6]} | ${x.r[5].replace(/\|/g, '/')} | ${x.v} |`), ''].join('\n'));
}
// Version 1.2's check (reply 19): with --before <the 1.1 pilot's folder> and --lines, the "boulder" rows' counted hits
// before and after, and the named lines of the earlier hits-300.tsv, each read again.
const before = opt('--before');
if (before) {
  const lineNos = (opt('--lines', '') ?? '').split(',').filter(Boolean).map(Number);
  const table = (f: string) => readFileSync(`${before}/${f}`, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).slice(1).map((l) => l.split('\t'));
  // Rows matched across versions by language, pattern and endings (a row's id can move between versions).
  const oldByRow = new Map(table('hits-by-row.tsv').map((r) => [`${r[3]}|${r[4]}|${r[5]}`, r]));
  const boulder = m.rows.filter((r) => /^boulder/i.test(r.pattern));
  const hits11 = table('hits-300.tsv');
  const again = (field: string, note: string, term: string) => {
    const g = m.matchRecord([{ field, text: note }]);
    const named = term === 'rock, kind not given' ? 'rocky ground' : term;
    const skip = g.skips.find((x) => x.term === named);
    return g.leftOut.size ? 'left out as cultivated' : g.terms.has(named) ? 'counted' : skip ? `not counted (${skip.reason})` : `not counted (${[...g.terms.keys()].join(', ') || 'no term'})`;
  };
  writeFileSync(`${outDir}/v1.2-check.md`, [head, "# Version 1.2's check (reply 19)", '',
    '## The "boulder" rows, counted hits in the 12 genera', '', '| Row | Term | Pattern | Endings | Version 1.1 | Version 1.2 |', '|---|---|---|---|---:|---:|',
    ...boulder.map((r) => { const o = oldByRow.get(`${r.lang}|${r.pattern}|${r.endings}`); return `| ${r.id} | ${r.term} | ${r.pattern} | ${r.endings} | ${o ? o[o.length - 1] : '(no row)'} | ${p.byRow.get(r.id) ?? 0} |`; }), '',
    `Version 1.2's pilot: ${p.skips.filter((x) => x.reason === 'geographic name (e)').length} skips by rule (e) in all, ${p.skips.filter((x) => x.reason === 'geographic name (e)' && /^boulder/i.test(x.words)).length} of them "Boulder".`, '',
    "## The five lines of 1.1's hits-300.tsv the reviewer judged wrong, read again", '', '| Line | Term then | Note | Now |', '|---:|---|---|---|',
    ...lineNos.map((n) => { const r = hits11.find((x) => x[0] === String(n)); return r ? `| ${n} | ${r[5]} | ${r[4].replace(/\|/g, '/')} | ${again(r[3], r[4], r[5])} |` : `| ${n} | | (no such line) | |`; }), ''].join('\n'));
}
console.log(`r300: ${pages.size} pilot pages, ${rows.length} note rows (${t.inRange} in range); ${p.hits.length} counted hits, ${p.sample.length} sampled; ${p.skips.length} skips; ${p.unmatched.length} unmatched notes; ${t.leftOut} collections left out; ${outDir}`);
