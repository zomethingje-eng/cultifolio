/**
 * Round 300: the habitat words' pilot, from the pass's notes files (never the archive), by the reviewer's word list.
 *
 *   npx tsx scripts/dev/r300-habitat-pilot.ts --notes bulk/data1-counts/habitat/notes-dwca.tsv [--notes <another>]
 *       --out <dir> [--list-dir scripts/lists/habitat-words] [--version 1] [--pages static/s/v3] [--seed 300]
 *
 * Writes, each opening with the list's version and the draw's settings:
 *   coverage.md       by genus: pages, pages with a note, records, collections, collections with a hit, the three states
 *   pages.tsv         each page with notes: counts, state, the line, the index fact, the quotations and their links
 *   hits-300.tsv      the hand check: the record's address, the field, the note whole, the term, the row's id
 *   skips-100.tsv     skips at random across the reasons, with the note
 *   unmatched-100.tsv notes that matched nothing, at random
 *   hits-by-row.tsv   every row of the list with its counted hits in the 12 genera
 *   ten-pages.md      ten pages' words as a page would read them (five lines, three quotations only, two foot reasons)
 */
import { readFileSync, writeFileSync, mkdirSync, createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { noteRow, NOTES_HEADER, type NoteRow } from '../../src/lib/dossier/habitat-records';
import { matcherOf } from '../../src/lib/dossier/habitat-words';
import { pilot, outputHead, PILOT_GENERA, RULE_IN_LIST, CLAUSE_QUESTION, tenPages } from '../lists/habitat-pilot';
import type { SkipReason } from '../../src/lib/dossier/habitat-words';

const args = process.argv.slice(2);
const opt = (k: string, d?: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const all = (k: string) => args.flatMap((a, i) => (a === k ? [args[i + 1]] : []));
const notesFiles = all('--notes'), outDir = opt('--out');
if (!notesFiles.length || !outDir) { console.error('usage: --notes <file> [--notes <file>] --out <dir> [--list-dir dir] [--version 1] [--pages dir] [--seed 300]'); process.exit(2); }
const dir = opt('--list-dir', 'scripts/lists/habitat-words')!, v = opt('--version', '1')!;
const m = matcherOf(readFileSync(`${dir}/habitat-words-v${v}.csv`, 'utf8'), readFileSync(`${dir}/habitat-words-v${v}.json`, 'utf8'));
const seed = Number(opt('--seed', '300'));

const index = JSON.parse(readFileSync(`${opt('--pages', 'static/s/v3')}/index.json`, 'utf8')) as Array<{ key: string; name: string }>;
const pages = new Map(index.filter((e) => PILOT_GENERA.includes(e.name.split(' ')[0])).map((e) => [e.key, e.name]));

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
const p = pilot(rows, pages, m, seed);
const head = outputHead(m, seed).join('\n') + '\n';
const tsv = (xs: Array<Array<string | number>>) => xs.map((x) => x.map((c) => String(c).replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n') + '\n';
mkdirSync(outDir, { recursive: true });
const t = p.genera.reduce((a, g) => ({ pages: a.pages + g.pages, withNotes: a.withNotes + g.withNotes, records: a.records + g.records, collections: a.collections + g.collections, withHit: a.withHit + g.withHit }), { pages: 0, withNotes: 0, records: 0, collections: 0, withHit: 0 });
const reasons = new Map<string, number>();
for (const s of p.skips) reasons.set(s.reason, (reasons.get(s.reason) ?? 0) + 1);
writeFileSync(`${outDir}/coverage.md`, [
  head, `# Round 300's pilot: coverage`, '', ...CLAUSE_QUESTION, '## Coverage', '', `Read from ${notesFiles.join(', ')}. A collection is one collector, number and day across herbaria, counted once.`, '',
  '| Genus | Pages | Pages with a note | Records with a note | Collections | Collections with a hit | Nothing (<3) | Quotations only (3 to 9) | Line (10+) |', '|---|---:|---:|---:|---:|---:|---:|---:|---:|',
  ...p.genera.map((g) => `| *${g.genus}* | ${g.pages} | ${g.withNotes} | ${g.records} | ${g.collections} | ${g.withHit} | ${g.nothing} | ${g.quotations} | ${g.line} |`),
  `| All | ${t.pages} | ${t.withNotes} | ${t.records} | ${t.collections} | ${t.withHit} | | | |`, '',
  `Counted hits (a collection once a term): ${p.hits.length}; sampled: ${p.sample.length}. Skips: ${p.skips.length} (${[...reasons].sort((a, b) => b[1] - a[1]).map(([r, n]) => `${r} [${RULE_IN_LIST[r as SkipReason]}] ${n}`).join(', ')}). Notes that matched nothing: ${p.unmatched.length}.`, '',
  `Notes holding U+FFFD (a letter lost before GBIF's file; the bytes are EF BF BD in the source, so they are read as written and a word with it matches nothing): ${(['habitat', 'occurrenceRemarks', 'fieldNotes'] as const).map((f) => `${f} ${rows.filter((r) => r[f]?.includes('\uFFFD')).length}`).join(', ')}, of ${rows.length} rows.`, ''
].join('\n'));
writeFileSync(`${outDir}/pages.tsv`, head + tsv([['genus', 'page', 'name', 'records', 'collections', 'with a hit', 'state', 'line', 'index fact', 'quotation 1', 'link 1', 'quotation 2', 'link 2', 'foot'], ...p.pageRows.map((r) => {
  const h = r.habitat, q = h.state === 'nothing' ? [] : h.quotations;
  return [r.genus, r.page, r.name, r.records, r.collections, r.withHit, h.state, h.state === 'line' ? h.line ?? '(no term from three records)' : '', h.state === 'line' ? h.fact ?? '' : '', q[0]?.words ?? '', q[0]?.link ?? '', q[1]?.words ?? '', q[1]?.link ?? '', h.state === 'nothing' ? h.foot : ''];
})]));
writeFileSync(`${outDir}/hits-300.tsv`, head + tsv([['#', 'right? (y/n)', 'record', 'field', 'note', 'term', 'row', 'words matched', 'language of the row', 'genus', 'page'], ...p.sample.map((h, i) => [i + 1, '', h.link, h.field, h.note, h.term, h.rowId, h.words, h.lang, h.genus, h.page])]));
writeFileSync(`${outDir}/skips-100.tsv`, head + tsv([['#', 'reason', 'rule in the list', 'record', 'field', 'note', 'term', 'row', 'words', 'genus', 'page'], ...p.skipSample.map((s, i) => [i + 1, s.reason, RULE_IN_LIST[s.reason as SkipReason], s.link, s.field, s.note, s.term, s.rowId, s.words, s.genus, s.page])]));
writeFileSync(`${outDir}/unmatched-100.tsv`, head + tsv([['#', 'record', 'field', 'note', 'genus', 'page'], ...p.unmatchedSample.map((u, i) => [i + 1, u.link, u.field, u.note, u.genus, u.page])]));
writeFileSync(`${outDir}/hits-by-row.tsv`, head + tsv([['row', 'term', 'group', 'language', 'pattern', 'endings', 'counted hits'], ...m.rows.map((r) => [r.id, r.term, r.group, r.lang, r.pattern, r.endings, p.byRow.get(r.id) ?? 0])]));
writeFileSync(`${outDir}/ten-pages.md`, head + tenPages(p.pageRows, seed).join('\n'));
console.log(`r300: ${pages.size} pilot pages, ${rows.length} note rows; ${p.hits.length} counted hits, ${p.sample.length} sampled; ${p.skips.length} skips; ${p.unmatched.length} unmatched notes; ${outDir}`);
