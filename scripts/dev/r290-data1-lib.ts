/**
 * Round 290 (DATA-1's step 0, the counts batch): what every count shares. Read-only: nothing here builds a page, writes
 * into the corpus or asks the internet.
 *
 * A source is a description (`ListSource`): its files with the bytes and sha-256 the download recorded, its version, its
 * licence as its own page states it, a reader that turns the file into rows (a name, the author or IPNI number where the
 * file gives one, and the fact as the file writes it), and the line as a page would word it. These are the first draft
 * of step 1's descriptions; the count is the same code for each (the hand-off's part 1, point 7: the code is common,
 * the sources are not alike, so each has its own count and its own examples).
 *
 * The name rule (part 1, point 2; rule 3):
 *   1. the IPNI number, where the source carries one: Kew's row of that number;
 *   2. otherwise the exact name: Kew's rows of species rank of the same words, with the source's author first where it
 *      gives one (`matchStrict`, scripts/select-species-lib.ts);
 *   3. otherwise a synonym Kew marks homotypic, which is the name of no other page (`matchName`, scripts/size/size-lib.ts,
 *      round 264's rule).
 * A name whose rows lead to two species is not taken. A name below species rank never stands for its species. Each
 * refusal keeps its reason, and the pages it might have meant are "not matched", never "none" (rule 2).
 *
 * The four states of a page for one source (part 1, point 3): taken; none in this source; not matched (a row of the
 * source names this plant by a name the rule does not take, and why); not asked (the page is outside what the source
 * covers, where the source states what it covers, or the page has no Kew number to be matched by).
 */
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { kewLoader, speciesOf, type Kew, type KewRow } from '../select-species-lib';
import { matchName, splitAuthor } from '../size/size-lib';
import { words } from '../../src/lib/dossier/kew-names';

// ---- The index ------------------------------------------------------------------------------------------------------

export type Entry = { key: string; slug: string; name: string; family?: string; grown?: number; life?: string; origin?: string[]; group?: string };

/** The front page's six doors, as src/lib/dossier/starters.ts states them (`DOORS`; r290a holds the two lists equal). */
export const GROUPS: ReadonlyArray<{ label: string; families: readonly string[] }> = [
  { label: 'Cacti', families: ['Cactaceae'] },
  { label: 'Mesembs', families: ['Aizoaceae'] },
  { label: 'Orchids', families: ['Orchidaceae'] },
  { label: 'Bulbs', families: ['Amaryllidaceae', 'Iridaceae', 'Liliaceae'] },
  { label: 'Carnivorous plants', families: ['Droseraceae', 'Lentibulariaceae', 'Nepenthaceae', 'Sarraceniaceae'] },
  { label: 'Aroids', families: ['Araceae'] }
];

export interface Site {
  index: Entry[];
  byKey: Map<string, Entry>;
  /** The 1,000 most grown: iNaturalist's observations in cultivation, then the name (as scripts/size-table.ts orders them). */
  top: Set<string>;
  /** Each page's place among the most grown, 0 the first; absent where the index gives no count. */
  rank: Map<string, number>;
  groups: Array<{ label: string; keys: Set<string> }>;
}

export function siteOf(index: Entry[]): Site {
  const grown = index.filter((e) => e.grown != null).sort((a, b) => (b.grown ?? 0) - (a.grown ?? 0) || (a.name < b.name ? -1 : 1));
  return {
    index,
    byKey: new Map(index.map((e) => [e.key, e] as const)),
    top: new Set(grown.slice(0, 1000).map((e) => e.key)),
    rank: new Map(grown.map((e, i) => [e.key, i] as const)),
    groups: GROUPS.map((g) => ({ label: g.label, keys: new Set(index.filter((e) => e.family && g.families.includes(e.family)).map((e) => e.key)) }))
  };
}

// ---- Kew ------------------------------------------------------------------------------------------------------------

export interface KewAll { kew: Kew; byIpni: Map<string, string>; rows: number }

