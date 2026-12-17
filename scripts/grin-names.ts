/**
 * Round 298: GRIN Taxonomy's English common names, read once from its archive and written as the file the index step
 * reads (src/lib/dossier/grin-names.ts says what the index does with them).
 *
 *   node --import tsx scripts/grin-names.ts <bulk dir> <corpus dir: static/s/v3> [--write] [--report <file.md>] [--sizes] [--waiting <file.ts>] [--index-out <file.json>] [--day YYYY-MM-DD]
 *
 * It reads <bulk>/data1/09-grin/grin.zip, held to the size and sha-256 the card states (the list loader's guard),
 * matches GRIN's accepted species to the index's pages by the site's name rule (the list loader's: the exact name, the
 * name with Kew's author, a homotypic synonym; a name that fits two species is not taken), and prints the counts.
 * With --write it writes scripts/grin-names.txt in the tree it is run from (a page's key and its English names as GRIN
 * writes them, in GRIN's order, less what is no name) and src/lib/dossier/grin-names-on.json (the day and the counts
 * /about/data states). It asks no service; without a flag that names a file it writes nothing at all.
 *
 * With --report: a file for the owner and the reviewer:
 * - the header of VernacularName.tsv (whether GRIN marks a preferred name is read from it, not assumed);
 * - the candidates for the excluded list: every English name of an accepted species that holds one of the words
 *   below, with its species, whether that species has a page and whether the index already holds the name from
 *   another source. THE WORDS LOOKED FOR ARE THESE AND NO OTHERS: a name a reader would object to that holds none of
 *   them is not found by this search, and the report says so;
 * - what the names add: pages that gain a name, names entered, names left out and why.
 * With --sizes: the search files built from the index as it is and with GRIN's names added, each kind's bytes, raw and
 * gzipped (the same build the index step runs, `buildSearchFiles`; about a minute each).
 * With --waiting: the candidates that would enter the search, as lines for `GRIN_WAITING`, written to that file.
 * With --index-out: the index with GRIN's names added, written to that file (for scripts/about-examples.ts --check).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { unzipSync, strFromU8 } from 'fflate';
import { LIST_CARDS } from '../src/lib/dossier/list-cards';
import { addGrinNames, grinAdds, grinExcluded, grinLine, grinNamesText, parseGrinNames, GRIN_EXCLUDED, GRIN_NAMES_FILE, GRIN_NAMES_ON_FILE, GRIN_WAITING, type GrinHeld } from '../src/lib/dossier/grin-names';
import { nameKey } from '../src/lib/dossier/index-entry';
import { buildSearchFiles } from '../src/lib/core/search-files';
import { prepare } from '../src/lib/core/search';
import { md5 } from '../src/lib/dossier/md5';
import { loadKewAll } from './lists/list-lib';
import { describe, loadSource, type PageEntry } from './lists/loader';
import { grinNamesForSearch } from './lists/descriptions';

/**
 * The words the candidates are found by, each as a whole word or the start of one, whatever its case. A fixed list,
 * written by hand: words that are slurs for peoples in English, or are widely read as one. It finds candidates for the
 * owner to rule on; it is not a list of what is excluded, and not a claim that these are all.
 */
export const CANDIDATE_WORDS = ['kaffir', 'kafir', 'caffre', 'kaffer', 'nigger', 'niggerhead', 'negro', 'darky', 'darkie', 'squaw', 'hottentot', 'bushman', 'bushmen', 'jew', 'jews', 'gypsy', 'gipsy', 'coolie', 'injun', 'redskin', 'eskimo', 'chinaman', 'jap', 'dago', 'paddy', 'mongol', 'mulatto', 'papoose', 'savage', 'heathen', 'whore', 'bastard', 'bitch', 'piss', 'arse'] as const;
/**
 * Those of them looked for as a whole word only: as the start of a word they find "Japanese", "jewel", "Mongolian",
 * "arsenic", which are no candidates (the first run on the real file, 17 December 2026, found four names of
 * "Japanese ..." among the twelve that would enter).
 */
export const CANDIDATE_WHOLE: readonly string[] = ['jap', 'jew', 'jews', 'mongol', 'dago', 'arse'];
const CANDIDATE = new RegExp(`(?:^|[^\\p{L}])(?:(${CANDIDATE_WORDS.filter((w) => !CANDIDATE_WHOLE.includes(w)).join('|')})|(${CANDIDATE_WHOLE.join('|')})(?!\\p{L}))`, 'iu');

const args = process.argv.slice(2);
const FLAGS = ['--report', '--day', '--waiting', '--index-out'];
const flag = (name: string): string | null => { const i = args.indexOf(name); return i >= 0 ? (args[i + 1] ?? null) : null; };
const [bulk, corpus] = args.filter((a: string, i: number) => !a.startsWith('--') && !FLAGS.includes(args[i - 1] ?? ''));
if (!bulk || !corpus) { console.error('usage: node --import tsx scripts/grin-names.ts <bulk dir> <corpus dir> [--write] [--report <file.md>] [--sizes] [--waiting <file.ts>] [--index-out <file.json>] [--day YYYY-MM-DD]'); process.exit(2); }
const day = flag('--day') ?? new Date().toISOString().slice(0, 10);
const n = (x: number) => x.toLocaleString('en-GB');
const say = (s: string) => console.log(`grin-names: ${s}`);

