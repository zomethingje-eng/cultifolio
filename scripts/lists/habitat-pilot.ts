/**
 * Round 300: the pilot of the habitat words (DATA-1 part 6, item 2), read from the pass's notes file, never the archive,
 * by the reviewer's word list (version 1, then 1.1 after his reply 14), and the reviewer's rulings of 17 December:
 * - a page reads only its wild records inside Kew's native range, by the build's own test (rangeTest), where the page was
 *   range-tested; on one page the same text from the same dataset counts once; a record that hits "leave out" is left
 *   out and never quoted (reply 14);
 * - the 300 for the hand check: 20 from each genus by a seeded draw, then 60 from hits on rows whose language holds no
 *   "en", the shortfall at random from all hits; each line the record's address, the field, the note whole, the term,
 *   the row's id;
 * - 100 skips at random across the reasons, with the note; 100 notes that matched nothing; hits by row id for all 12
 *   genera, every row listed;
 * - the bar: 285 of 300 right, and no term wrong on more than three of its sampled hits.
 */
import { collections, NOTE_FIELDS, type NoteRow } from '../../src/lib/dossier/habitat-records';
import { pageHabitat, LEAVE_OUT, type Matcher, type FieldHit, type CollectionTerms, type PageHabitat, type SkipReason, type QuoteCandidate } from '../../src/lib/dossier/habitat-words';

export const PILOT_GENERA = ['Ariocarpus', 'Haemanthus', 'Penstemon', 'Masdevallia', 'Lithops', 'Conophytum', 'Aloe', 'Agave', 'Tillandsia', 'Drosera', 'Sarracenia', 'Crocus'];
export const SAMPLE = { perGenus: 20, nonEnglish: 60, total: 300 };

/** Where each skip's rule is in the list: its settings key, or the row's column (the module's words for the four place-name tests differ). */
export const RULE_IN_LIST: Record<SkipReason, string> = {
  'inside a consuming phrase': 'row column consumes', 'capital required': 'row column require_capital', capitalised: 'row column skip_if_capital; place_names.skip_if_capital',
  'not after': 'row column not_after', 'not before': 'row column not_before', 'not only before': 'row column only_before (1.7)', 'question mark': 'question_mark', negated: 'negation',
  'plant name': 'binomial', 'organism name': 'organism_words', 'man-made': 'man_made',
  'geographic name (a)': 'place_names, rule (a)', 'geographic name (b)': 'place_names, rule (b)', 'geographic name (c)': 'place_names, rule (c)', 'geographic name (d)': 'place_names, rule (d)', 'geographic name (e)': 'place_names, rule (e)'
};

/**
 * The question that goes to the reviewer with the pilot (the coordinator's of 17 December): whether not_after and
 * not_before look across a clause's end. The note says no rule does; the reference script checks the neighbouring token
 * whatever the clause. One made-up note tells the two apart: row W0716 ("brak", not before "water").
 */
export const CLAUSE_QUESTION = [
  '## A question for the reviewer before the hits',
  '',
  "`not_after` and `not_before` are read inside the clause, as the note's rule 3 says (\"no rule looks across a clause's end\"). The reference script reads the token next to the hit whatever the clause. No test note tells the two apart; this made-up one does:",
  '',
  '> Vlakte, brak; water staan na reën',
  '',
  'Here "brak" (row W0716, saline or alkali ground, `not_before` water) is followed by "water" across a semicolon. This matcher counts saline or alkali ground; the reference script would skip it as "not before". Which is meant?',
  ''
];

