/**
 * The owner's count of D48 (round 300's decisions, 17 December 2026), made once word list 1.4 is the build's: how many wild
 * records carry a "leave out" hit (a note that says the plant was cultivated), and how many pages would lose a tenth or
 * more of their wild records if the wild rule left such records out.
 *
 * Round 300's notes files keep only CC0 and CC BY records (the quotable ones), but the wild rule moves the climate figures,
 * the map and the counts, which read every wild record whatever its licence. So this reads the records file again: every
 * record mapped to a page and wild as the build reads wild, of any licence, is counted on its page, and matched by the
 * list when it carries a note. Nothing here touches a page or changes a rule.
 */
import { columnMap, pick, pagesOf, isWild, isOpenRecord, NOTE_FIELDS, type PageMap } from '../../src/lib/dossier/habitat-records';
import type { Matcher } from '../../src/lib/dossier/habitat-words';
import { lines } from './zip-member';
import type { Readable } from 'node:stream';

/**
 * How the build reads a record for a page (round 300's pilot, `RangeVerdict`, by build.ts's readRecords): with no point it is
 * not read; within 1 km of a botanic garden, herbarium or zoo, or at a dataset's default point, it is left out; outside
 * the page's native range it is only counted (`nOutsideRange`), never drawn on the map nor read for the climate; inside,
 * or on a page the build did not range-test, it is read.
 */
export type Verdict = 'in' | 'out' | 'no point' | 'institution' | 'default point' | 'not tested';
export const VERDICTS: readonly Verdict[] = ['in', 'not tested', 'out', 'no point', 'institution', 'default point'];
export const READ: ReadonlySet<Verdict> = new Set(['in', 'not tested']);
const noVerdicts = (): Record<Verdict, number> => ({ in: 0, 'not tested': 0, out: 0, 'no point': 0, institution: 0, 'default point': 0 });

/**
 * One page's wild records, and those a "leave out" term would take: all of them, those with coordinates ("point"), and
 * those the page reads (`read`: inside its native range, or on a page not range-tested), the ones its map and climate use.
 */
export interface PageCount { wild: number; wildPoint: number; out: number; outPoint: number; read: number; outRead: number }
/** A record a "leave out" term took, kept for the hand check. */
export interface OutSample { gbifID: string; pages: string[]; license: string; field: string; note: string; term: string; words: string; verdict: Verdict }
export interface LeaveOutCounts {
  lines: number; bytes: number; records: number;
  /** records mapped to no page, and records mapped but not wild (counted once each, however many pages) */
  noPage: number; notWild: number;
  /** wild records mapped to a page, those with a note, and those a "leave out" term took; each record once */
  wild: number; withNote: number; out: number;
  /** the same three among CC0 and CC BY records only: round 300's notes files hold these, so a trial can be checked against them */
  open: { wild: number; withNote: number; out: number };
  pages: Map<string, PageCount>;
  /** each "leave out" term, by the records it took (a record taken by two terms counts for each) */
  terms: Map<string, number>;
  /** each row of the list that took a record (its id, language and pattern: all 59 "leave out" rows share the term
   *  "cultivated"), by the records it took, with a seeded sample of up to `perRow` of them, for a reading row by row */
  rows: Map<string, number>;
  rowSamples: Map<string, OutSample[]>;
  /** each row's taken records by how its first page reads them (inside the range, outside it, no point, ...) */
  rowVerdicts: Map<string, Record<Verdict, number>>;
  samples: OutSample[];
}

/** A seeded draw (mulberry32), so a run's hand-check sample is the same each time. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function emptyCounts(): LeaveOutCounts {
  return { lines: 0, bytes: 0, records: 0, noPage: 0, notWild: 0, wild: 0, withNote: 0, out: 0, open: { wild: 0, withNote: 0, out: 0 }, pages: new Map(), terms: new Map(), rows: new Map(), rowSamples: new Map(), rowVerdicts: new Map(), samples: [] };
}

/** One record into the counts: the rule the whole pass rests on, held by r347a. */
export type VerdictOf = (r: ReturnType<typeof pick>, page: string) => Verdict;
/** A taken record as the taken file keeps it, for the range test run over that file alone (the coordinator's (c)). */
export const TAKEN_HEADER = ['gbifID', 'pages', 'row', 'term', 'decimalLatitude', 'decimalLongitude', 'countryCode', 'stateProvince', 'coordinateUncertaintyInMeters', 'license', 'field', 'note'] as const;
export const takenLine = (r: ReturnType<typeof pick>, pages: readonly string[], row: string, s: OutSample) =>
  [r.gbifID, pages.join(' '), row, s.term, r.decimalLatitude, r.decimalLongitude, r.countryCode, r.stateProvince, r.coordinateUncertaintyInMeters, r.license, s.field, s.note].map((v) => String(v).replace(/[\t\r\n]+/g, ' ')).join('\t');