/** Kew's names a line at a time (wcvp_names.csv, pipe-delimited, header first), with the IPNI number of each row beside the loader's own maps. */
export function kewAllLoader(): { add(line: string): void; all(): KewAll } {
  const l = kewLoader();
  const byIpni = new Map<string, string>();
  let iId = -1, iIpni = -1, n = 0;
  return {
    add(line: string) {
      if (!line) return;
      l.add(line);
      if (iId < 0) { const h = line.split('|'); iId = h.indexOf('plant_name_id'); iIpni = h.indexOf('ipni_id'); return; }
      n++;
      if (iIpni < 0) return;
      // The two fields are the first two of the line: no need to split 31 columns for them.
      if (iId === 0 && iIpni === 1) { const a = line.indexOf('|'), b = line.indexOf('|', a + 1); const ip = line.slice(a + 1, b); if (ip) byIpni.set(ip, line.slice(0, a)); }
      else { const x = line.split('|'); if (x[iIpni]) byIpni.set(x[iIpni], x[iId]); }
    },
    all: () => ({ kew: l.kew, byIpni, rows: n })
  };
}
export function kewAllOf(lines: Iterable<string>): KewAll { const l = kewAllLoader(); for (const x of lines) l.add(x); return l.all(); }

/** Kew's names, one pass over <bulk>/wcvp_names.csv. */
export async function loadKewAll(bulk: string): Promise<KewAll> {
  const l = kewAllLoader();
  const rl = createInterface({ input: createReadStream(join(bulk, 'wcvp_names.csv'), { encoding: 'utf8' }), crlfDelay: Infinity });
  for await (const line of rl) l.add(line);
  return l.all();
}

/** A species' places as Kew's distribution file gives them: native and introduced, by level-3 area, level-2 region and continent. */
export type Places = { native: Set<string>; introduced: Set<string>; regions: Set<string>; continents: Set<string> };
export async function loadPlaces(bulk: string, ids: ReadonlySet<string>): Promise<Map<string, Places>> {
  const out = new Map<string, Places>();
  let h: Record<string, number> | null = null;
  const rl = createInterface({ input: createReadStream(join(bulk, 'wcvp_distribution.csv'), { encoding: 'utf8' }), crlfDelay: Infinity });
  for await (const l of rl) {
    const c = l.split('|');
    if (!h) { h = Object.fromEntries(c.map((k, i) => [k, i])); continue; }
    const id = c[h.plant_name_id];
    if (!ids.has(id) || c[h.location_doubtful] !== '0') continue;
    const p = out.get(id) ?? { native: new Set(), introduced: new Set(), regions: new Set(), continents: new Set() };
    if (c[h.introduced] === '0') { p.native.add(c[h.area_code_l3]); p.regions.add(c[h.region_code_l2]); p.continents.add(c[h.continent_code_l1]); }
    else p.introduced.add(c[h.area_code_l3]);
    out.set(id, p);
  }
  return out;
}

// ---- A source -------------------------------------------------------------------------------------------------------

export type Row = { name: string; author?: string; ipni?: string; /** The fact as the file writes it, or as the reader's fixed table words it. */ fact: string };
export type FileNote = { file: string; bytes: number; sha256: string };

export interface ListSource {
  /** The hand-off's number. */
  n: number;
  id: string;
  /** The folder under bulk\data1. */
  folder: string;
  title: string;
  /** The credit a page's line would carry. */
  credit: string;
  version: string;
  licence: string;
  /** Where and when the licence was read at the source (the downloads list of 16 December 2026 names each address). */
  licenceRead: string;
  wave: 1 | 2 | 3;
  /** D19: 'open' sources share one set of shards; a source held by permission has its own. Every source here is open. */
  set: 'open' | 'held';
  /** The files the count reads, with the bytes and sha-256 the download's README records (the checksum guard's first draft). */
  files: ReadonlyArray<{ file: string; bytes: number; sha256: string }>;
  /** What the source covers, where it says: a page outside it is "not asked". */
  scope?: { words: string; has(e: Entry, places: Places | undefined): boolean };
  read(dir: string): Promise<{ rows: Row[]; notes: string[] }> | { rows: Row[]; notes: string[] };
  /** The line a page would show for the facts its rows give; null where they give none worth a line (said in the count). */
  line(facts: readonly string[], e: Entry): string | null;
}

