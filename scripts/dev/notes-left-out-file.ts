/**
 * Round 349 (D165): the build's fixed file of records whose own notes say the plant was planted or tended
 * (`src/lib/dossier/notes-left-out.ts`), made once from round 347's pass of word list 1.6 over the site's two GBIF
 * downloads: the archive the build reads (`bulk/download.json`) and the SQL download of the species GBIF's search serves
 * (`bulk/data1-counts/gbif-request-data1-r292.json`, its keys; DOI 10.15468/dl.kxksma).
 *
 *   npx tsx scripts/dev/notes-left-out-file.ts --taken <dir of the pass> [--bulk bulk] [--sql-doi 10.15468/dl.kxksma]
 *
 * Reads `taken-dwca.tsv` and `taken-sql.tsv` (habitat-leave-out-count.ts --version 1.6), keeps each GBIF id once with its
 * row's word (an id both files hold is the archive's), and writes `<bulk>/notes-left-out-<download key>.tsv` and prints its
 * sha256. Refuses a taken row that is not one of the list's 21 "leave out" rows, and an existing file: a new list is a new
 * round. Reads nothing from the network.
 */
import { createReadStream, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { createHash } from 'node:crypto';
import { NOTES_LIST, NOTES_FORMAT, NOTES_WORDS, parseNotesFile } from '../../src/lib/dossier/notes-left-out';

const args = process.argv.slice(2);
const opt = (k: string, d?: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const taken = opt('--taken');
const bulk = opt('--bulk', 'bulk')!;
const sqlDoi = opt('--sql-doi', '10.15468/dl.kxksma')!;
if (!taken) { console.error('usage: --taken <dir of the pass> [--bulk bulk] [--sql-doi 10.15468/dl.kxksma]'); process.exit(2); }

const meta = JSON.parse(readFileSync(`${bulk}/download.json`, 'utf8')) as { key: string; doi: string };
const out = `${bulk}/notes-left-out-${meta.key}.tsv`;
if (existsSync(out)) { console.error(`${out} is there already: a new list is a new round; nothing written`); process.exit(2); }
const request = JSON.parse(readFileSync(`${bulk}/data1-counts/gbif-request-data1-r292.json`, 'utf8')) as { sql: string };
const searchKeys = [...new Set([...request.sql.matchAll(/'(\d+)'/g)].map((m) => +m[1]))].sort((a, b) => a - b);

const words = new Map<number, string>();
let lines = 0;
for (const tag of ['dwca', 'sql']) {
  const rl = createInterface({ input: createReadStream(`${taken}/taken-${tag}.tsv`, 'utf8'), crlfDelay: Infinity });
  let head = true;
  for await (const line of rl) {
    if (head) { head = false; if (!line.startsWith('gbifID\tpages\trow\t')) throw new Error(`taken-${tag}.tsv: not a taken file`); continue; }
    if (!line) continue;
    lines++;
    const [id, , row] = line.split('\t');
    const w = NOTES_WORDS[row.split(' ')[0]];
    if (!w) throw new Error(`taken-${tag}.tsv: row "${row}" is not one of word list ${NOTES_LIST}'s "leave out" rows (GBIF id ${id})`);
    if (!words.has(+id)) words.set(+id, w);
  }
}
const ids = [...words.keys()].sort((a, b) => a - b);
const text = [
  NOTES_FORMAT,
  `# list\t${NOTES_LIST}`,
  `# source\tround 347's pass of word list ${NOTES_LIST} (round 349, ${new Date().toISOString().slice(0, 10)}) over GBIF downloads ${meta.doi} and ${sqlDoi}: every record whose habitat, occurrence remarks or field notes hit one of the list's 21 leave-out rows`,
  `# download\t${meta.doi}`,
  `# search-download\t${sqlDoi}\t${searchKeys.join(',')}`,
  'gbifID\tword',
  ...ids.map((id) => `${id}\t${words.get(id)}`),
  ''
].join('\n');
const sha256 = createHash('sha256').update(text).digest('hex');
parseNotesFile(text, sha256); // the build's own reader, before anything is written
writeFileSync(out, text);
const by = new Map<string, number>();
for (const w of words.values()) by.set(w, (by.get(w) ?? 0) + 1);
console.log(`${out}: ${ids.length} records (${lines} taken lines), ${searchKeys.length} search keys; ${[...by].sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w} ${n}`).join(', ')}`);
console.log(`sha256 ${sha256}`);