export interface PilotHit { genus: string; page: string; gbifID: string; link: string; field: string; note: string; term: string; rowId: string; lang: string; words: string }
export interface PilotSkip { genus: string; page: string; gbifID: string; link: string; field: string; note: string; term: string; rowId: string; reason: string; words: string }
export interface PilotNote { genus: string; page: string; gbifID: string; link: string; field: string; note: string }
export interface PageRow { genus: string; page: string; name: string; records: number; inRange: number; repeats: number; leftOut: number; collections: number; withHit: number; habitat: PageHabitat }
export interface GenusRow { genus: string; pages: number; withNotes: number; records: number; inRange: number; outside: number; noPoint: number; institution: number; defaultPoint: number; untested: number; repeats: number; leftOut: number; collections: number; withHit: number; nothing: number; quotations: number; unnamed: number; line: number }
/**
 * Where a record stands by the build's own rules for the records a page reads (build.ts, readRecords), in its order: no
 * point; within 1 km of a botanic garden, herbarium or zoo; at a dataset's default point; outside Kew's native range; in
 * it; or on a page the build did not range-test, where every record is kept.
 */
export type RangeVerdict = 'in' | 'out' | 'no point' | 'institution' | 'default point' | 'not tested';
export const READ_VERDICTS: ReadonlySet<RangeVerdict> = new Set(['in', 'not tested']);
export interface DatasetText { dataset: string; text: string; records: number; pages: Set<string>; genera: Set<string> }
/** A record's note as one text, for "the same text from the same dataset counts once" (whitespace and case folded). */
export const noteText = (r: NoteRow) => NOTE_FIELDS.map((f) => r[f].replace(/\s+/g, ' ').trim().toLowerCase()).join(' | ');

/** A seeded generator (mulberry32), so a draw is the same each run. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function shuffle<T>(xs: readonly T[], r: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const hitKey = (h: PilotHit) => `${h.page}|${h.gbifID}|${h.term}`;
const byKey = <T extends { page: string; gbifID: string }>(a: T, b: T) => a.page.localeCompare(b.page) || (Number(a.gbifID) || 0) - (Number(b.gbifID) || 0);

/** The 300: 20 a genus, then 60 from rows with no English, then the shortfall at random from all hits. */
export function sampleHits(hits: readonly PilotHit[], genera: readonly string[], seed: number, o = SAMPLE): PilotHit[] {
  const r = rng(seed);
  const all = [...hits].sort((a, b) => byKey(a, b) || a.term.localeCompare(b.term));
  const taken = new Set<string>(), out: PilotHit[] = [];
  const take = (h: PilotHit) => { taken.add(hitKey(h)); out.push(h); };
  for (const g of genera) for (const h of shuffle(all.filter((x) => x.genus === g), r).slice(0, o.perGenus)) take(h);
  const noEn = all.filter((h) => !h.lang.split('+').includes('en') && !taken.has(hitKey(h)));
  for (const h of shuffle(noEn, r).slice(0, o.nonEnglish)) take(h);
  for (const h of shuffle(all.filter((x) => !taken.has(hitKey(x))), r)) { if (out.length >= o.total) break; take(h); }
  return out.slice(0, o.total);
}

/** `n` skips at random across the reasons: round by round over the reasons, each reason's skips drawn by the seed. */
export function sampleSkips(skips: readonly PilotSkip[], n: number, seed: number): PilotSkip[] {
  const r = rng(seed);
  const by = new Map<string, PilotSkip[]>();
  for (const s of [...skips].sort((a, b) => byKey(a, b) || a.rowId.localeCompare(b.rowId))) by.set(s.reason, [...(by.get(s.reason) ?? []), s]);
  const queues = [...by.keys()].sort().map((k) => shuffle(by.get(k)!, r));
  const out: PilotSkip[] = [];
  for (let round = 0; out.length < n && queues.some((q) => q.length > round); round++) for (const q of queues) { if (out.length >= n) break; if (q[round]) out.push(q[round]); }
  return out;
}

/**
 * The pilot over the notes rows of the pages given (`pages`: key → name, the pilot's genera only). A collection is read as
 * one record: all its records' fields, each on its own, a term once (from its first record by id that has it), a generic
 * term giving way to another of its group.
 */