export async function sha256File(path: string): Promise<string> {
  const h = createHash('sha256');
  for await (const chunk of createReadStream(path)) h.update(chunk as Buffer);
  return h.digest('hex');
}

/** The checksum guard: each file there, of the bytes and the sha-256 the description states. */
export async function guard(dir: string, s: Pick<ListSource, 'files'>): Promise<{ ok: boolean; lines: string[]; files: FileNote[] }> {
  const lines: string[] = [], files: FileNote[] = [];
  let ok = true;
  for (const f of s.files) {
    const p = join(dir, f.file);
    let bytes = -1;
    try { bytes = statSync(p).size; } catch { /* not there */ }
    if (bytes < 0) { ok = false; lines.push(`${f.file}: NOT THERE`); continue; }
    const sha = await sha256File(p);
    files.push({ file: f.file, bytes, sha256: sha });
    const same = bytes === f.bytes && sha === f.sha256;
    if (!same) ok = false;
    lines.push(`${f.file}: ${bytes.toLocaleString('en-GB')} B, sha-256 ${sha}${same ? ' (as the description states)' : ` (NOT as the description states: ${f.bytes.toLocaleString('en-GB')} B, ${f.sha256})`}`);
  }
  return { ok, lines, files };
}

// ---- Reading tables -------------------------------------------------------------------------------------------------