const [d] = describe(LIST_CARDS, [grinNamesForSearch], 'open', ['grin-names']);
type Entry = PageEntry & GrinHeld & { key: string; slug?: string };
const index = JSON.parse(readFileSync(join(corpus, 'index.json'), 'utf8')) as Entry[];
say(`${d.card.source}, ${d.card.version}; ${n(index.length)} pages of the index; day read ${day}`);
const kew = await loadKewAll(bulk);
const l = await loadSource(d, bulk, kew, index);
const c = l.count;
say(`${n(c.rows)} names of accepted species in every language, of ${n(c.names)} species; pages: ${n(c.taken)} with an English name, ${n(c.quiet)} held with none in English, ${n(c.none)} with no entry, ${n(c.notMatched)} not matched, ${n(c.notAsked)} not asked`);
say(`names taken: ${n(c.how.exact)} by the exact name, ${n(c.how.author)} by the name with Kew's author, ${n(c.how.homotypic)} by a homotypic synonym; not taken: ${Object.entries(c.refused).map(([k, v]) => `${n(v)} ${k}`).join('; ') || 'none'}`);

const pages = new Map<string, string[]>();
for (const [key, e] of l.entries) if (typeof e === 'string') pages.set(key, e.split('\t'));
const file = d.card.files[0];
const head = { version: d.card.version, day, sha256: file.sha256 };
const names = parseGrinNames(grinNamesText(head, pages));
if (!names) throw new Error('the names as written do not read back: nothing written');
const { index: after, count } = addGrinNames(index, names);
say(grinLine(count, names));
const gainNone = index.filter((e) => !e.common && !(e.commons ?? []).length && grinAdds(e, pages.get(e.key) ?? []).add.length).length;
say(`${n(gainNone)} of the ${n(count.pages)} pages that gain a name hold no English name now`);
const shared = new Map<string, number>();
for (const e of index) if (pages.has(e.key)) for (const x of new Set(grinAdds(e, pages.get(e.key)!).add.map(nameKey))) shared.set(x, (shared.get(x) ?? 0) + 1);
const sharedNames = [...shared.values()].filter((v) => v > 1).length;
say(`${n(shared.size)} distinct names entered; ${n(sharedNames)} of them on more than one page (a search for one lists every species it names)`);

const notes = [`made: ${n(count.read)} English names of ${n(pages.size)} pages, of ${n(index.length)} pages in the index that day`];
if (args.includes('--write')) {
  writeFileSync(GRIN_NAMES_FILE, grinNamesText({ ...head, notes }, pages));
  writeFileSync(GRIN_NAMES_ON_FILE, JSON.stringify({ version: head.version, day, names: count.read, pages: pages.size, indexPages: index.length }, null, 1) + '\n');
  say(`written: ${GRIN_NAMES_FILE}, ${n(pages.size)} pages; ${GRIN_NAMES_ON_FILE}`);
} else say(`not written (no --write): ${GRIN_NAMES_FILE} would hold ${n(pages.size)} pages`);
const indexOut = flag('--index-out');
if (indexOut) { writeFileSync(indexOut, JSON.stringify(after)); say(`the index with GRIN's names: ${indexOut}`); }

