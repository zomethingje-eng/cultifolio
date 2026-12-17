/**
 * Round 300: the pilot of the habitat words (DATA-1 part 6, item 2), read from the pass's notes file, never the archive:
 * coverage for the pilot's genera, a sample of counted hits for the reviewer's hand check (the build goes ahead only if at
 * least 95% are right), and the notes that matched nothing (a model may propose words from them; the reviewer decides).
 * Three settings the reviewer has not ruled are parameters, printed in every output: the sample (even by genus and term,
 * or random), a note in two languages (once a term or once a language), and the negation window.
 */
import { collections, type NoteRow } from '../../src/lib/dossier/habitat-records';
import { collectionHits, pageHabitat, noteOf, settingsLine, type MatchSettings, type WordList, type PageHabitat } from '../../src/lib/dossier/habitat-words';

export const PILOT_GENERA = ['Ariocarpus', 'Haemanthus', 'Penstemon', 'Masdevallia', 'Lithops', 'Conophytum', 'Aloe', 'Agave', 'Tillandsia', 'Drosera', 'Sarracenia', 'Crocus'];

export interface SampleSettings { n: number; how: 'even' | 'random'; seed: number }
export const DEFAULT_SAMPLE: SampleSettings = { n: 300, how: 'even', seed: 300 };

export interface PilotHit { genus: string; page: string; gbifID: string; link: string; term: string; shown: string; lang: string; group: string; matched: string; note: string }
export interface PageRow { genus: string; page: string; name: string; records: number; collections: number; withHit: number; habitat: PageHabitat }
export interface GenusRow { genus: string; pages: number; withNotes: number; records: number; collections: number; withHit: number; nothing: number; quotations: number; line: number }

/** A seeded generator (mulberry32), so a sample is the same each run. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function shuffle<T>(xs: T[], r: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** `n` hits: evenly, round by round, across the cells of genus and term (each cell shuffled by the seed); or at random. */
export function sampleHits(hits: PilotHit[], s: SampleSettings): PilotHit[] {
  const r = rng(s.seed);
  const ordered = [...hits].sort((a, b) => (a.genus + a.shown + a.gbifID + a.page).localeCompare(b.genus + b.shown + b.gbifID + b.page));
  if (s.how === 'random') return shuffle(ordered, r).slice(0, s.n);
  const cells = new Map<string, PilotHit[]>();
  for (const h of ordered) { const k = `${h.genus}|${h.shown}`; cells.set(k, [...(cells.get(k) ?? []), h]); }
  const queues = [...cells.keys()].sort().map((k) => shuffle(cells.get(k)!, r));
  const out: PilotHit[] = [];
  for (let round = 0; out.length < s.n && queues.some((q) => q.length > round); round++)
    for (const q of queues) { if (out.length >= s.n) break; if (q[round]) out.push(q[round]); }
  return out;
}

/**
 * The pilot over the notes rows of the pages given (`pages`: key → name, the pilot's genera only). Pages with no note row
 * are counted in their genus and have no row of their own.
 */
export function pilot(rows: Iterable<NoteRow>, pages: ReadonlyMap<string, string>, list: WordList, m: MatchSettings, s: SampleSettings) {
  const genusOf = (name: string) => name.split(' ')[0];
  const byPage = new Map<string, NoteRow[]>();
  for (const r of rows) if (pages.has(r.page)) byPage.set(r.page, [...(byPage.get(r.page) ?? []), r]);
  const pageRows: PageRow[] = [];
  const hits: PilotHit[] = [];
  const unmatched = new Map<string, { n: number; example: NoteRow }>();
  for (const [page, rs] of [...byPage].sort(([a], [b]) => a.localeCompare(b))) {
    const name = pages.get(page)!, genus = genusOf(name);
    const cols = collectionHits(collections(rs), list, m);
    for (const c of cols) {
      for (const [k, { hit, record }] of c.hits) hits.push({ genus, page, gbifID: record.gbifID, link: record.link, term: hit.entry.term, shown: hit.entry.shown, lang: k.includes('|') ? k.split('|')[1] : hit.entry.lang, group: hit.entry.group, matched: hit.text, note: noteOf(record) });
      if (!c.hits.size) for (const r of c.records) { const t = noteOf(r); const u = unmatched.get(t); if (u) u.n++; else unmatched.set(t, { n: 1, example: r }); }
    }
    pageRows.push({ genus, page, name, records: rs.length, collections: cols.length, withHit: cols.filter((c) => c.hits.size).length, habitat: pageHabitat(cols, list) });
  }
  const genera: GenusRow[] = [...new Set([...pages.values()].map(genusOf))].sort().map((genus) => {
    const ps = pageRows.filter((p) => p.genus === genus);
    return { genus, pages: [...pages.values()].filter((n) => genusOf(n) === genus).length, withNotes: ps.length, records: ps.reduce((a, p) => a + p.records, 0), collections: ps.reduce((a, p) => a + p.collections, 0), withHit: ps.reduce((a, p) => a + p.withHit, 0), nothing: ps.filter((p) => p.habitat.state === 'nothing').length, quotations: ps.filter((p) => p.habitat.state === 'quotations').length, line: ps.filter((p) => p.habitat.state === 'line').length };
  });
  return { pageRows, genera, hits, sample: sampleHits(hits, s), unmatched: [...unmatched].sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0])) };
}

/** The first lines of every output: the stand-in mark (when the list is one) and every setting. */
export function outputHead(list: WordList, m: MatchSettings, s: SampleSettings): string[] {
  return [
    ...(list.standin ? [`# ${list.standin.toUpperCase()}: made from ${list.version}; nothing here is the reviewer's list or reaches a page`] : []),
    `# settings: ${settingsLine(list, m)}; sample ${s.n} hits, ${s.how === 'even' ? 'evenly by genus and term' : 'at random'}, seed ${s.seed}`
  ];
}
