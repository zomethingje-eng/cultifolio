/**
 * The names GBIF holds under a page's older names: which to read, and GBIF's answers (round 427; the reviewer's reply 131,
 * part 5). `--fill older-names` of the builder writes them onto the pages, by the rule of `src/lib/dossier/older-names.ts`.
 *
 *   npx tsx scripts/older-names.ts --bulk bulk            # makes the list, then asks GBIF what it has not been asked
 *   npx tsx scripts/older-names.ts --bulk bulk --list     # the list alone, nothing asked
 *   npx tsx scripts/older-names.ts --bulk bulk --count    # prints what the list would hold; writes and asks nothing
 *   npx tsx scripts/build-dossiers.ts --fill older-names --bulk bulk --ask   # the daily plan's: both of the above, then the fill
 *
 * The list, `<bulk>/older-names/usages.json`: for every page with no English name of its own, and a Kew entry, GBIF's usages
 * of the entry's own name and of the names Kew files under it as homotypic synonyms, at species rank alone. A usage is
 * taken where its canonical name is Kew's name letter for letter and its author is Kew's (letters alone compared, so
 * spaces, full stops and accents make no difference); one by another author is left out and counted (rule 3). Never the
 * page's own GBIF key, which its build asked. Read from `wcvp_names.csv`, GBIF's backbone file (`backbone/simple.txt.gz`)
 * and the pages' files, each streamed; a minute or two.
 *
 * The answers, `<bulk>/older-names/answers.jsonl`, a line a usage, added to as they come: a run stopped or refused carries on
 * where it was, and a usage with no line is "not asked", never "no name". Five requests at a time under one paced gap,
 * which a refusal (429) or a failure widens and answers ease back; no name and no address is sent with them.
 */
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, appendFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { createGunzip } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { writeAtomic } from './write-atomic';
import { answersOf, listPage, type ListPage, type OlderAnswer, type UsageRow } from '../src/lib/dossier/older-names';

export const usagesFile = (bulk: string) => `${bulk}/older-names/usages.json`;
export const answersFile = (bulk: string) => `${bulk}/older-names/answers.jsonl`;
const num = (x: number) => x.toLocaleString('en-GB');

/** An author's letters alone, accents folded: Kew's "(Thunb.) Lindl." and GBIF's "(Thunb.)Lindl". */
export const authorLetters = (s: string) => s.normalize('NFKD').toLowerCase().replace(/[^a-z]/g, '');
type Wanted = Map<string, Array<{ page: ListPage; author: string; how: 'own' | 'homotypic' }>>;

/** The names Kew gives the pages' plants: each entry's own, and its homotypic synonyms, of species rank. */
export async function wantedNames(lines: AsyncIterable<string> | Iterable<string>, pages: readonly ListPage[]): Promise<Wanted> {
  const by = new Map(pages.map((p) => [p.entry, p]));
  const out: Wanted = new Map();
  let h: Record<string, number> | null = null;
  for await (const line of lines) {
    const c = line.split('|');
    if (!h) { h = Object.fromEntries(c.map((k, i) => [k.replace(/^\uFEFF/, ''), i])); continue; }
    if (c[h.taxon_rank] !== 'Species') continue;
    const own = by.get(c[h.plant_name_id]);
    const page = own ?? (c[h.homotypic_synonym] === 'T' ? by.get(c[h.accepted_plant_name_id]) : undefined);
    const author = authorLetters(c[h.taxon_authors] ?? '');
    if (!page || !author) continue;
    const name = c[h.taxon_name], at = out.get(name), w = { page, author, how: own ? 'own' as const : 'homotypic' as const };
    if (at) at.push(w); else out.set(name, [w]);
  }
  return out;
}