export function pilot(rows: Iterable<NoteRow>, pages: ReadonlyMap<string, string>, m: Matcher, seed: number, inRange: (r: NoteRow) => RangeVerdict = () => 'not tested') {
  const genusOf = (name: string) => name.split(' ')[0];
  const byPage = new Map<string, NoteRow[]>();
  for (const r of rows) if (pages.has(r.page)) byPage.set(r.page, [...(byPage.get(r.page) ?? []), r]);
  const pageRows: PageRow[] = [], hits: PilotHit[] = [], skips: PilotSkip[] = [], unmatched: PilotNote[] = [], leftOut: PilotHit[] = [];
  const range = new Map<string, Record<RangeVerdict, number>>(PILOT_GENERA.map((g) => [g, { in: 0, out: 0, 'no point': 0, institution: 0, 'default point': 0, 'not tested': 0 }]));
  const texts = new Map<string, DatasetText>();
  const termOrder = m.rows.map((r) => r.term).filter((t, i, a) => a.indexOf(t) === i);
  const byId = (a: NoteRow, b: NoteRow) => (Number(a.gbifID) || 0) - (Number(b.gbifID) || 0);
  for (const [page, all] of [...byPage].sort(([a], [b]) => a.localeCompare(b))) {
    const name = pages.get(page)!, genus = genusOf(name);
    // Kew's native range, by the build's own test; a page the build did not range-test keeps every record.
    const read = all.filter((r) => { const v = inRange(r); range.get(genus)![v]++; return READ_VERDICTS.has(v); });
    // On one page, the same text from the same dataset counts once: the first record by id.
    const seen = new Set<string>(), rs: NoteRow[] = [];
    for (const r of [...read].sort(byId)) {
      const t = noteText(r), k = `${r.datasetKey}\u0001${t}`;
      const d = texts.get(k) ?? { dataset: r.datasetKey, text: NOTE_FIELDS.map((f) => r[f]).filter(Boolean).join(' | '), records: 0, pages: new Set<string>(), genera: new Set<string>() };
      d.records++; d.pages.add(page); d.genera.add(genus); texts.set(k, d);
      if (!seen.has(k)) { seen.add(k); rs.push(r); }
    }
    let left = 0;
    const cols: CollectionTerms[] = [];
    for (const records of collections(rs)) {
      const fields = records.flatMap((r) => NOTE_FIELDS.filter((f) => r[f]).map((f) => ({ field: f, text: r[f], gbifID: r.gbifID, link: r.link })));
      const got = m.matchRecord(fields);
      for (const s of got.skips) skips.push({ genus, page, gbifID: s.gbifID, link: s.link, field: s.field, note: s.text, term: s.term, rowId: s.row.id, reason: s.reason, words: s.words });
      if (got.leftOut.size) {
        left++;
        for (const [term, h] of got.leftOut) leftOut.push({ genus, page, gbifID: h.gbifID, link: h.link, field: h.field, note: h.text, term, rowId: h.row.id, lang: h.row.lang, words: h.words });
        continue;
      }
      for (const r of records) if (!NOTE_FIELDS.some((f) => r[f] && m.matchField(r[f], f).hits.length)) for (const f of NOTE_FIELDS) if (r[f]) unmatched.push({ genus, page, gbifID: r.gbifID, link: r.link, field: f, note: r[f] });
      const terms = new Map<string, { hit: FieldHit; field: string; text: string; gbifID: string; link: string }>();
      for (const [term, h] of got.terms) {
        terms.set(term, { hit: h, field: h.field, text: h.text, gbifID: h.gbifID, link: h.link });
        hits.push({ genus, page, gbifID: h.gbifID, link: h.link, field: h.field, note: h.text, term, rowId: h.row.id, lang: h.row.lang, words: h.words });
      }
      const quotes: QuoteCandidate[] = records.flatMap((r) => NOTE_FIELDS.filter((f) => r[f]).map((f) => ({ field: f, text: r[f], gbifID: r.gbifID, link: r.link, collector: r.recordedBy, terms: [...new Set(m.matchField(r[f], f).hits.map((h) => h.term).filter((t) => terms.has(t)))] })));
      cols.push({ gbifIDs: records.map((r) => r.gbifID), terms, quotes });
    }
    pageRows.push({ genus, page, name, records: all.length, inRange: read.length, repeats: read.length - rs.length, leftOut: left, collections: cols.length, withHit: cols.filter((c) => c.terms.size).length, habitat: pageHabitat(cols, m.version, termOrder, m.inLine) });
  }
  const names = [...pages.values()];
  const sum = (ps: PageRow[], k: 'records' | 'inRange' | 'repeats' | 'leftOut' | 'collections' | 'withHit') => ps.reduce((a, p) => a + p[k], 0);
  const genera: GenusRow[] = PILOT_GENERA.map((genus) => {
    const ps = pageRows.filter((p) => p.genus === genus), rg = range.get(genus)!;
    const st = (s: PageHabitat['state']) => ps.filter((p) => p.habitat.state === s).length;
    return { genus, pages: names.filter((n) => genusOf(n) === genus).length, withNotes: ps.length, records: sum(ps, 'records'), inRange: rg.in, outside: rg.out, noPoint: rg['no point'], institution: rg.institution, defaultPoint: rg['default point'], untested: rg['not tested'], repeats: sum(ps, 'repeats'), leftOut: sum(ps, 'leftOut'), collections: sum(ps, 'collections'), withHit: sum(ps, 'withHit'), nothing: st('nothing'), quotations: st('quotations'), unnamed: st('unnamed'), line: st('line') };
  });
  const datasetTexts = [...texts.values()].filter((d) => d.records > 1).sort((a, b) => b.records - a.records || a.dataset.localeCompare(b.dataset) || a.text.localeCompare(b.text));
  const byRow = new Map(m.rows.map((r) => [r.id, 0]));
  for (const h of hits) byRow.set(h.rowId, (byRow.get(h.rowId) ?? 0) + 1);
  const r = rng(seed + 1);
  return {
    pageRows, genera, hits, skips, unmatched, byRow, leftOut, datasetTexts,
    sample: sampleHits(hits, PILOT_GENERA, seed),
    skipSample: sampleSkips(skips, 100, seed + 2),
    unmatchedSample: shuffle([...unmatched].sort(byKey), r).slice(0, 100)
  };
}