export function countRecord(c: LeaveOutCounts, r: ReturnType<typeof pick>, pages: readonly string[], m: Matcher, sample: { keep: number; draw: () => number; perRow?: number }, verdictOf: VerdictOf = () => 'not tested', onTaken?: (line: string) => void): void {
  c.records++;
  if (!pages.length) { c.noPage++; return; }
  if (!isWild(r)) { c.notWild++; return; }
  const open = isOpenRecord(r.license);
  const point = r.decimalLatitude !== '' && r.decimalLongitude !== '';
  c.wild++; if (open) c.open.wild++;
  const fields = NOTE_FIELDS.filter((f) => r[f]).map((f) => ({ field: f, text: r[f] }));
  const verdicts = pages.map((p) => verdictOf(r, p));
  let out = false;
  if (fields.length) {
    c.withNote++; if (open) c.open.withNote++;
    const got = m.matchRecord(fields);
    if (got.leftOut.size) {
      out = true;
      c.out++; if (open) c.open.out++;
      for (const t of got.leftOut.keys()) c.terms.set(t, (c.terms.get(t) ?? 0) + 1);
      // the hand check's sample: a reservoir of `keep` records, each taken record as likely as any other
      const [term, h] = [...got.leftOut][0];
      const s: OutSample = { gbifID: r.gbifID, pages: [...pages], license: r.license, field: h.field, note: h.text, term, words: h.words, verdict: verdicts[0] };
      if (c.samples.length < sample.keep) c.samples.push(s);
      else { const j = Math.floor(sample.draw() * c.out); if (j < sample.keep) c.samples[j] = s; }
      // the row that took it, and that row's own reservoir
      const row = `${h.row.id} ${h.row.lang} ${h.row.pattern}`, n = (c.rows.get(row) ?? 0) + 1, per = sample.perRow ?? 50;
      c.rows.set(row, n);
      const rv = c.rowVerdicts.get(row) ?? noVerdicts(); rv[verdicts[0]]++; c.rowVerdicts.set(row, rv);
      onTaken?.(takenLine(r, pages, row, s));
      const rs = c.rowSamples.get(row) ?? [];
      if (rs.length < per) rs.push(s); else { const j = Math.floor(sample.draw() * n); if (j < per) rs[j] = s; }
      c.rowSamples.set(row, rs);
    }
  }
  pages.forEach((p, i) => {
    const pc = c.pages.get(p) ?? { wild: 0, wildPoint: 0, out: 0, outPoint: 0, read: 0, outRead: 0 };
    const read = READ.has(verdicts[i]);
    pc.wild++; if (point) pc.wildPoint++; if (read) pc.read++;
    if (out) { pc.out++; if (point) pc.outPoint++; if (read) pc.outRead++; }
    c.pages.set(p, pc);
  });
}

/** Read a records file (a DWCA's occurrence.txt or an SQL download's csv) and count. `limitBytes` stops after that many bytes unpacked. */
export async function countPass(stream: Readable, map: PageMap, under: ReadonlyMap<number, readonly number[]>, m: Matcher, o: { part?: { i: number; of: number }; limitBytes?: number; every?: number; progress?: (c: LeaveOutCounts) => void; keep?: number; perRow?: number; seed?: number; verdictOf?: VerdictOf; onTaken?: (line: string) => void } = {}): Promise<LeaveOutCounts> {
  const bytes = { n: 0 };
  const c = emptyCounts();
  const sample = { keep: o.keep ?? 200, perRow: o.perRow, draw: seeded(o.seed ?? 48) };
  let cm: ReturnType<typeof columnMap> | null = null;
  let next = o.every ?? Infinity;
  // Round 357: one part of `of`, every of-th line from the part's own; the parts add to the whole (r357b).
  let at = -1;
  for await (const line of lines(stream, bytes)) {
    if (!cm) { cm = columnMap(line); if (!o.part || o.part.i === 1) c.lines++; continue; }
    at++;
    if (o.part && at % o.part.of !== o.part.i - 1) {
      if (o.limitBytes && bytes.n >= o.limitBytes) break;
      continue;
    }
    c.lines++;
    if (!line) continue;
    const r = pick(line, cm);
    countRecord(c, r, pagesOf(r, map, under), m, sample, o.verdictOf, o.onTaken);
    c.bytes = bytes.n;
    if (c.bytes >= next) { o.progress?.(c); next += o.every!; }
    if (o.limitBytes && c.bytes >= o.limitBytes) break;
  }
  c.bytes = bytes.n;
  return c;
}

