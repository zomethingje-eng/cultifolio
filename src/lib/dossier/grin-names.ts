/**
 * Round 298 (DATA-1, the reviewer's reply 11, part 7): GRIN Taxonomy's English common names in the search.
 *
 * GRIN's archive gives common names for about sixteen thousand of the site's species. A name of GRIN's that the index
 * does not already hold for the species is added to the entry's other common names (`commons`), after the names it
 * holds, so the search finds the page by it and a search row reads it as it reads any common name. It is shown as GRIN
 * writes it ("crape-myrtle"); whether the index holds it already is asked with case, hyphens, spacing, apostrophes and
 * accents set aside (`nameKey`, the index's own rule for one name written two ways). The species page is not changed:
 * it reads its own file, and no species file is written.
 *
 * The names are read from GRIN's archive once, matched to pages by the site's name rule (the list loader's, the
 * decision D28) and kept in a file of the repository, `scripts/grin-names.txt`, which the index is then written from:
 * the index step reads no archive and asks no service. A page that joined the index after the file was made has no
 * name from GRIN until the file is made again (/about/data says the day).
 *
 * Left out, each counted in the index step's line:
 * - (round 308) a name the names rule holds (`$core/names-rule`): one holding a word on its short list of slurs (rule);
 * - a name the index already holds for the species (held);
 * - a name on the excluded list below, or on the list of names waiting for the owner's answer (excluded, waiting);
 * - the species' own scientific name or one of its older names written as a common one (own);
 * - a second spelling of a name GRIN has already given the species (twice);
 * - what is no name: empty, longer than 60 characters, or holding a control character or an angle bracket (odd).
 * The names file holds every English name GRIN gives a page, the excluded ones too: a name is kept out here, when the
 * index is written, so the step's line counts it and a change of either list needs the index step alone.
 */
import { nameKey } from './index-entry';
import { slurName } from '../core/names-rule';

/** The names file, from the repository's root. Hashed with the builder's code by the index's stamp (a file at the top of scripts/). */
export const GRIN_NAMES_FILE = 'scripts/grin-names.txt';
/** What /about/data states of the file: the day it was made and its counts that day. Written with the file. */
export const GRIN_NAMES_ON_FILE = 'src/lib/dossier/grin-names-on.json';
/** The row's cut on the species page: this many English names, then how many more. */
export const GRIN_NAMES_SHOWN = 5;

/**
 * Names of GRIN's that are not added to the search, in two lists. `GRIN_EXCLUDED`: the names the owner has excluded,
 * each with his reason and the day. `GRIN_WAITING`: names put to him that he has not yet ruled on, kept out until he
 * has (a name leaves this list for the other, or for the search). Neither is a statement that GRIN holds no other
 * name a reader would object to (rule 2): the candidates were found by a search of GRIN's English names for a fixed
 * list of words (`scripts/grin-names.ts` holds the words and prints every name they find), and a word not on that
 * list was not looked for. A name is compared as the index compares names (`nameKey`), so it is kept out of every
 * page it names. A name the index holds from another source is not removed by either list.
 */
