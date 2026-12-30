/**
 * Round 291 (DATA-1's step 1): what the list-source loader and round 290's counts share, moved here from the counts'
 * library so there is one name rule and one checksum guard (scripts/dev/r290-data1-lib.ts now reads them from here).
 *
 * The name rule (the hand-off's part 1, point 2; rule 3), unchanged from round 290's count:
 *   1. the IPNI number, where the source carries one: Kew's row of that number;
 *   2. otherwise the exact name: Kew's rows of species rank of the same words, with the source's author first where it
 *      gives one (`matchStrict`, scripts/select-species-lib.ts);
 *   3. otherwise a synonym Kew marks homotypic, which is the name of no other page (`matchName`, scripts/size/size-lib.ts,
 *      round 264's rule, called as it stands).
 * A name whose rows lead to two species is not taken, with one exception, the owner's ruling of 17 December 2026 for a
 * list that writes no author (`matchRow`'s `bare`): a bare name is taken for the one page whose own accepted name it
 * is, where every other species holds the words only as a synonym (`how: 'accepted'`, which the loader records and the
 * page says). Two accepted species of the same words stay not matched, and a list that writes an author keeps the
 * strict rule whether or not a row has one. A name below species rank never stands for its species. Each refusal
 * keeps its reason.
 */
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { kewLoader, speciesOf, type Kew } from '../select-species-lib';
import { matchName, splitAuthor } from '../size/size-lib';
import { words } from '../../src/lib/dossier/kew-names';

/** The pages there are, by key ("k" and Kew's number of the species): all the match asks of the index. */
export interface Pages { byKey: { has(key: string): boolean } }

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
// ---- A source's rows and files -------------------------------------------------------------------------------------

export type Row = { name: string; author?: string; ipni?: string; /** The fact as the file writes it, or as the reader's fixed table words it. */ fact: string };
export type FileNote = { file: string; bytes: number; sha256: string };

export async function sha256File(path: string): Promise<string> {
  const h = createHash('sha256');
  for await (const chunk of createReadStream(path)) h.update(chunk as Buffer);
  return h.digest('hex');
}

/** The checksum guard: each file there, of the bytes and the sha-256 the description states. */
export async function guard(dir: string, s: { files: ReadonlyArray<FileNote> }): Promise<{ ok: boolean; lines: string[]; files: FileNote[] }> {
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

export type How = 'ipni' | 'exact' | 'author' | 'homotypic' | 'accepted' | /** By a synonym, for a page the second species list took by it (loader.ts, round 446). */ 'listed';
export type Why = 'no Kew row of the name' | 'the name fits two species' | 'a heterotypic synonym' | 'below species rank' | 'not a species name' | 'Kew gives it no species (unplaced, misapplied or an artificial hybrid)' | 'a Kew species with no page here' | 'left out by the owner (round 255)';
export type Matched = { key: string; how: How; via?: string; /** Taken by the author where the words alone are of two species: whether the author chose the page that holds the name as its own accepted name. */ twoByAuthor?: 'own' | 'other' } | { key: null; why: Why; detail: string; /** The pages the row might have meant. */ near: string[]; /** For a name of two species given with no author: the one page that holds it as its own accepted name, where there is one (reported; taken only for a list that writes no author, as `how: 'accepted'`). */ own?: string };

const INFRA_WORD = /^(subsp|ssp|var|subvar|f|fo|forma|nothosubsp|nothovar|cv|convar|agg|aff|cf|sp|spp|s\.l|s\.str|sect|ser)\.?$/i;

/** The pages the species rows of these words lead to. */
function pagesOfWords(k: KewAll, site: Pages, w: string): string[] {
  const out = new Set<string>();
  for (const r of k.kew.byWords.get(w) ?? []) {
    if (r.status === 'Misapplied') continue;
    const s = speciesOf(k.kew, r.id);
    if (s && !s.startsWith('hybrid:') && site.byKey.has(`k${s}`)) out.add(`k${s}`);
  }
  return [...out];
}

export function matchRow(k: KewAll, site: Pages, row: Pick<Row, 'name' | 'author' | 'ipni'>, o: { /** The list writes no author: the looser rule for a bare name of two species. */ bare?: boolean } = {}): Matched {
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
    // Where the source gives no author and the name is of two species: the one species that holds it as its accepted
    // name. Reported beside the count; taken only for a list that writes no author, and only where every other row of
    // the words is a synonym of a species (not a second accepted name, not a name Kew places nowhere, not a hybrid's).
    let own: string | undefined;
    if (why === 'the name fits two species') {
      const rs = (k.kew.byWords.get(two) ?? []).filter((r) => r.status !== 'Misapplied');
      const acc = new Set(rs.filter((r) => r.status === 'Accepted' && r.rank === 'Species').map((r) => r.id));
      const one = [...acc][0];
      if (acc.size === 1 && site.byKey.has(`k${one}`)) own = `k${one}`;
      if (own && o.bare && !author && !row.ipni && rs.every((r) => { if (r.id === one) return true; const s = speciesOf(k.kew, r.id); return r.status !== 'Accepted' && !!s && !s.startsWith('hybrid:'); })) return { key: own, how: 'accepted' };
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
