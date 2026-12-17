/**
 * Round 300 (DATA-1 part 6, item 2): the habitat words. A fixed word list is the rule (rule 2: every figure from a fixed,
 * versioned rule anyone can re-run; no model output reaches a page). The list is data, one file: until the reviewer's
 * version 1 comes, a stand-in, marked so in the file and in everything made from it.
 *
 * A term matches as a whole word, as a stem (the word's start) or as a phrase (whole words in order); a look-alike named
 * for it never counts ("sandstone" is no hit for "sand"); a negating word within N words before it, in the same clause,
 * skips the hit ("not on limestone", "no sand"). Accents and case are folded as the list says, entry by entry.
 *
 * Counted by collection (one collection once: `collections` in habitat-records.ts): a collection has a habitat note when
 * any of its records has one, and mentions a term when any of its notes does. The page's line, as part 6.2 writes it:
 * "Of {n} wild records with a habitat note, {k} mention limestone and {j} sand." With fewer than 10 notes, quotations
 * only; with fewer than 3, nothing. Up to two quotations, word for word, each linked to its record.
 */
import { NOTE_FIELDS, type NoteRow } from './habitat-records';

export type Group = 'rock' | 'soil material' | 'microsite' | 'growth form';
export type Match = 'word' | 'stem' | 'phrase';
export interface WordEntry {
  /** The word or phrase as the list writes it. */
  term: string;
  /** ISO 639-1, or "la" for Latin. */
  lang: string;
  group: Group;
  /** The English term the page shows; terms of one meaning in several languages share it. */
  shown: string;
  match: Match;
  /** Fold accents and case before comparing (each true unless the list says false). */
  fold?: { accents?: boolean; case?: boolean };
  /** Words or phrases that start where the term does and must not count (matched as whole words, folded alike). */
  not?: string[];
}
export interface WordList {
  version: string;
  /** Set on a list that is not the reviewer's: carried into every output made from it. */
  standin?: string;
  entries: WordEntry[];
  /** Words that negate a term within the window before it, by language. */
  negation: Array<{ word: string; lang: string }>;
}

export interface MatchSettings {
  /** The negation window: a negating word this many words or fewer before the term skips it. */
  window: number;
  /** A note naming one term in two languages counts once a term (the shown term) or once a language. */
  twoLanguages: 'term' | 'language';
}
export const DEFAULT_SETTINGS: MatchSettings = { window: 4, twoLanguages: 'term' };

export function settingsLine(list: WordList, s: MatchSettings): string {
  return `word list ${list.version}${list.standin ? ` (${list.standin})` : ''}; negation window ${s.window} words; a note in two languages counts once a ${s.twoLanguages}`;
}