export interface GrinExcluded { name: string; why: string; day: string }
// The owner's rulings of 17 December 2026 on the eight candidates of that day that would have entered the search
// (scripts/grin-names.ts found them): five out for good, three ("bushman's-poison", "bastard-teak", "bastard eurabbie")
// searched as any name of GRIN's is. Round 308: the five (four holding "kaffir", one "squaw", on Jubaeopsis afra,
// Harpephyllum afrum, Clivia miniata and Peraphyllum ramosissimum) are held by the names rule (`$core/names-rule`), which
// keeps them out of every source, so they left this list (r308a holds the rule to each). The list stays for a name the
// owner excludes for another reason.
export const GRIN_EXCLUDED: readonly GrinExcluded[] = [];
/** Names put to the owner that he has not ruled on. None: he ruled on all eight of 17 December 2026 that day. */
export const GRIN_WAITING: readonly GrinExcluded[] = [];
/** GRIN's version as the pages say it (the card's, src/lib/dossier/list-cards.ts; r298a holds the two to one). */
export const GRIN_VERSION = 'version of 13 December 2026';
/** The two lists' counts in a sentence each, for /about/data: true of the lists whatever they hold. */
export const excludedWords = (n: number): string => (n === 0 ? 'No name of GRIN\'s has been excluded by the site\'s owner.' : n === 1 ? 'One name of GRIN\'s is kept out of the search: the site\'s owner has excluded it.' : `${n.toLocaleString('en-US')} names of GRIN's are kept out of the search: the site's owner has excluded them.`);
export const waitingWords = (n: number): string => (n === 0 ? 'None is waiting for his answer.' : n === 1 ? 'One more is kept out until he has ruled on it.' : `${n.toLocaleString('en-US')} more are kept out until he has ruled on them.`);
/** What scripts/grin-names.ts writes beside the names file (`GRIN_NAMES_ON_FILE`); `day` null until the file has been made. */
export interface GrinOn { version: string | null; day: string | null; names: number; pages: number; indexPages: number }
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** The day the file was read and what it gave that day, for /about/data: a dated statement, so it stays true as the reference grows. '' before the file is made. */
export function grinReadWords(on: GrinOn): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(on.day ?? '');
  if (!m || !MONTHS[Number(m[2]) - 1] || !on.version) return '';
  const f = (x: number) => x.toLocaleString('en-US');
  return `GRIN's file, ${on.version}, was read on ${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}: it gave ${f(on.names)} English names for ${f(on.pages)} of the ${f(on.indexPages)} pages the reference had that day. A page added since has none of GRIN's names until the file is read again.`;
}
/** Both lists as the rule reads them: a name's key, and which list holds it. */
export type GrinOut = ReadonlyMap<string, 'excluded' | 'waiting'>;
export const grinOut = (excluded: readonly { name: string }[] = GRIN_EXCLUDED, waiting: readonly { name: string }[] = GRIN_WAITING): GrinOut =>
  new Map<string, 'excluded' | 'waiting'>([...waiting.map((x) => [nameKey(x.name), 'waiting'] as const), ...excluded.map((x) => [nameKey(x.name), 'excluded'] as const)]);
const OUT = grinOut();
/** Whether a name is kept out of the search and off the page, by either list or by the names rule (round 308). */
export const grinExcluded = (name: string, out: GrinOut = OUT): boolean => slurName(name) || out.has(nameKey(name));

/** Whether GRIN's value can be a name at all: some letters, one line, no markup, not longer than a name is. */
export const grinNameOdd = (name: string): boolean => !name.trim() || name.length > 60 || /[\u0000-\u001f\u007f<>]/.test(name) || !/\p{L}/u.test(name);

/** What of an index entry the rule reads. */
export interface GrinHeld { name: string; common?: string; commons?: string[]; spellings?: string[]; syn?: string[]; older?: string[]; kew?: string[]; hom?: string[] }
export interface GrinAdds { add: string[]; rule: number; held: number; excluded: number; waiting: number; own: number; twice: number; odd: number }

/** GRIN's English names of one species that the index gains, in GRIN's order, and how many are left out and why. */
export function grinAdds(e: GrinHeld, names: readonly string[], list: GrinOut = OUT): GrinAdds {
  const out: GrinAdds = { add: [], rule: 0, held: 0, excluded: 0, waiting: 0, own: 0, twice: 0, odd: 0 };
  const held = new Set([e.common, ...(e.commons ?? []), ...(e.spellings ?? [])].filter((x): x is string => !!x).map(nameKey));
  const own = new Set([e.name, ...(e.syn ?? []), ...(e.older ?? []), ...(e.kew ?? []), ...(e.hom ?? [])].map((n) => nameKey(n.replace(/×\s*/g, ''))));
  const seen = new Set<string>();
  for (const raw of names) {
    const name = raw.trim(), k = nameKey(name);
    if (grinNameOdd(name) || !k) out.odd++;
    else if (slurName(name)) out.rule++;
    else if (list.has(k)) out[list.get(k)!]++;
    else if (held.has(k)) out.held++;
    else if (own.has(k)) out.own++;
    else if (seen.has(k)) out.twice++;
    else { seen.add(k); out.add.push(name); }
  }
  return out;
}

/** The names file as read: what it was made from, and each page's English names in GRIN's order. */
export interface GrinNames { version: string; day: string; sha256: string; pages: Map<string, string[]> }

/**
 * The file: lines of "# key: value" (version, day, sha256, and the counts of the run that made it, which are read by
 * people), then a line a page: its key, a tab, and its names with a tab between them. Null where the text is not that.
 */
