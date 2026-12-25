/**
 * Round 344 (the reviewer's reply 52, entry 14c; rule 2): a page read from a GBIF download reads at most `cap` records of
 * each GBIF key (`OccIndex`: every distinct cell first, then by a hash of the record's id, the same rule for every page),
 * and until now no line on the page said so. `occurrences.sample` keeps, for each key the page read from the download
 * whose records there exceed the cap, how many the download holds under it; the record's citation of the download then
 * says the page read at most `cap` of them.
 *
 * The count is of the download's rows under the key (`recordKeys`, as the sample is drawn), before the cap and before any
 * of the page's own rules (the range, the gardens, the defaults, another page's share). One part of a download holds a
 * record once, so the rows are distinct GBIF ids; a key with records in two parts has no count (`OccIndex.heldOf`; until
 * round 397 no key of a download in several parts had one). A page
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

/** A key read to the cap (`OccPage.downloadFull`), with the download's count under it where that is known. */
export interface FullKey { key: number; held?: Held }

/**
 * Round 397: the keys a page read as many records of as a build reads of one key, for which nothing the page keeps says
 * how many there are: no count in `said`, and none known to be at or under the cap. `dropsBetween` reads it, so that a page
 * which had a count and lost it is said by the build, whatever the cause.
 */
export function uncountedOf(full: readonly FullKey[], said: Iterable<number>): number[] {
  const s = new Set(said);
  return full.filter((r) => !s.has(r.key) && !(r.held && (r.held.inside ?? r.held.n) <= r.held.cap)).map((r) => r.key);
}

/** Two samples the same: the same cap and the same keys with the same counts, in the same order. */
export const sameSample = (a: Sample | undefined, b: Sample | undefined): boolean =>
  !a || !b ? !a && !b : a.cap === b.cap && a.keys.length === b.keys.length && a.keys.every((k, i) => k.key === b.keys[i].key && k.n === b.keys[i].n);

/**
 * `--fill sample` (round 344): a page on disk given its `occurrences.sample` from the download it cites, without a build.
 * The keys are those a build reads from the download: the page's own GBIF key where its record cites this download (a
 * page left to GBIF's API cites the API), and its other keys read from the download (`occurrences.keys`, `from:
 * 'download'`). Each key's count is `heldOf`'s, the build's own (`OccIndex`). Why a page is left as it is, by `why`.
 *
 * Round 397: by key, so that a download in several parts is filled too. A page is counted only where each of its keys has
 * its records in the part the page cites: with one in another part it is left (`other download`), and with one in two parts
 * it is left as it is (`two parts`), never `removed`. A key the page says it read from another download is not in `sample`.
 */
export type SampleFillWhy = 'gained' | 'changed' | 'removed' | 'same' | 'none over' | 'no download' | 'other download' | 'two parts';
/** What `sampleFillOf` asks of the download: its parts' DOIs, and the part a key's records are in (`OccIndex`). */
export interface SampleParts { readonly dois: readonly string[]; doiOf(key: number): string | undefined; inTwoParts(key: number): boolean }
export interface SamplePage {
  ids?: { gbif?: number | null };
  upstream: Record<string, { detail?: string } | undefined>;
  occurrences?: { keys?: ReadonlyArray<{ key: number; from?: string; doi?: string }>; sample?: Sample } & Record<string, unknown>;
}
const CITE = /GBIF occurrence download https?:\/\/doi\.org\/(10\.15468\/dl\.[a-z0-9]+)/i;

const bare = (doi: string) => doi.replace(/^https?:\/\/doi\.org\//i, '').toLowerCase();

/** `from`: the download's one DOI, or its parts. */
export function sampleFillOf(d: SamplePage, from: string | SampleParts, heldOf: (key: number) => number | undefined, cap: number): { why: SampleFillWhy; sample?: Sample; keys: number[] } {
  const cited = CITE.exec(d.upstream['gbif.occurrences']?.detail ?? '')?.[1];
  if (!cited || !d.occurrences) return { why: 'no download', keys: [] };
  const parts: SampleParts = typeof from === 'string' ? { dois: [from], doiOf: () => from, inTwoParts: () => false } : from;
  if (!parts.dois.some((x) => bare(x) === bare(cited))) return { why: 'other download', keys: [] };
  const own = d.ids?.gbif ?? undefined;
  // The page's own key read from the download: its record names the download, and the page has a key of its own. A page
  // whose own key the download left to GBIF's API (bulk/api-path.txt) cites the download only for its other keys, and
  // the download holds nothing under its own key, so `heldOf` gives it no count.
  const keys = [...(own != null ? [own] : []), ...(d.occurrences.keys ?? []).filter((k) => k.from === 'download' && (!k.doi || bare(k.doi) === bare(cited))).map((k) => k.key)];
  if (keys.some((k) => parts.inTwoParts(k))) return { why: 'two parts', keys };
  if (keys.some((k) => { const x = parts.doiOf(k); return x != null && bare(x) !== bare(cited); })) return { why: 'other download', keys };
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