/** A delimited text with quoted fields (a quote doubled inside one, a line break inside one kept) as rows of cells. */
export function parseDelimited(text: string, delim = ','): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cur = '', q = false;
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += c;
    } else if (c === '"' && cur === '') q = true;
    else if (c === delim) { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (c === '\r') { /* with the \n after it */ }
    else cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

export const col = (head: readonly string[], ...names: string[]): number => {
  for (const n of names) { const i = head.indexOf(n); if (i >= 0) return i; }
  throw new Error(`no column ${names.join(' or ')} in: ${head.join(' | ')}`);
};
export const readText = (path: string, enc: BufferEncoding = 'utf8') => readFileSync(path, enc);

// ---- The match ------------------------------------------------------------------------------------------------------

export type How = 'ipni' | 'exact' | 'author' | 'homotypic';
export type Why = 'no Kew row of the name' | 'the name fits two species' | 'a heterotypic synonym' | 'below species rank' | 'not a species name' | 'Kew gives it no species (unplaced, misapplied or an artificial hybrid)' | 'a Kew species with no page here' | 'left out by the owner (round 255)';
export type Matched = { key: string; how: How; via?: string; /** Taken by the author where the words alone are of two species: whether the author chose the page that holds the name as its own accepted name. */ twoByAuthor?: 'own' | 'other' } | { key: null; why: Why; detail: string; /** The pages the row might have meant. */ near: string[]; /** For a name of two species given with no author: the one page that holds it as its own accepted name, where there is one (reported, never taken). */ own?: string };

const INFRA_WORD = /^(subsp|ssp|var|subvar|f|fo|forma|nothosubsp|nothovar|cv|convar|agg|aff|cf|sp|spp|s\.l|s\.str|sect|ser)\.?$/i;

/** The pages the species rows of these words lead to. */
function pagesOfWords(k: KewAll, site: Site, w: string): string[] {
  const out = new Set<string>();
  for (const r of k.kew.byWords.get(w) ?? []) {
    if (r.status === 'Misapplied') continue;
    const s = speciesOf(k.kew, r.id);
    if (s && !s.startsWith('hybrid:') && site.byKey.has(`k${s}`)) out.add(`k${s}`);
  }
  return [...out];
}

export function matchRow(k: KewAll, site: Site, row: Pick<Row, 'name' | 'author' | 'ipni'>): Matched {
  let clean = row.name.replace(/_/g, ' ').replace(/\s+x\s+/g, ' × ').replace(/\s+/g, ' ').trim();
  // A source that writes the author into the name ("Taxodium ascendens Brongn."): the name is its words, the rest its author.
  let author = row.author?.trim() || undefined;
  if (!author) { const s = splitAuthor(clean); if (s.author && s.name.split(' ').length >= 2) { clean = s.name; author = s.author; } }
  // 1. The IPNI number, where the source carries one and Kew holds a row of it.
  if (row.ipni) {
    const id = k.byIpni.get(row.ipni.replace(/^urn:lsid:ipni\.org:names:/, ''));
    const r = id ? k.kew.rows.get(id) : undefined;
    if (r && r.rank === 'Species') {
      const s = speciesOf(k.kew, r.id);
      if (s && !s.startsWith('hybrid:') && (r.status === 'Accepted' || r.homotypic || r.status === 'Orthographic')) {
        return site.byKey.has(`k${s}`) ? { key: `k${s}`, how: 'ipni' } : { key: null, why: 'a Kew species with no page here', detail: `Kew ${s}`, near: [] };
      }
    }
    // An IPNI number Kew does not hold, or one of a heterotypic synonym or another rank: the name decides, below.
  }
  const w = clean.replace(/×\s*/g, '× ').split(' ').filter((x) => x !== '×');
  const two = words(w.slice(0, 2).join(' '));
  if (w.length < 2) return { key: null, why: 'not a species name', detail: 'one word', near: [] };
  if (w.length > 2 || w.some((x) => INFRA_WORD.test(x))) {
    const infra = w.length > 2 && INFRA_WORD.test(w[2]) && !/^(agg|aff|cf|sp|spp|s\.l|s\.str|sect|ser)\.?$/i.test(w[2]);
    return { key: null, why: infra ? 'below species rank' : 'not a species name', detail: clean, near: w.length > 2 && !INFRA_WORD.test(w[1]) ? pagesOfWords(k, site, two) : [] };
  }
  const m = matchName(k.kew, clean, author ?? null);
  if (m.id === null) {
    const why: Why = m.why.startsWith('heterotypic') ? 'a heterotypic synonym' : /two or more/.test(m.why) ? 'the name fits two species' : /^no Kew row/.test(m.why) ? 'no Kew row of the name' : /unplaced|artificial hybrid/.test(m.why) ? 'Kew gives it no species (unplaced, misapplied or an artificial hybrid)' : 'not a species name';
    // Reported beside the count, never taken: where the source gives no author and the name is of two species, the one
    // species that holds it as its accepted name (the other holding it as a synonym under another author).
    let own: string | undefined;
    if (why === 'the name fits two species') {
      const acc = new Set((k.kew.byWords.get(two) ?? []).filter((r) => r.status === 'Accepted' && r.rank === 'Species').map((r) => r.id));
      if (acc.size === 1 && site.byKey.has(`k${[...acc][0]}`)) own = `k${[...acc][0]}`;
    }
    return { key: null, why, detail: m.why, near: why === 'no Kew row of the name' ? [] : pagesOfWords(k, site, two), ...(own ? { own } : {}) };
  }
  const key = `k${m.id}`;
  if (!site.byKey.has(key)) return { key: null, why: 'a Kew species with no page here', detail: `Kew ${m.id}`, near: [] };
  // Where the author decided between two species of the same words: did it choose the page whose own accepted name this is?
  let twoByAuthor: 'own' | 'other' | undefined;
  if (m.how === 'author') {
    const rs = (k.kew.byWords.get(two) ?? []).filter((r) => r.status !== 'Misapplied');
    const targets = new Set(rs.map((r) => speciesOf(k.kew, r.id)).filter(Boolean));
    if (targets.size > 1) { const acc = rs.filter((r) => r.status === 'Accepted' && r.rank === 'Species'); twoByAuthor = acc.length === 1 && acc[0].id === m.id ? 'own' : 'other'; }
  }
  return { key, how: m.how === 'synonym' ? 'homotypic' : m.how === 'author' ? 'author' : 'exact', ...(m.via ? { via: m.via } : {}), ...(twoByAuthor ? { twoByAuthor } : {}) };
}

// ---- The count ------------------------------------------------------------------------------------------------------

export type State = 'taken' | 'none in this source' | 'not matched' | 'not asked';
export interface Count {
  n: number; id: string;
  rows: number;
  /** Distinct names read, and how each ended. */
  names: number;
  how: Record<How, number>;
  refused: Record<string, number>;
  refusedExamples: Record<string, string[]>;
  /** Names that fit two species, and names that fit none (the hand-off's "fit two pages or none"). */
  fitTwo: number; fitNone: number;
  /** Of the names that fit two species: those one page holds as its own accepted name, and the pages not otherwise taken that this would reach. */
  fitTwoOwn: { names: number; pages: number };
  /** Names of two species that the source's author decided: how many it gave to the page whose own accepted name it is, and how many to the other. */
  twoByAuthor: { own: number; other: number };
  pages: { matched: number; withLine: number; top: number; topWithLine: number; states: Record<State, number>; notMatchedWhy: Record<string, number> };
  groups: Array<{ label: string; pages: number; withLine: number; share: number }>;
  /** Two rows of the source reaching one page by different names. */
  secondNames: number;
  cut: { cut: boolean; words: string };
  lines: Map<string, { line: string | null; facts: string[]; how: How; asGiven: string }>;
  examples: { grown: Array<{ key: string; name: string; grown?: number; line: string }>; random: Array<{ key: string; name: string; grown?: number; line: string }> };
  factTally: Record<string, number>;
}

/** A small seeded generator (mulberry32), so the twenty at random are the same twenty on every run. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** The hand-off's default cut: under 200 pages and no group above 3%. */
export const CUT_PAGES = 200, CUT_SHARE = 0.03;

export function countSource(s: ListSource, rows: readonly Row[], k: KewAll, site: Site, places: Map<string, Places>): Count {
  const how: Record<How, number> = { ipni: 0, exact: 0, author: 0, homotypic: 0 };
  const refused: Record<string, number> = {}, refusedExamples: Record<string, string[]> = {};
  const facts = new Map<string, { facts: string[]; how: How; asGiven: string; names: Set<string> }>();
  const near = new Map<string, string>();
  const seenName = new Map<string, Matched>();
  let fitTwo = 0, fitNone = 0, secondNames = 0, ownNames = 0;
  const ownPages = new Set<string>();
  const twoByAuthor = { own: 0, other: 0 };
  for (const r of rows) {
    const nk = `${r.ipni ?? ''}\u0000${r.name}\u0000${r.author ?? ''}`;
    let m = seenName.get(nk);
    if (!m) {
      m = matchRow(k, site, r);
      seenName.set(nk, m);
      if (m.key !== null) { how[m.how]++; if (m.twoByAuthor) twoByAuthor[m.twoByAuthor]++; }
      else {
        refused[m.why] = (refused[m.why] ?? 0) + 1;
        const ex = (refusedExamples[m.why] ??= []);
        if (ex.length < 8) ex.push(`${r.name}${r.author ? ` ${r.author}` : ''}`);
        if (m.why === 'the name fits two species') { fitTwo++; if (m.own) { ownNames++; ownPages.add(m.own); } }
        if (m.why === 'no Kew row of the name') fitNone++;
        for (const p of m.near) if (!near.has(p)) near.set(p, m.why);
      }
    }
    if (!m.key) continue;
    const f = facts.get(m.key) ?? { facts: [], how: m.how, asGiven: `${r.name}${r.author ? ` ${r.author}` : ''}`, names: new Set<string>() };
    if (!f.names.has(r.name)) { if (f.names.size) secondNames++; f.names.add(r.name); }
    if (r.fact && !f.facts.includes(r.fact)) f.facts.push(r.fact);
    facts.set(m.key, f);
  }
  const lines = new Map<string, { line: string | null; facts: string[]; how: How; asGiven: string }>();
  const factTally: Record<string, number> = {};
  for (const [key, f] of facts) {
    const e = site.byKey.get(key)!;
    lines.set(key, { line: s.line(f.facts, e), facts: f.facts, how: f.how, asGiven: f.asGiven });
    for (const x of f.facts) factTally[x] = (factTally[x] ?? 0) + 1;
  }
  const withLine = [...lines].filter(([, v]) => v.line !== null).map(([key]) => key);
  const states: Record<State, number> = { taken: 0, 'none in this source': 0, 'not matched': 0, 'not asked': 0 };
  const notMatchedWhy: Record<string, number> = {};
  for (const e of site.index) {
    if (lines.has(e.key)) { states.taken++; continue; }
    if (near.has(e.key)) { states['not matched']++; const w = near.get(e.key)!; notMatchedWhy[w] = (notMatchedWhy[w] ?? 0) + 1; continue; }
    if (!e.key.startsWith('k')) { states['not asked']++; continue; }
    if (s.scope && !s.scope.has(e, places.get(e.key.slice(1)))) { states['not asked']++; continue; }
    states['none in this source']++;
  }
  const groups = site.groups.map((g) => {
    const pages = [...lines.keys()].filter((key) => g.keys.has(key)).length;
    return { label: g.label, pages, withLine: withLine.filter((key) => g.keys.has(key)).length, share: g.keys.size ? pages / g.keys.size : 0 };
  });
  const cut = lines.size < CUT_PAGES && groups.every((g) => g.share <= CUT_SHARE);
  const ex = (key: string) => { const e = site.byKey.get(key)!; return { key, name: e.name, ...(e.grown != null ? { grown: e.grown } : {}), line: lines.get(key)!.line! }; };
  const byGrown = [...withLine].sort((a, b) => (site.rank.get(a) ?? 1e9) - (site.rank.get(b) ?? 1e9) || (a < b ? -1 : 1));
  const top20 = byGrown.slice(0, 20);
  const rest = [...withLine].filter((key) => !top20.includes(key)).sort();
  const rnd = seeded(2900 + s.n);
  const random: string[] = [];
  for (let i = 0; i < 20 && rest.length; i++) random.push(rest.splice(Math.floor(rnd() * rest.length), 1)[0]);
  return {
    n: s.n, id: s.id, rows: rows.length, names: seenName.size, how, refused, refusedExamples, fitTwo, fitNone,
    fitTwoOwn: { names: ownNames, pages: [...ownPages].filter((key) => !lines.has(key)).length }, twoByAuthor,
    pages: { matched: lines.size, withLine: withLine.length, top: [...lines.keys()].filter((key) => site.top.has(key)).length, topWithLine: withLine.filter((key) => site.top.has(key)).length, states, notMatchedWhy },
    groups, secondNames,
    cut: { cut, words: cut ? `under the hand-off's floor: ${lines.size} pages (under ${CUT_PAGES}) and no group above ${CUT_SHARE * 100}%` : `over the floor: ${lines.size >= CUT_PAGES ? `${lines.size} pages` : `a group above ${CUT_SHARE * 100}%`}` },
    lines, examples: { grown: top20.map(ex), random: random.map(ex) }, factTally
  };
}

const n = (x: number) => x.toLocaleString('en-GB');
const pct = (x: number) => `${(x * 100).toFixed(x < 0.0995 ? 1 : 0)}%`;

/** One source's count as the report's section (Markdown): the figures only; what they mean is written by hand above it. */
export function countMarkdown(s: ListSource, c: Count, site: Site, g: { lines: string[] }, notes: readonly string[]): string {
  const out: string[] = [];
  out.push(`### ${s.n}. ${s.title}`, '');
  out.push(`- Licence: ${s.licence} (${s.licenceRead}).`);
  out.push(`- Version: ${s.version}.`);
  for (const l of g.lines) out.push(`- File: ${l}.`);
  for (const x of notes) out.push(`- Read: ${x}`);
  out.push(`- Names: ${n(c.rows)} rows, ${n(c.names)} distinct names. Taken: ${n(c.how.ipni + c.how.exact + c.how.author + c.how.homotypic)} (${c.how.ipni ? `${n(c.how.ipni)} by IPNI number, ` : ''}${n(c.how.exact)} by the exact name, ${n(c.how.author)} by the name with Kew's author, ${n(c.how.homotypic)} by a homotypic synonym). Not taken: ${Object.entries(c.refused).sort((a, b) => b[1] - a[1]).map(([w, x]) => `${n(x)} ${w}`).join('; ') || 'none'}.`);
  out.push(`- Names that fit two species: ${n(c.fitTwo)}${c.fitTwo ? ` (${n(c.fitTwoOwn.names)} of them are one page's own accepted name, the other species holding the name as a synonym under another author; taking those would add ${n(c.fitTwoOwn.pages)} pages; not taken)` : ''}. Names that fit none (no Kew row): ${n(c.fitNone)}.${c.twoByAuthor.own + c.twoByAuthor.other ? ` Where the source writes an author and the words are of two species, the author chose the page whose own accepted name it is ${n(c.twoByAuthor.own)} times and the other species ${n(c.twoByAuthor.other)} times.` : ''}${c.secondNames ? ` ${n(c.secondNames)} further names of the source reach a page another of its names reaches.` : ''}`);
  out.push(`- Pages matched: ${n(c.pages.matched)} of ${n(site.index.length)} (${pct(c.pages.matched / site.index.length)}); in the 1,000 most grown: ${n(c.pages.top)}. Pages that would get a line: ${n(c.pages.withLine)} (${n(c.pages.topWithLine)} of the 1,000).`);
  out.push(`- The four states: taken ${n(c.pages.states.taken)}; none in this source ${n(c.pages.states['none in this source'])}; not matched ${n(c.pages.states['not matched'])}${c.pages.states['not matched'] ? ` (${Object.entries(c.pages.notMatchedWhy).sort((a, b) => b[1] - a[1]).map(([w, x]) => `${n(x)} ${w}`).join('; ')})` : ''}; not asked ${n(c.pages.states['not asked'])}${s.scope ? ` (outside what the source covers: ${s.scope.words}; and pages with no Kew number)` : ' (pages with no Kew number)'}.`);
  out.push(`- By group: ${c.groups.map((x) => `${x.label} ${n(x.pages)} (${pct(x.share)})`).join(', ')}.`);
  out.push(`- The hand-off's cut: ${c.cut.words}.`);
  const tally = Object.entries(c.factTally).map(([f, x]) => [f.replace(/\u0001/g, ' · ').replace(/ · $/, ''), x] as const).sort((a, b) => b[1] - a[1]);
  if (tally.length && tally.length <= 40) out.push(`- What the matched pages hold: ${tally.map(([f, x]) => `${f} ${n(x)}`).join('; ')}.`);
  else if (tally.length) out.push(`- What the matched pages hold: ${n(tally.length)} distinct values; the commonest: ${tally.slice(0, 12).map(([f, x]) => `${f} ${n(x)}`).join('; ')}.`);
  return out.join('\n') + '\n';
}

export function examplesMarkdown(s: ListSource, c: Count): string {
  const row = (x: { name: string; grown?: number; line: string }) => `| *${x.name}* | ${x.grown != null ? n(x.grown) : ''} | ${x.line.replace(/\|/g, '\\|')} |`;
  return [`#### ${s.n}. ${s.title}: 40 to read`, '', 'The 20 most grown with a line:', '', '| Page | Grown | The line |', '|---|---:|---|', ...c.examples.grown.map(row), '', '20 at random (seeded, the same on every run):', '', '| Page | Grown | The line |', '|---|---:|---|', ...c.examples.random.map(row), ''].join('\n');
}

export type { KewRow };