const foldWith = (s: string, f?: { accents?: boolean; case?: boolean }) => {
  let x = s.normalize('NFC');
  if (f?.accents !== false) x = x.normalize('NFD').replace(/\p{M}/gu, '');
  if (f?.case !== false) x = x.toLowerCase();
  return x;
};
const words = (s: string) => [...s.matchAll(/[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu)].map((m) => ({ w: m[0], at: m.index! }));

export interface Hit { entry: WordEntry; word: number; at: number; text: string }

/** The hits of one note, negated ones left out. */
export function matchNote(note: string, list: WordList, s: MatchSettings = DEFAULT_SETTINGS): Hit[] {
  const raw = words(note);
  if (!raw.length) return [];
  const neg = list.negation.map((n) => foldWith(n.word));
  const negAt = raw.map((t) => neg.includes(foldWith(t.w)));
  const hits: Hit[] = [];
  for (const e of list.entries) {
    const toks = raw.map((t) => foldWith(t.w, e.fold));
    const term = words(foldWith(e.term, e.fold)).map((t) => t.w);
    const nots = (e.not ?? []).map((n) => words(foldWith(n, e.fold)).map((t) => t.w));
    for (let i = 0; i + term.length <= toks.length; i++) {
      const ok = e.match === 'stem'
        ? term.length === 1 && toks[i].startsWith(term[0])
        : term.every((w, j) => toks[i + j] === w);
      if (!ok) continue;
      if (nots.some((n) => n.length && n.every((w, j) => toks[i + j] === w))) continue;
      let negated = false;
      // Within the window and the same clause: a comma, stop, semicolon, colon or bracket between ends it ("no sand here,
      // on limestone" counts limestone).
      for (let j = Math.max(0, i - s.window); j < i; j++) if (negAt[j] && !/[,.;:()[\]]/.test(note.slice(raw[j].at + raw[j].w.length, raw[i].at))) negated = true;
      if (negated) continue;
      const end = raw[i + term.length - 1];
      hits.push({ entry: e, word: i, at: raw[i].at, text: note.slice(raw[i].at, end.at + end.w.length) });
    }
  }
  return hits.sort((a, b) => a.at - b.at);
}

/** The counting key of a hit: its shown term, or its shown term in its language. */
export const countKey = (h: Hit, s: MatchSettings) => (s.twoLanguages === 'term' ? h.entry.shown : `${h.entry.shown}|${h.entry.lang}`);

/** The words of a record that are read: its note fields, joined in order. */
export const noteOf = (r: Pick<NoteRow, (typeof NOTE_FIELDS)[number]>) => NOTE_FIELDS.map((f) => r[f]).filter(Boolean).join(' · ');

export interface CollectionHits { records: NoteRow[]; hits: Map<string, { hit: Hit; record: NoteRow }> }
/** Each collection's counted hits: one a counting key, from its first record that has it. */
export function collectionHits(groups: NoteRow[][], list: WordList, s: MatchSettings = DEFAULT_SETTINGS): CollectionHits[] {
  return groups.map((records) => {
    const hits = new Map<string, { hit: Hit; record: NoteRow }>();
    for (const r of records) for (const h of matchNote(noteOf(r), list, s)) { const k = countKey(h, s); if (!hits.has(k)) hits.set(k, { hit: h, record: r }); }
    return { records, hits };
  });
}

export interface Quotation { words: string; link: string; gbifID: string }
export type PageHabitat =
  | { state: 'nothing'; n: number }
  | { state: 'quotations'; n: number; quotations: Quotation[] }
  | { state: 'line'; n: number; line: string | null; counts: Array<{ shown: string; k: number }>; quotations: Quotation[] };

/** The line for the two terms most mentioned (ties by the list's order); null when no term is mentioned. */
export function habitatLine(n: number, counts: ReadonlyArray<{ shown: string; k: number }>): string | null {
  const top = counts.filter((c) => c.k > 0).slice(0, 2);
  if (!top.length) return null;
  const verb = (k: number) => (k === 1 ? 'mentions' : 'mention');
  const first = `${top[0].k} ${verb(top[0].k)} ${top[0].shown}`;
  return `Of ${n} wild records with a habitat note, ${first}${top[1] ? ` and ${top[1].k} ${top[1].shown}` : ''}.`;
}

/** A page's habitat words from its collections' hits: the state, the line, up to two quotations word for word. */
export function pageHabitat(cols: CollectionHits[], list: WordList): PageHabitat {
  const n = cols.length;
  if (n < 3) return { state: 'nothing', n };
  const order = [...new Set(list.entries.map((e) => e.shown))];
  const tally = new Map<string, number>();
  // The page's figure is collections: one mentions a term however many of its records, fields or languages name it. The
  // language setting decides what the reviewer's sample counts as one hit (`countKey`), not this figure.
  for (const c of cols) for (const shown of new Set([...c.hits.values()].map((x) => x.hit.entry.shown))) tally.set(shown, (tally.get(shown) ?? 0) + 1);
  const counts = order.map((shown) => ({ shown, k: tally.get(shown) ?? 0 })).sort((a, b) => b.k - a.k || order.indexOf(a.shown) - order.indexOf(b.shown));
  const quotations: Quotation[] = [];
  for (const { shown } of counts.filter((c) => c.k > 0)) {
    if (quotations.length >= 2) break;
    const c = cols.find((x) => [...x.hits.values()].some((h) => h.hit.entry.shown === shown) && !quotations.some((q) => x.records.some((r) => r.gbifID === q.gbifID)));
    const got = c && [...c.hits.values()].find((h) => h.hit.entry.shown === shown);
    if (got) quotations.push({ words: noteOf(got.record), link: got.record.link, gbifID: got.record.gbifID });
  }
  if (n < 10) return { state: 'quotations', n, quotations };
  return { state: 'line', n, line: habitatLine(n, counts), counts, quotations };
}