const report: string[] = [];
const out = flag('--report'), waitingOut = flag('--waiting');
if (out || waitingOut) {
  // The archive's own header, and every English name of an accepted species, matched to a page or not.
  const z = unzipSync(new Uint8Array(readFileSync(join(bulk, 'data1', d.reader.folder, file.file))), { filter: (f) => f.name === 'VernacularName.tsv' });
  const header = strFromU8(z['VernacularName.tsv']).split(/\r?\n/, 4);
  const rows = await grinNamesForSearch.rows(join(bulk, 'data1', d.reader.folder));
  const keyOf = new Map<string, string>();
  for (const [key, list] of pages) for (const x of list) keyOf.set(`${nameKey(x)}\u0000${key}`, key);
  const pageOf = new Map(index.map((e) => [e.name.replace(/×\s*/g, '').toLowerCase(), e] as const));
  const cand = new Map<string, { name: string; species: string[]; onPage: number; heldElsewhere: number; word: string; enters: number }>();
  let english = 0;
  for (const r of rows) {
    const i = r.fact.indexOf('\u0001'), lang = r.fact.slice(0, i), name = r.fact.slice(i + 1);
    if (lang !== 'eng') continue;
    english++;
    const m = CANDIDATE.exec(name);
    if (!m) continue;
    const k = nameKey(name), x = cand.get(k) ?? { name, species: [], onPage: 0, heldElsewhere: 0, word: (m[1] ?? m[2]).toLowerCase(), enters: 0 };
    if (!x.species.includes(r.name)) {
      x.species.push(r.name);
      const e = pageOf.get(r.name.toLowerCase());
      if (e) { x.onPage++; if ([e.common, ...(e.commons ?? []), ...(e.spellings ?? [])].some((h) => h && nameKey(h) === k)) x.heldElsewhere++; else if ((pages.get(e.key) ?? []).some((h) => nameKey(h) === k)) x.enters++; }
    }
    cand.set(k, x);
  }
  const list = [...cand.values()].sort((a, b) => (a.word === b.word ? (a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1) : a.word < b.word ? -1 : 1));
  report.push(`# GRIN's common names for the search: what was read (round 298, ${day})`, '',
    `${d.card.source}, ${d.card.version} (${file.file}, sha-256 ${file.sha256.slice(0, 12)}…).`, '',
    '## The archive\'s header for common names', '', 'The first lines of VernacularName.tsv as the archive holds them:', '', '```', ...header.map((h) => h.slice(0, 400)), '```', '',
    '## What the names add to the search', '',
    `- ${grinLine(count, names)}.`,
    `- ${n(gainNone)} of the ${n(count.pages)} pages that gain a name hold no English name now.`,
    `- ${n(shared.size)} distinct names entered; ${n(sharedNames)} of them name more than one species here.`,
    `- Pages: ${n(c.taken)} with an English name of GRIN's, ${n(c.quiet)} held with none in English, ${n(c.notMatched)} not matched by the name rule, ${n(c.notAsked)} not asked.`, '',
    '## Candidates for the excluded list', '',
    `**How they were found.** Every English name GRIN gives an accepted species (${n(english)} names) was searched for these ${CANDIDATE_WORDS.length} words, in any case, each as a whole word or the start of one, but ${CANDIDATE_WHOLE.join(', ')} as a whole word only (as the start of a word they find "Japanese", "jewel", "Mongolian", "arsenic"): ${CANDIDATE_WORDS.join(', ')}. **These are the names that search finds, not every name a reader might object to:** a word not on that list was not looked for. A name is a candidate because it holds the word; whether it is excluded is the owner's to say. Until he has, every candidate that would enter the search is kept out of it.`, '',
    `${n(list.length)} names. "Pages" is how many of its species have a page here by the species' own name; "would enter" is on how many of those the name would be new to the search; "already searched" is on how many the index holds the same name from another source, which neither list removes. Kept out now: ${list.filter((x) => grinExcluded(x.name)).length} of them (excluded ${GRIN_EXCLUDED.length}, waiting ${GRIN_WAITING.length}).`, '',
    '| Name, as GRIN writes it | Word | Species | Pages | Would enter | Already searched |', '|---|---|---|---:|---:|---:|',
    ...list.map((x) => `| ${x.name.replace(/\|/g, '/')} | ${x.word} | ${x.species.slice(0, 4).map((s) => `*${s}*`).join(', ')}${x.species.length > 4 ? ` and ${x.species.length - 4} more` : ''} | ${x.onPage} | ${x.enters} | ${x.heldElsewhere} |`), '');
  if (waitingOut) {
    const q = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
    writeFileSync(waitingOut, list.filter((x) => x.enters).map((x) => `  { name: ${q(x.name)}, why: ${q(`holds "${x.word}"; GRIN gives it to ${x.species.slice(0, 2).join(' and ')}${x.species.length > 2 ? ` and ${x.species.length - 2} more` : ''}`)}, day: ${q(day)} },`).join('\n') + '\n');
    say(`${list.filter((x) => x.enters).length} candidates that would enter the search, as lines for GRIN_WAITING: ${waitingOut}`);
  }
}

if (args.includes('--sizes')) {
  const weigh = (idx: Entry[]) => {
    const t = performance.now();
    let raw = 0, gz = 0, files = 0;
    const add = (body: string) => { raw += Buffer.byteLength(body); gz += gzipSync(body).length; files++; };
    const b = buildSearchFiles(idx as never[], prepare(idx as never[]), md5, (_h, body) => add(body));
    for (const body of b.named.values()) add(body);
    return { raw, gz, files, s: Math.round((performance.now() - t) / 1000) };
  };
  const a = weigh(index), b = weigh(after);
  const pct = (x: number, y: number) => `${y >= x ? '+' : ''}${(((y - x) / x) * 100).toFixed(2)}%`;
  const lines = [
    `the search files from the index as it is: ${n(a.files)} files, ${n(a.raw)} B, ${n(a.gz)} B gzipped (built in ${a.s} s)`,
    `with GRIN's names: ${n(b.files)} files, ${n(b.raw)} B (${pct(a.raw, b.raw)}), ${n(b.gz)} B gzipped (${pct(a.gz, b.gz)}) (built in ${b.s} s)`
  ];
  for (const s of lines) say(s);
  report.push('## The search files\' size, before and after', '', ...lines.map((s) => `- ${s[0].toUpperCase()}${s.slice(1)}.`), '');
}
if (out) { writeFileSync(out, report.join('\n') + '\n'); say(`report written: ${out}`); }