export function parseGrinNames(text: string): GrinNames | null {
  const head: Record<string, string> = {};
  const pages = new Map<string, string[]>();
  for (const line of text.split(/\r?\n/)) {
    if (!line) continue;
    const h = /^# ([a-z0-9-]+): (.*)$/.exec(line);
    if (h) { head[h[1]] = h[2]; continue; }
    if (line.startsWith('#')) continue;
    const [key, ...names] = line.split('\t');
    if (!/^[kg][1-9][0-9]*$/.test(key) || !names.length || pages.has(key)) return null;
    pages.set(key, names);
  }
  if (!head.version || !/^\d{4}-\d{2}-\d{2}$/.test(head.day ?? '') || !/^[0-9a-f]{64}$/.test(head.sha256 ?? '')) return null;
  return { version: head.version, day: head.day, sha256: head.sha256, pages };
}

/** The file's text, pages by key so that a file made twice from the same archive and index is the same file. */
export function grinNamesText(head: { version: string; day: string; sha256: string; notes?: readonly string[] }, pages: ReadonlyMap<string, readonly string[]>): string {
  const keys = [...pages.keys()].sort((a, b) => (a[0] === b[0] ? Number(a.slice(1)) - Number(b.slice(1)) : a < b ? -1 : 1));
  return [
    '# GRIN Taxonomy\'s English common names by page, as GRIN writes them and in its order (round 298). Made by scripts/grin-names.ts; read by the index step.',
    `# version: ${head.version}`, `# day: ${head.day}`, `# sha256: ${head.sha256}`,
    ...(head.notes ?? []).map((n) => `# ${n.replace(/[\r\n]+/g, ' ')}`),
    ...keys.map((k) => [k, ...pages.get(k)!].join('\t'))
  ].join('\n') + '\n';
}

/**
 * The index's entries with GRIN's names added to `commons`, and the counts for the step's line. An entry that gains
 * none is the object it was. `commons` keeps its own names first, so a name the index held ranks as it did.
 */
export interface GrinCount { read: number; pagesRead: number; entered: number; pages: number; rule: number; held: number; excluded: number; waiting: number; own: number; twice: number; odd: number; noPage: number }
export function addGrinNames<E extends GrinHeld & { key: string }>(index: readonly E[], g: GrinNames, list: GrinOut = OUT): { index: E[]; count: GrinCount } {
  const count: GrinCount = { read: 0, pagesRead: g.pages.size, entered: 0, pages: 0, rule: 0, held: 0, excluded: 0, waiting: 0, own: 0, twice: 0, odd: 0, noPage: 0 };
  for (const names of g.pages.values()) count.read += names.length;
  const keys = new Set(index.map((e) => e.key));
  for (const [k, names] of g.pages) if (!keys.has(k)) count.noPage += names.length;
  const out = index.map((e) => {
    const names = g.pages.get(e.key);
    if (!names) return e;
    const a = grinAdds(e, names, list);
    count.rule += a.rule; count.held += a.held; count.excluded += a.excluded; count.waiting += a.waiting; count.own += a.own; count.twice += a.twice; count.odd += a.odd;
    if (!a.add.length) return e;
    count.entered += a.add.length; count.pages++;
    // In the entry's own place: `commons` where it stands, or after `common`, or after `family`, so an index written
    // again differs from the last only where a name does.
    const o: Record<string, unknown> = {};
    const commons = [...(e.commons ?? []), ...a.add];
    const after = e.commons ? 'commons' : e.common ? 'common' : 'family' in e ? 'family' : 'name';
    for (const [key, v] of Object.entries(e)) { if (key === 'commons') { o.commons = commons; continue; } o[key] = v; if (key === after) o.commons = commons; }
    return o as E;
  });
  return { index: out, count };
}

const n = (x: number) => x.toLocaleString('en-GB');
/** The index step's line: counts a reader of the log can check against the file's own. */
export function grinLine(c: GrinCount, g: GrinNames): string {
  return `GRIN's common names (${GRIN_NAMES_FILE}: ${g.version}, read ${g.day}): ${n(c.read)} English names of ${n(c.pagesRead)} pages read; ${n(c.entered)} entered on ${n(c.pages)} pages; left out: ${n(c.rule)} by the names rule, ${n(c.held)} the index already holds, ${n(c.excluded)} excluded, ${n(c.waiting)} waiting for the owner's answer, ${n(c.own)} the plant's own scientific name, ${n(c.twice)} a second spelling, ${n(c.odd)} no name, ${n(c.noPage)} of a page no longer in the index`;
}