/** GBIF's usages of those names by those authors, from its backbone's rows. */
export async function usagesOf(lines: AsyncIterable<string> | Iterable<string>, want: Wanted): Promise<{ list: UsageRow[]; otherAuthor: number }> {
  const list: UsageRow[] = [];
  let otherAuthor = 0;
  for await (const line of lines) {
    if (!line.includes('\tSPECIES\t')) continue;
    const c = line.split('\t');
    const ws = c[5] === 'SPECIES' ? want.get(c[19]) : undefined;
    if (!ws) continue;
    const author = authorLetters(c[18].slice(c[19].length));
    for (const w of ws) {
      if (String(w.page.gbif) === c[0]) continue;
      if (author === w.author) list.push([w.page.key, Number(c[0]), c[19], w.how, c[3]]);
      else otherAuthor++;
    }
  }
  return { list, otherAuthor };
}

/** The lines of a gzipped text file, a chunk at a time: readline is three times slower over the backbone's seven million. */
async function* gzLines(file: string): AsyncGenerator<string> {
  const text = createReadStream(file).pipe(createGunzip()).setEncoding('utf8');
  let rest = '';
  for await (const chunk of text) {
    const ls = (rest + chunk).split('\n');
    rest = ls.pop()!;
    yield* ls;
  }
  if (rest) yield rest;
}

/** The list made from the files, for the pages given, and written; what it holds is said. */
export async function makeList(bulk: string, pages: readonly ListPage[], say: (l: string) => void = console.log, write = true): Promise<UsageRow[]> {
  const kew = `${bulk}/wcvp_names.csv`, gbif = `${bulk}/backbone/simple.txt.gz`;
  for (const f of [kew, gbif]) if (!existsSync(f)) throw new Error(`no ${f}: the list of older names is not made`);
  const want = await wantedNames(createInterface({ input: createReadStream(kew, 'utf8'), crlfDelay: Infinity }), pages);
  const { list, otherAuthor } = await usagesOf(gzLines(gbif), want);
  const own = list.filter((x) => x[3] === 'own').length;
  say(`  older names: ${num(pages.length)} pages with no English name of their own; GBIF holds ${num(new Set(list.map((x) => x[1])).size)} usages of their Kew names for ${num(new Set(list.map((x) => x[0])).size)} of them (${num(own)} of the page's own name, ${num(list.length - own)} of a homotypic one); ${num(otherAuthor)} by another author left out`);
  if (write) { mkdirSync(`${bulk}/older-names`, { recursive: true }); writeAtomic(usagesFile(bulk), JSON.stringify(list)); }
  return list;
}

const PAGE = 100, MOST = 1000;
/** GBIF's common names of one usage, or null where it did not answer. `get` gives a response's status and body, and paces itself. */
export async function askUsage(k: number, get: (url: string) => Promise<{ status: number; body?: unknown } | null>, now = () => new Date().toISOString()): Promise<OlderAnswer | null> {
  const rows: OlderAnswer['rows'] = [];
  for (let off = 0; off < MOST; off += PAGE) {
    const r = await get(`https://api.gbif.org/v1/species/${k}/vernacularNames?limit=${PAGE}&offset=${off}`);
    if (r?.status === 404) return { k, s: 'none', at: now(), rows };
    const b = r?.status === 200 ? (r.body as { results?: Array<{ vernacularName: string; language?: string; source?: string; preferred?: boolean }>; endOfRecords?: boolean }) : null;
    if (!Array.isArray(b?.results)) return null;
    rows.push(...b.results.map((x) => ({ n: x.vernacularName, l: x.language, s: x.source, ...(x.preferred ? { p: 1 as const } : {}) })));
    if (b.endOfRecords !== false) return { k, s: 'ok', at: now(), rows };
  }
  return { k, s: 'ok', at: now(), rows, cut: true };
}

