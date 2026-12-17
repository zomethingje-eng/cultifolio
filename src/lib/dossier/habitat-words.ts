/**
 * Round 300 (DATA-1 part 6, item 2): the habitat words, matched by the reviewer's word list, version 1
 * (scripts/lists/habitat-words/: the list's rows, the settings every row shares, and the test notes it must pass). A fixed,
 * versioned list is the rule (rule 2): nothing a model proposes reaches a page. Built to the list's own note; the rules,
 * in its order:
 *
 * 1. Fields: habitat, occurrence remarks and field notes, each read on its own; locality never.
 * 2. Tokens: runs of letters; a space, a hyphen and an apostrophe separate them.
 * 3. Clauses: `. ; : ! ? , ( ) [ ] /`, a line break and a spaced dash end one; no rule looks across a clause's end.
 *    `. ! ? ;` and a line break also end a sentence.
 * 4. Folding: lower case, then the settings' extra letters (ß to ss), then accents off; a row marked `exact` is matched
 *    on the lower-cased word as written. Capitals are judged on the token as written.
 * 5. Skips, in order, each with its reason: inside a consuming phrase; `require_capital` not met, `skip_if_capital`,
 *    `not_after`, `not_before`; a question mark right after; negation (a negating word among the four tokens before, one
 *    of the "after" words right after, "non" only right before, Portuguese "no" not in a field that looks Portuguese);
 *    for a one-word hit, an organism's name, a man-made thing and the four geographic-name tests (the settings' place_names).
 * 6. Counting: a record counts at most once for a term; a note hitting two terms counts once for each; a generic row's
 *    term gives way to another term of its group hit in the same record. One collection counts once (habitat-records.ts).
 *
 * The page's line, by the reviewer's reply 11 (part 6): "Of {n} wild records with a habitat note, {k} mention {term},
 * {j} {term} and {i} {term}." Three terms at most, the commonest first, a term named only from three records; under 10
 * notes, quotations only; under 3, nothing. Up to two quotations, each linked to its record.
 */

export type Group = 'rock' | 'soil material' | 'microsite' | 'growth form';
export const GROUPS: readonly Group[] = ['rock', 'soil material', 'microsite', 'growth form'];

/** One row of the list, as its CSV gives it. */
export interface WordRow {
  id: string; term: string; group: Group; lang: string; pattern: string; match: 'word' | 'phrase'; endings: string; gap: number; gap_deny: string;
  generic: boolean; consumes: boolean; require_capital: boolean; skip_if_capital: boolean; accents: 'fold' | 'exact'; not_after: string; not_before: string;
}

/** The settings every row shares (the list's JSON), as far as the matcher reads them. */
export interface WordSettings {
  version: string; date: string; fields: string[];
  fold: { extra: Record<string, string> };
  negation: { window_before: number; window_after: number; portuguese_field: { markers: string[] }; before: Record<string, string[]>; before_adjacent_only: string[]; after: Record<string, string[]> };
  place_names: { particles: string[]; geographic_after: string[]; geographic_before: string[] };
  organism_words: { after: string[] };
  man_made: { after: string[]; before: string[] };
  terms: Array<{ term: string; group: Group }>;
}