/** The first lines of every output: the list's version and the draw's settings. */
export function outputHead(m: Matcher, seed: number): string[] {
  return [`# word list version ${m.version} (scripts/lists/habitat-words/, ${m.rows.length} rows); seed ${seed}; the 300: ${SAMPLE.perGenus} from each genus, then ${SAMPLE.nonEnglish} from rows with no English, the rest at random from all hits; the bar: 285 of 300 right and no term wrong on more than three of its sampled hits`];
}

export const tenPagesMark = (version: string) => `word list version ${version}, before the reviewer's hand check`;
/** Version 1's mark, as its ten pages were sent. */
export const TEN_PAGES_MARK = tenPagesMark('1');
/**
 * Ten pages' habitat-notes words as a page would read them, for the owner's reading: five with a line, three with
 * quotations only, two with the foot's reason, drawn by the seed (fewer where a state has fewer pages).
 */
export function tenPages(pageRows: readonly PageRow[], seed: number, version = '1'): string[] {
  const r = rng(seed + 3);
  const pick = (states: ReadonlyArray<PageHabitat['state']>, n: number) => shuffle(pageRows.filter((p) => states.includes(p.habitat.state)), r).slice(0, n);
  const out = [`# Ten pages' habitat notes (${tenPagesMark(version)})`, ''];
  for (const p of [...pick(['line'], 5), ...pick(['quotations', 'unnamed'], 3), ...pick(['nothing'], 2)]) {
    const h = p.habitat;
    out.push(`## *${p.name}* (${p.page})`, '');
    if (h.state === 'nothing') { out.push(`Not shown. The section's foot: "${h.foot}"`, ''); continue; }
    if (h.state === 'line') out.push(h.line, '', `Index fact: "${h.fact}"`, '');
    if (h.state === 'unnamed') out.push(`Index fact: "${h.fact}"`, '');
    for (const q of h.quotations) out.push(`> ${q.words} ([record](${q.link}), ${q.field})`, '');
    out.push(`*${h.credit}*`, '');
  }
  return out;
}
