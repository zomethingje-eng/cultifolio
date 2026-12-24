/**
 * Round 344 (the reviewer's reply 52, entry 14c; rule 2): a page read from a GBIF download reads at most `cap` records of
 * each GBIF key (`OccIndex`: every distinct cell first, then by a hash of the record's id, the same rule for every page),
 * and until now no line on the page said so. `occurrences.sample` keeps, for each key the page read from the download
 * whose records there exceed the cap, how many the download holds under it; the record's citation of the download then
 * says the page read at most `cap` of them.
 *
 * The count is of the download's rows under the key (`recordKeys`, as the sample is drawn), before the cap and before any
 * of the page's own rules (the range, the gardens, the defaults, another page's share). One part of a download holds a
 * record once, so the rows are distinct GBIF ids; a download in several parts gives no count (`OccIndex.heldOf`). A page
 * that reads several keys keeps a count per key, never a sum: two keys can hold the same record, so the sum would not be
 * distinct records, and the clause names the key it counts.
 */
import type { Held } from './sources/gbif';

export interface SampleKey {
  key: number;
  /** The records the download holds under the key. */
  n: number;
}
export interface Sample {
  /** The most records of one key the page read. */
  cap: number;
  /** The keys read from the download whose records exceed `cap`, the page's own key first. */
  keys: SampleKey[];
}

/** The page's sample from the keys it read (its own first), or undefined where no key read from the download exceeds the cap. */
export function sampleOf(read: ReadonlyArray<{ key: number; held?: Held }>): Sample | undefined {
  const over = read.filter((r): r is { key: number; held: Held } => !!r.held && (r.held.inside ?? r.held.n) > r.held.cap);
  if (!over.length) return undefined;
  const seen = new Set<number>();
  const keys = over.filter((r) => (seen.has(r.key) ? false : (seen.add(r.key), true))).map((r) => ({ key: r.key, n: r.held.n }));
  return { cap: Math.max(...over.map((r) => r.held.cap)), keys };
}

/** Two samples the same: the same cap and the same keys with the same counts, in the same order. */
export const sameSample = (a: Sample | undefined, b: Sample | undefined): boolean =>
  !a || !b ? !a && !b : a.cap === b.cap && a.keys.length === b.keys.length && a.keys.every((k, i) => k.key === b.keys[i].key && k.n === b.keys[i].n);

/**
 * `--fill sample` (round 344): a page on disk given its `occurrences.sample` from the download it cites, without a build.
 * The keys are those a build reads from the download: the page's own GBIF key where its record cites this download (a
 * page left to GBIF's API cites the API), and its other keys read from the download (`occurrences.keys`, `from:
 * 'download'`). Each key's count is `heldOf`'s, the build's own (`OccIndex`). Why a page is left as it is, by `why`.
 */
export type SampleFillWhy = 'gained' | 'changed' | 'removed' | 'same' | 'none over' | 'no download' | 'other download';
export interface SamplePage {
  ids?: { gbif?: number | null };
  upstream: Record<string, { detail?: string } | undefined>;
  occurrences?: { keys?: ReadonlyArray<{ key: number; from?: string }>; sample?: Sample } & Record<string, unknown>;
}
const CITE = /GBIF occurrence download https?:\/\/doi\.org\/(10\.15468\/dl\.[a-z0-9]+)/i;

export function sampleFillOf(d: SamplePage, doi: string, heldOf: (key: number) => number | undefined, cap: number): { why: SampleFillWhy; sample?: Sample; keys: number[] } {
  const cited = CITE.exec(d.upstream['gbif.occurrences']?.detail ?? '')?.[1];
  if (!cited || !d.occurrences) return { why: 'no download', keys: [] };
  if (cited.toLowerCase() !== doi.replace(/^https?:\/\/doi\.org\//i, '').toLowerCase()) return { why: 'other download', keys: [] };
  const own = d.ids?.gbif ?? undefined;
  // The page's own key read from the download: its record names the download, and the page has a key of its own. A page
  // whose own key the download left to GBIF's API (bulk/api-path.txt) cites the download only for its other keys, and
  // the download holds nothing under its own key, so `heldOf` gives it no count.
  const keys = [...(own != null ? [own] : []), ...(d.occurrences.keys ?? []).filter((k) => k.from === 'download').map((k) => k.key)];
  const sample = sampleOf(keys.map((key) => { const n = heldOf(key); return { key, ...(n != null ? { held: { n, cap } } : {}) }; }));
  const before = d.occurrences.sample;
  const why: SampleFillWhy = sameSample(before, sample) ? (sample ? 'same' : 'none over') : !before ? 'gained' : !sample ? 'removed' : 'changed';
  return { why, ...(sample ? { sample } : {}), keys };
}

/** The page with its sample set (or taken away), every other key as it was, `sample` last in `occurrences` as a build writes it after `keys`. */
export function withSample<T extends SamplePage>(d: T, sample: Sample | undefined): T {
  const { sample: _old, ...rest } = d.occurrences ?? {};
  void _old;
  return { ...d, occurrences: { ...rest, ...(sample ? { sample } : {}) } };
}