/** A CSV's rows as objects by its header; quoted fields may hold commas, quotes ("") and line breaks. */
export function parseCsv(text: string): Array<Record<string, string>> {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', q = false;
  const s = text.replace(/^﻿/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.length > 1 || r[0] !== '');
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

export function wordRows(csv: string): WordRow[] {
  return parseCsv(csv).map((r) => ({
    id: r.id, term: r.term, group: r.group as Group, lang: r.lang, pattern: r.pattern, match: r.match as WordRow['match'], endings: r.endings, gap: Number(r.gap || 0), gap_deny: r.gap_deny,
    generic: r.generic === 'yes', consumes: r.consumes === 'yes', require_capital: r.require_capital === 'yes', skip_if_capital: r.skip_if_capital === 'yes', accents: r.accents === 'exact' ? 'exact' : 'fold', not_after: r.not_after, not_before: r.not_before
  }));
}

const lower = (s: string) => s.normalize('NFC').toLowerCase();
const LETTERS = /\p{L}+/gu;
const tokensOf = (s: string) => s.match(LETTERS) ?? [];
const isCap = (w: string) => /^[\p{Lu}\p{Lt}]/u.test(w);
const HARD = /[.;:!?,()[\]/\n]/;
const SENT = /[.!?;\n]/;
const SPACED_DASH = /\s[-–—]\s/;

export type SkipReason = 'inside a consuming phrase' | 'capital required' | 'capitalised' | 'not after' | 'not before' | 'question mark' | 'negated' | 'organism name' | 'man-made' | 'geographic name (a)' | 'geographic name (b)' | 'geographic name (c)' | 'geographic name (d)';
/** A row that hit a field: the term, the row, the words as written. */
export interface FieldHit { term: string; row: WordRow; words: string }
export interface Skip { term: string; row: WordRow; reason: SkipReason; words: string }

interface Tok { w: string; f: string; x: string; clause: number; first: boolean; hy: boolean; cap: boolean; q: boolean }
type Form = { row: WordRow; toks: string[] };

export class Matcher {
  readonly version: string;
  readonly rows: WordRow[];
  private index = new Map<string, Form[]>();
  private negB: Set<string>; private negA: Set<string>; private negAdj: Set<string>;
  private pt: Set<string>; private particles: string[][];
  private geoA: Set<string>; private geoB: Set<string>; private org: Set<string>; private mmA: Set<string>; private mmB: Set<string>;
  private groupOf: Map<string, Group>; private genericTerms: Set<string>;
  private notAfter = new Map<WordRow, Set<string>>(); private notBefore = new Map<WordRow, Set<string>>(); private deny = new Map<WordRow, Set<string>>();

  constructor(rows: WordRow[], private s: WordSettings) {
    this.version = s.version;
    this.rows = rows;
    const set = (xs: Iterable<string>) => new Set([...xs].map((x) => this.fold(x)));
    for (const r of rows) {
      const ends = r.endings !== '' ? r.endings.split('|') : [''];
      for (const e of ends) {
        const toks = tokensOf(r.pattern + e).map((t) => (r.accents === 'exact' ? lower(t) : this.fold(t)));
        if (!toks.length) continue;
        const k = `${r.accents === 'exact' ? 'x' : 'f'}:${toks[0]}`;
        this.index.set(k, [...(this.index.get(k) ?? []), { row: r, toks }]);
      }
      this.notAfter.set(r, set(r.not_after.split('|').filter(Boolean)));
      this.notBefore.set(r, set(r.not_before.split('|').filter(Boolean)));
      this.deny.set(r, set(r.gap_deny.split('|').filter(Boolean)));
    }
    this.negB = set(Object.values(s.negation.before).flat());
    this.negA = set(Object.values(s.negation.after).flat());
    this.negAdj = set(s.negation.before_adjacent_only);
    // A field looks Portuguese when it holds a marker or a word of a row whose language is pt alone.
    const ptRows = rows.filter((r) => r.lang === 'pt' && r.match === 'word').flatMap((r) => (r.endings !== '' ? r.endings.split('|') : ['']).map((e) => r.pattern + e)).flatMap(tokensOf).map((t) => this.fold(t));
    this.pt = new Set([...set(s.negation.portuguese_field.markers), ...ptRows]);
    this.particles = s.place_names.particles.map((p) => tokensOf(this.fold(p)));
    this.geoA = set(s.place_names.geographic_after); this.geoB = set(s.place_names.geographic_before);
    this.org = set(s.organism_words.after); this.mmA = set(s.man_made.after); this.mmB = set(s.man_made.before);
    this.groupOf = new Map(s.terms.map((t) => [t.term, t.group]));
    this.genericTerms = new Set(rows.filter((r) => r.generic).map((r) => r.term));
  }

  /** Lower case, the extra letters, then accents off. */
  fold(s: string): string {
    let x = lower(s);
    for (const [a, b] of Object.entries(this.s.fold.extra)) x = x.split(a).join(b);
    return x.normalize('NFD').replace(/\p{Mn}/gu, '');
  }

  private tokenize(text: string): Tok[] {
    const out: Tok[] = [];
    let clause = 0, first = true, pos = 0;
    for (const m of text.matchAll(LETTERS)) {
      const gap = text.slice(pos, m.index);
      if (HARD.test(gap) || SPACED_DASH.test(gap)) clause++;
      if (SENT.test(gap)) first = true;
      const w = m[0];
      out.push({ w, f: this.fold(w), x: lower(w), clause, first, hy: gap === '-', cap: isCap(w), q: text[m.index! + w.length] === '?' });
      first = false; pos = m.index! + w.length;
    }
    return out;
  }

  /** One field's hits and skips. */
  matchField(raw: string): { hits: FieldHit[]; skips: Skip[] } {
    const text = raw.normalize('NFC');
    const tk = this.tokenize(text);
    const letters = [...text].filter((c) => /\p{L}/u.test(c));
    const capsField = letters.length > 0 && letters.filter((c) => /\p{Lu}/u.test(c)).length / letters.length > 0.6;
    const ptField = tk.some((t) => this.pt.has(t.f));
    const cands: Array<{ i: number; j: number; row: WordRow; idx: number[] }> = [];
    tk.forEach((t, i) => {
      for (const [exact, key] of [[false, t.f], [true, t.x]] as const) {
        for (const { row, toks } of this.index.get(`${exact ? 'x' : 'f'}:${key}`) ?? []) {
          const idx = [i]; let k = i, ok = true;
          const deny = this.deny.get(row)!;
          for (const want of toks.slice(1)) {
            let found: number | null = null;
            for (let step = 1; step <= row.gap + 1; step++) {
              const n = k + step;
              if (n >= tk.length || tk[n].clause !== t.clause) break;
              if ((exact ? tk[n].x : tk[n].f) === want) { found = n; break; }
              if (deny.has(tk[n].f)) break;
            }
            if (found === null) { ok = false; break; }
            idx.push(found); k = found;
          }
          if (ok) cands.push({ i, j: k, row, idx });
        }
      }
    });
    const consumed = new Set(cands.filter((c) => c.row.consumes).flatMap((c) => c.idx));
    const hitTokens = new Set(cands.flatMap((c) => c.idx));
    const same = (a: number, b: number) => b >= 0 && b < tk.length && tk[a].clause === tk[b].clause;
    const hits: FieldHit[] = [], skips: Skip[] = [];
    for (const { i, j, row, idx } of cands) {
      const t = tk[i], words = tk.slice(i, j + 1).map((x) => x.w).join(' ');
      const skip = (reason: SkipReason) => skips.push({ term: row.term, row, reason, words });
      if (!row.consumes && idx.some((n) => consumed.has(n))) { skip('inside a consuming phrase'); continue; }
      if (row.require_capital && (capsField || !t.cap)) { skip('capital required'); continue; }
      if (row.skip_if_capital && !capsField && t.cap) {
        const nxt = same(i, j + 1) ? tk[j + 1] : null;
        if (!t.first || nxt?.cap) { skip('capitalised'); continue; }
      }
      // Within the clause, as every rule (the list's note, 3).
      if (same(i, i - 1) && this.notAfter.get(row)!.has(tk[i - 1].f)) { skip('not after'); continue; }
      if (same(j, j + 1) && this.notBefore.get(row)!.has(tk[j + 1].f)) { skip('not before'); continue; }
      if (tk[j].q) { skip('question mark'); continue; }
      let neg = false;
      for (let n = i - 1; n >= Math.max(0, i - this.s.negation.window_before); n--) {
        if (!same(i, n)) break;
        if (this.negB.has(tk[n].f) && !(tk[n].f === 'no' && ptField)) { neg = true; break; }
      }
      if (!neg && same(i, i - 1) && this.negAdj.has(tk[i - 1].f)) neg = true;
      if (!neg && same(j, j + 1) && this.negA.has(tk[j + 1].f)) neg = true;
      if (neg) { skip('negated'); continue; }
      if (idx.length === 1) {
        const nx = same(i, i + 1) ? tk[i + 1] : null, pv = same(i, i - 1) ? tk[i - 1] : null;
        if (nx && this.org.has(nx.f)) { skip('organism name'); continue; }
        if (nx && this.mmA.has(nx.f)) { skip('man-made'); continue; }
        const beforeIs = (ws: Set<string>, needCap: boolean) => {
          const opts: number[] = pv ? [i - 1] : [];
          for (const p of this.particles) {
            const n = i - p.length;
            if (n >= 1 && p.every((w, k) => tk[n + k].f === w) && same(i, n - 1)) opts.push(n - 1);
          }
          return opts.some((n) => ws.has(tk[n].f) && (tk[n].cap || !needCap));
        };
        if (beforeIs(this.mmB, false)) { skip('man-made'); continue; }
        if (nx?.cap && this.geoA.has(nx.f)) { skip('geographic name (a)'); continue; }
        if (beforeIs(this.geoB, true)) { skip('geographic name (b)'); continue; }
        if (!capsField && t.cap) {
          if (!t.first && nx?.cap && !nx.hy && !hitTokens.has(i + 1)) { skip('geographic name (c)'); continue; }
          const specificRock = row.group === 'rock' && !row.generic;
          if (pv?.cap && !t.hy && !hitTokens.has(i - 1) && !specificRock && (!pv.first || !row.lang.split('+').includes('de'))) { skip('geographic name (d)'); continue; }
        }
      }
      hits.push({ term: row.term, row, words });
    }
    return { hits, skips };
  }

  /**
   * A record's terms: each field read on its own, then one hit a term (its first, in field order), and a generic term
   * given way where another term of its group was hit in the record.
   */
  matchRecord<F extends { field: string; text: string }>(fields: readonly F[]): { terms: Map<string, FieldHit & F>; skips: Array<Skip & F> } {
    const terms = new Map<string, FieldHit & F>();
    const skips: Array<Skip & F> = [];
    for (const f of fields) {
      if (!f.text) continue;
      const r = this.matchField(f.text);
      for (const h of r.hits) if (!terms.has(h.term)) terms.set(h.term, { ...f, ...h });
      for (const s of r.skips) skips.push({ ...f, ...s });
    }
    for (const g of GROUPS) {
      const inGroup = [...terms.keys()].filter((t) => this.groupOf.get(t) === g);
      if (inGroup.some((t) => !this.genericTerms.has(t))) for (const t of inGroup) if (this.genericTerms.has(t)) terms.delete(t);
    }
    return { terms, skips };
  }

  /** The terms a note gives, as the list's test file states them. */
  termsOf(note: string): string[] {
    return [...this.matchRecord([{ field: 'habitat', text: note }]).terms.keys()].sort();
  }
}

/** The list's two files' contents. */
export function matcherOf(csv: string, settingsJson: string): Matcher {
  return new Matcher(wordRows(csv), JSON.parse(settingsJson) as WordSettings);
}

// ---------------------------------------------------------------------------------------------- the page's words

/** The credit under the line (reply 11, part 6). */
export const habitatCredit = (version: string) => `Counted by a fixed word list, version ${version}. A note can mention more than one. Notes are in the collectors' words.`;

/** A term is named on the line only from this many records. */
export const TERM_FLOOR = 3;

/** "Of {n} wild records with a habitat note, {k} mention {term}, {j} {term} and {i} {term}." Null when no term has three. */
export function habitatLine(n: number, counts: ReadonlyArray<{ term: string; k: number }>): string | null {
  const named = counts.filter((c) => c.k >= TERM_FLOOR).slice(0, 3);
  if (!named.length) return null;
  const rest = named.slice(1).map((c) => `${c.k} ${c.term}`);
  const tail = rest.length ? (rest.length === 1 ? ` and ${rest[0]}` : `, ${rest[0]} and ${rest[1]}`) : '';
  return `Of ${n} wild records with a habitat note, ${named[0].k} mention ${named[0].term}${tail}.`;
}

/** The section's closed line and the index fact: "limestone in 31 of 39 notes". */
export const habitatFact = (n: number, top: { term: string; k: number } | undefined) => (top && top.k >= TERM_FLOOR ? `${top.term} in ${top.k} of ${n} notes` : null);

/** The foot's reason where the notes are too few: "habitat notes (2 on its open wild records; 3 are needed)". */
export const habitatFootReason = (n: number) => `habitat notes (${n === 0 ? 'none' : n} on its open wild records; 3 are needed)`;

export interface Quotation { words: string; field: string; link: string; gbifID: string }
export type PageHabitat =
  | { state: 'nothing'; n: number; foot: string }
  | { state: 'quotations'; n: number; quotations: Quotation[]; credit: string }
  | { state: 'line'; n: number; line: string | null; fact: string | null; counts: Array<{ term: string; k: number }>; quotations: Quotation[]; credit: string };

/** One collection's counted terms: a term once, from the first of its records (by id) that has it. */
export interface CollectionTerms { gbifIDs: string[]; terms: Map<string, { hit: FieldHit; field: string; text: string; gbifID: string; link: string }> }

/** A page's words from its collections: the state, the line, the commonest terms first, up to two quotations. */
export function pageHabitat(cols: CollectionTerms[], version: string, termOrder: readonly string[]): PageHabitat {
  const n = cols.length;
  if (n < 3) return { state: 'nothing', n, foot: habitatFootReason(n) };
  const tally = new Map<string, number>();
  for (const c of cols) for (const t of c.terms.keys()) tally.set(t, (tally.get(t) ?? 0) + 1);
  const pos = (t: string) => { const i = termOrder.indexOf(t); return i < 0 ? termOrder.length : i; };
  const counts = [...tally].map(([term, k]) => ({ term, k })).sort((a, b) => b.k - a.k || pos(a.term) - pos(b.term));
  const quotations: Quotation[] = [];
  for (const { term } of counts) {
    if (quotations.length >= 2) break;
    const c = cols.find((x) => x.terms.has(term) && !quotations.some((q) => x.gbifIDs.includes(q.gbifID)));
    const got = c?.terms.get(term);
    if (got) quotations.push({ words: got.text, field: got.field, link: got.link, gbifID: got.gbifID });
  }
  const credit = habitatCredit(version);
  if (n < 10) return { state: 'quotations', n, quotations, credit };
  return { state: 'line', n, line: habitatLine(n, counts), fact: habitatFact(n, counts[0]), counts, quotations, credit };
}
