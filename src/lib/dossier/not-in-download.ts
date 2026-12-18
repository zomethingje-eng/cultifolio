/**
 * Round 326 (the reviewer's replies 48 and 49): what /about/data says of the pages a list source was not asked for
 * because their GBIF records are not in the download read. The figures are the read's own (`notInDownload` in its
 * now.json, counted from its shards by scripts/lists/loader.ts), the names the table's rows, in the table's order: none
 * is typed. Reply 49's ruling: where every source that has a figure has the same one, on the same day, one sentence names
 * them all (A); where they differ, each source's row gives its own figure after its day (B's form) and there is no
 * sentence; where no source has one, nothing.
 */
import { listDayWords, type ListTableRow, type ListTableSet } from './lists';

export interface NotInDownload {
  /** A's sentence, or null. */
  sentence: string | null;
  /** B's words, by row id, put after the row's "read {day}": where the figures differ, and only then. */
  rows: Record<string, string>;
}

const and = (xs: readonly string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const pages = (n: number) => `${n.toLocaleString('en-US')} page${n === 1 ? '' : 's'}`;
const say = (day: string, names: readonly string[], n: number) =>
  `In the read of ${listDayWords(day)}, ${and(names)} ${names.length > 1 ? 'were' : 'was'} not asked for ${pages(n)}, because those pages’ GBIF records are not in the download that was read.`;
/** B's words on a row, after its day (reply 49's B). */
export const rowWords = (n: number) => `; not asked for ${pages(n)} whose records are not in the GBIF download that was read`;

export function notInDownload(sets: ReadonlyArray<ListTableSet | null>, rows: readonly ListTableRow[]): NotInDownload {
  const found = new Map<string, { n: number; day: string }>();
  for (const s of sets) {
    if (!s?.now) continue;
    for (const x of s.now.sources) if (Number.isInteger(x.notInDownload) && x.notInDownload! > 0) found.set(x.id, { n: x.notInDownload!, day: s.now.day });
  }
  // Only the rows a served read holds: a page shows those (rule 5).
  const on = rows.filter((r) => r.read && found.has(r.id)).map((r) => ({ id: r.id, name: r.name, ...found.get(r.id)! }));
  if (!on.length) return { sentence: null, rows: {} };
  if (on.every((r) => r.n === on[0].n && r.day === on[0].day)) return { sentence: say(on[0].day, on.map((r) => r.name), on[0].n), rows: {} };
  return { sentence: null, rows: Object.fromEntries(on.map((r) => [r.id, rowWords(r.n)])) };
}