/** The shares a page would lose, by the rule the owner is asked about: wild records, and wild records with coordinates. */
export function pageShares(pages: ReadonlyMap<string, PageCount>): Array<{ page: string } & PageCount & { share: number; sharePoint: number; shareRead: number }> {
  return [...pages].map(([page, p]) => ({ page, ...p, share: p.wild ? p.out / p.wild : 0, sharePoint: p.wildPoint ? p.outPoint / p.wildPoint : 0, shareRead: p.read ? p.outRead / p.read : 0 }))
    .sort((a, b) => b.shareRead - a.shareRead || b.share - a.share || b.out - a.out || a.page.localeCompare(b.page));
}

/** D48's two numbers, and the tenth's count by both readings. */
export function summary(c: LeaveOutCounts): { wild: number; out: number; pages: number; pagesWithOut: number; tenth: number; tenthPoint: number; tenthRead: number; tenthRead10: number } {
  const s = pageShares(c.pages);
  return { wild: c.wild, out: c.out, pages: s.length, pagesWithOut: s.filter((p) => p.out > 0).length, tenth: s.filter((p) => p.share >= 0.1).length, tenthPoint: s.filter((p) => p.sharePoint >= 0.1).length,
    // the pages whose map and climate would lose a tenth of the records they read; and of those, the ones reading ten or more
    tenthRead: s.filter((p) => p.shareRead >= 0.1).length, tenthRead10: s.filter((p) => p.shareRead >= 0.1 && p.read >= 10).length };
}

/** Two passes' counts as one (the archive and the SQL download read different pages, but a page may be in both). */
export function mergeCounts(a: LeaveOutCounts, b: LeaveOutCounts, keep = 200): LeaveOutCounts {
  const c = emptyCounts();
  for (const k of ['lines', 'bytes', 'records', 'noPage', 'notWild', 'wild', 'withNote', 'out'] as const) c[k] = a[k] + b[k];
  for (const k of ['wild', 'withNote', 'out'] as const) c.open[k] = a.open[k] + b.open[k];
  for (const src of [a, b]) {
    for (const [r, n] of src.rows) c.rows.set(r, (c.rows.get(r) ?? 0) + n);
    for (const [r, xs] of src.rowSamples) c.rowSamples.set(r, [...(c.rowSamples.get(r) ?? []), ...xs].slice(0, 50));
    for (const [p, v] of src.pages) { const t = c.pages.get(p) ?? { wild: 0, wildPoint: 0, out: 0, outPoint: 0, read: 0, outRead: 0 }; t.wild += v.wild; t.wildPoint += v.wildPoint; t.out += v.out; t.outPoint += v.outPoint; t.read += v.read; t.outRead += v.outRead; c.pages.set(p, t); }
    for (const [r, v] of src.rowVerdicts) { const t = c.rowVerdicts.get(r) ?? noVerdicts(); for (const k of VERDICTS) t[k] += v[k]; c.rowVerdicts.set(r, t); }
    for (const [t, n] of src.terms) c.terms.set(t, (c.terms.get(t) ?? 0) + n);
  }
  c.samples = [...a.samples, ...b.samples].slice(0, keep);
  return c;
}

/** A taken file's line, read back. */
export type TakenRow = Record<(typeof TAKEN_HEADER)[number], string>;
export function takenRow(line: string): TakenRow {
  const v = line.split('\t');
  return Object.fromEntries(TAKEN_HEADER.map((k, i) => [k, v[i] ?? ''])) as TakenRow;
}

/**
 * The second step of choice (c): the taken records alone, each tested for each of its pages as the build reads it. Per
 * row: its records by how their pages read them (a record on two pages counts for each page). Per page: the taken records
 * it reads, against the records it reads by its own dossier (`readsOf`: the in-range records the build counted, or null
 * where the dossier gives none).
 */
export function tallyTaken(rows: Iterable<TakenRow>, verdictOf: (r: TakenRow, page: string) => Verdict, readsOf: (page: string) => number | null) {
  const byRow = new Map<string, Record<Verdict, number> & { records: number }>();
  const byPage = new Map<string, { taken: number; takenRead: number; reads: number | null }>();
  for (const r of rows) {
    const rv = byRow.get(r.row) ?? { ...noVerdicts(), records: 0 };
    rv.records++;
    for (const p of r.pages.split(' ').filter(Boolean)) {
      const v = verdictOf(r, p);
      rv[v]++;
      const pc = byPage.get(p) ?? { taken: 0, takenRead: 0, reads: readsOf(p) };
      pc.taken++; if (READ.has(v)) pc.takenRead++;
      byPage.set(p, pc);
    }
    byRow.set(r.row, rv);
  }
  const pages = [...byPage].map(([page, p]) => ({ page, ...p, share: p.reads ? p.takenRead / p.reads : null }))
    .sort((a, b) => (b.share ?? -1) - (a.share ?? -1) || b.takenRead - a.takenRead || a.page.localeCompare(b.page));
  return { byRow, pages };
}
