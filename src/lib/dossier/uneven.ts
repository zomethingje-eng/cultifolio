/**
 * Round 382 (the reviewer's replies 91 and 96): a page read through GBIF's search has its newest 300 records and 300 from
 * each of up to five native regions, whatever each region holds. Where GBIF holds far more than that, the regions weigh as
 * the reading took them and not as they are, and the middle of the records is the middle of no plant's range: 866 pages
 * stood so until round 382. A page read so again is held by the build and said, never written silently.
 *
 * Two signs, either enough, and only on a reading by regions:
 * - `UNEVEN_SHARE` or more of the records stand in the wrong region by GBIF's own counts of the regions;
 * - the middle of the open records is `UNEVEN_KM` or more from the middle of all of them.
 * Of the 890 readings kept from GBIF's search on 23 December 2026, 830 show one or both. The share was a quarter at first
 * and let 149 through: read again from the downloads, the average coldest night moved by over 5 °C on 76 of them, so the
 * share was brought down to 15% (the reviewer's reply 98). That lets 60 through, 24 of which moved by over 5 °C.
 * The second is a sign only of a reading by regions: open and restricted records stand far apart on 85 of the 888 pages
 * read from the downloads too, and none of those is held.
 */
import type { BoxRead } from './sources/gbif';

export const UNEVEN_SHARE = 0.15;
export const UNEVEN_KM = 500;

/** The share of the records read that stand in the wrong region: 0 where each was read at its share of GBIF's count. */
export function unevenBy(boxes: readonly BoxRead[] | undefined): number {
  const n = (boxes ?? []).reduce((t, b) => t + b.n, 0), read = (boxes ?? []).reduce((t, b) => t + b.read, 0);
  return n && read ? boxes!.reduce((t, b) => t + Math.abs(b.n / n - b.read / read), 0) / 2 : 0;
}

/** Why a page's reading is held, in the build's words, or undefined where nothing says it is uneven. */
export function unevenWords(read: ReadonlyArray<{ key: number; boxes?: readonly BoxRead[] }>, shiftKm: number | null | undefined): string | undefined {
  const byRegion = read.filter((r) => r.boxes?.length);
  if (!byRegion.length) return undefined;
  const worst = byRegion.map((r) => ({ key: r.key, by: unevenBy(r.boxes) })).sort((a, b) => b.by - a.by)[0];
  const why = [
    ...(worst.by >= UNEVEN_SHARE ? [`${Math.round(worst.by * 100)}% of the records read under GBIF's key ${worst.key} stand in the wrong region by GBIF's own counts`] : []),
    ...((shiftKm ?? 0) >= UNEVEN_KM ? [`the middle of its open records is ${shiftKm} km from the middle of all of them`] : [])
  ];
  return why.length ? why.join('; ') : undefined;
}

/**
 * What a build says of the pages it did not read again (the coordinator's finding of 23 December: 24 pages of a trial kept
 * the climate of the build before, because one of their keys had not been asked, and nothing in its output said which).
 * `keptSaid` is the clause on the page's own line; `keptEnd` the lines at the build's end, every page named.
 */
export type NotReadAgain = { name: string; key: string; why: string };
export const keptSaid = (why: string, carried: boolean): string => ` | NOT READ AGAIN: ${carried ? 'the range, records and climate of the build before kept' : 'no build before to keep the range, records and climate of'} (${why})`;
export const heldSaid = (p: NotReadAgain): string => `HELD ${p.name} [${p.key}]: not written, the page stays as it was: ${p.why}`;
export function keptEnd(kept: readonly NotReadAgain[], held: readonly NotReadAgain[]): string[] {
  const s = (n: number) => `${n} page${n === 1 ? '' : 's'}`;
  return [
    ...(kept.length ? [`${s(kept.length)} NOT READ AGAIN: a source of the range or the records was not asked or did not answer, so the range, records and climate are the build before's:`, ...kept.map((p) => `  ${p.name} [${p.key}]: ${p.why}`)] : []),
    ...(held.length ? [`${s(held.length)} HELD, not written: read through GBIF's search, some regions far more than others:`, ...held.map((p) => `  ${p.name} [${p.key}]: ${p.why}`)] : [])
  ];
}