/** Every usage of the list with no answer yet asked, each answer written as it comes. Returns how many did not answer. */
export async function askMissing(bulk: string, list: readonly UsageRow[], say: (l: string) => void = console.log, ask: typeof fetch = fetch, least = 170): Promise<{ asked: number; failed: number }> {
  const file = answersFile(bulk);
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  if (text && !text.endsWith('\n')) appendFileSync(file, '\n'); // a line a stopped run cut short stays a line of its own
  const done = answersOf(text);
  const left = [...new Set(list.map((x) => x[1]))].filter((k) => !done.has(k));
  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  let gap = least, next = 0, i = 0, asked = 0, failed = 0, named = 0, inRow = 0;
  const get = async (url: string) => {
    for (let tries = 0; tries < 7; tries++) {
      const at = Math.max(Date.now(), next);
      next = at + gap;
      await wait(at - Date.now());
      try {
        const r = await ask(url, { signal: AbortSignal.timeout(30_000) });
        if (r.status === 404) return { status: 404 };
        if (r.ok) { gap = Math.max(least, gap * 0.98); return { status: 200, body: await r.json() }; }
      } catch { /* no answer: asked again below */ }
      gap = Math.min(3000, Math.max(gap, 1) * 1.6);
      await wait(Math.min(least * 12, 2000) * (tries + 1));
    }
    return null;
  };
  // Twenty in a row with no answer is GBIF not answering, not one usage's trouble: the run stops, and the next carries on.
  await Promise.all(Array.from({ length: 5 }, async () => {
    while (i < left.length && inRow < 20) {
      const a = await askUsage(left[i++], get);
      if (!a) { failed++; inRow++; continue; }
      inRow = 0;
      if (a.rows.some((r) => r.l === 'eng')) named++;
      appendFileSync(file, JSON.stringify(a) + '\n');
      if (++asked % 2000 === 0) say(`  … ${num(asked)} of ${num(left.length)} asked, ${num(named)} with an English name, ${failed} not answered`);
    }
  }));
  const unasked = left.length - asked - failed;
  say(`  older names: ${num(left.length)} usages not asked before: ${num(asked)} asked of GBIF (${num(named)} with an English name)${failed || unasked ? `; ${num(failed + unasked)} not answered: the next run asks them` : ''}`);
  return { asked, failed: failed + unasked };
}

/**
 * What `--fill older-names` reads: with `ask`, the list made again for the pages given and GBIF asked what is new; without,
 * the list and the answers as they are on disk, offline. `failed`: usages GBIF did not answer.
 */
export async function olderSources(bulk: string, pages: readonly ListPage[], o: { ask?: boolean; dry?: boolean; say?: (l: string) => void } = {}): Promise<{ list: UsageRow[]; answers: Map<number, OlderAnswer>; failed: number }> {
  let list: UsageRow[], failed = 0;
  if (o.ask) {
    list = await makeList(bulk, pages, o.say, !o.dry);
    if (!o.dry) failed = (await askMissing(bulk, list, o.say)).failed;
  } else if (existsSync(usagesFile(bulk))) list = JSON.parse(readFileSync(usagesFile(bulk), 'utf8')) as UsageRow[];
  else throw new Error(`no ${usagesFile(bulk)}: scripts/older-names.ts makes it (or add --ask)`);
  const f = answersFile(bulk);
  return { list, answers: answersOf(existsSync(f) ? readFileSync(f, 'utf8') : ''), failed };
}

/** The pages the list is made for, from the dossiers in a folder. */
export function listPages(dir: string): ListPage[] {
  const out: ListPage[] = [];
  for (const f of readdirSync(dir)) {
    if (!/^[kg]\d+\.json$/.test(f)) continue;
    try { const p = listPage(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8'))); if (p) out.push(p); } catch { /* a page half written: the index step says so */ }
  }
  return out;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const of = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
  const bulk = of('--bulk'), dir = of('--corpus') ?? 'static/s/v3';
  if (!bulk) { console.error('--bulk <dir>: the folder with wcvp_names.csv and backbone/simple.txt.gz'); process.exitCode = 2; return; }
  const count = args.includes('--count');
  const list = await makeList(bulk, listPages(dir), console.log, !count);
  if (count || args.includes('--list')) return;
  if ((await askMissing(bulk, list)).failed) process.exitCode = 3;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) void main();
