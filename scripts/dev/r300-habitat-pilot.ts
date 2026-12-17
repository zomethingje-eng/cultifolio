/**
 * Round 300: the habitat words' pilot, from the pass's notes files (never the archive).
 *
 *   npx tsx scripts/dev/r300-habitat-pilot.ts --notes bulk/data1-counts/habitat/notes-dwca.tsv [--notes <another>]
 *       --out "<hand-off folder>/r300-pilot" [--list scripts/lists/habitat-words-standin.json] [--pages static/s/v3]
 *       [--window 4] [--two-languages term|language] [--sample even|random] [--n 300] [--seed 300]
 *
 * Writes coverage.md (by genus), pages.tsv (each page with notes: counts, state, line, quotations), hits.tsv (the
 * sample for the hand check: note, record link, term, language) and unmatched.tsv (notes that matched nothing, with how
 * many records hold each). Every file opens with the stand-in mark, when the list is one, and the settings.
 */
import { readFileSync, writeFileSync, mkdirSync, createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { noteRow, NOTES_HEADER, type NoteRow } from '../../src/lib/dossier/habitat-records';
import { DEFAULT_SETTINGS, type WordList, type MatchSettings } from '../../src/lib/dossier/habitat-words';
import { pilot, outputHead, PILOT_GENERA, DEFAULT_SAMPLE, type SampleSettings } from '../lists/habitat-pilot';

const args = process.argv.slice(2);
const opt = (k: string, d?: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const all = (k: string) => args.flatMap((a, i) => (a === k ? [args[i + 1]] : []));
const notesFiles = all('--notes'), outDir = opt('--out');
if (!notesFiles.length || !outDir) { console.error('usage: --notes <file> [--notes <file>] --out <dir> [--list file] [--pages dir] [--window N] [--two-languages term|language] [--sample even|random] [--n N] [--seed N]'); process.exit(2); }
const list = JSON.parse(readFileSync(opt('--list', 'scripts/lists/habitat-words-standin.json')!, 'utf8')) as WordList;
const m: MatchSettings = { window: Number(opt('--window', String(DEFAULT_SETTINGS.window))), twoLanguages: opt('--two-languages', DEFAULT_SETTINGS.twoLanguages) as MatchSettings['twoLanguages'] };
const s: SampleSettings = { n: Number(opt('--n', String(DEFAULT_SAMPLE.n))), how: opt('--sample', DEFAULT_SAMPLE.how) as SampleSettings['how'], seed: Number(opt('--seed', String(DEFAULT_SAMPLE.seed))) };
if (!['term', 'language'].includes(m.twoLanguages) || !['even', 'random'].includes(s.how) || !(m.window >= 0) || !(s.n > 0)) { console.error('r300: a setting is not one the pilot knows'); process.exit(2); }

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
const p = pilot(rows, pages, list, m, s);
const head = outputHead(list, m, s);
const tsv = (xs: Array<Array<string | number>>) => xs.map((x) => x.map((v) => String(v).replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n') + '\n';
mkdirSync(outDir, { recursive: true });
const t = p.genera.reduce((a, g) => ({ pages: a.pages + g.pages, withNotes: a.withNotes + g.withNotes, records: a.records + g.records, collections: a.collections + g.collections, withHit: a.withHit + g.withHit }), { pages: 0, withNotes: 0, records: 0, collections: 0, withHit: 0 });
writeFileSync(`${outDir}/coverage.md`, [
  ...head, '', `# Round 300's pilot: coverage`, '', `Read from ${notesFiles.join(', ')}. A collection is one collector, number and day across herbaria.`, '',
  '| Genus | Pages | Pages with a note | Records with a note | Collections | Collections with a hit | Nothing (<3) | Quotations only (3 to 9) | Line (10+) |', '|---|---:|---:|---:|---:|---:|---:|---:|---:|',
  ...p.genera.map((g) => `| *${g.genus}* | ${g.pages} | ${g.withNotes} | ${g.records} | ${g.collections} | ${g.withHit} | ${g.nothing} | ${g.quotations} | ${g.line} |`),
  `| All | ${t.pages} | ${t.withNotes} | ${t.records} | ${t.collections} | ${t.withHit} | | | |`, '',
  `Counted hits: ${p.hits.length}; in the sample: ${p.sample.length}. Notes that matched nothing: ${p.unmatched.length} distinct texts.`, ''
].join('\n'));
writeFileSync(`${outDir}/pages.tsv`, head.join('\n') + '\n' + tsv([['genus', 'page', 'name', 'records', 'collections', 'with a hit', 'state', 'line', 'quotation 1', 'link 1', 'quotation 2', 'link 2'], ...p.pageRows.map((r) => {
  const q = 'quotations' in r.habitat ? r.habitat.quotations : [];
  return [r.genus, r.page, r.name, r.records, r.collections, r.withHit, r.habitat.state, r.habitat.state === 'line' ? r.habitat.line ?? '(no term mentioned)' : '', q[0]?.words ?? '', q[0]?.link ?? '', q[1]?.words ?? '', q[1]?.link ?? ''];
})]));
writeFileSync(`${outDir}/hits.tsv`, head.join('\n') + '\n' + tsv([['#', 'right? (y/n)', 'genus', 'page', 'term', 'shown as', 'language', 'group', 'matched', 'note', 'record'], ...p.sample.map((h, i) => [i + 1, '', h.genus, h.page, h.term, h.shown, h.lang, h.group, h.matched, h.note, h.link])]));
writeFileSync(`${outDir}/unmatched.tsv`, head.join('\n') + '\n# Notes of the pilot\'s pages that matched no word. A model may propose words from these for the reviewer; nothing proposed reaches a page (rule 2).\n' + tsv([['records', 'note', 'an example record'], ...p.unmatched.map(([note, u]) => [u.n, note, u.example.link])]));
console.log(`r300: ${pages.size} pilot pages, ${rows.length} note rows; ${p.hits.length} counted hits, ${p.sample.length} sampled; ${p.unmatched.length} unmatched notes; ${outDir}`);
