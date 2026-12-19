/**
 * Round 344 (the reviewer's reply 52, entry 14c; rule 2): where a page cites its GBIF download, and the download holds
 * more of its records than a build reads of one key (`occurrences.sample`, `src/lib/dossier/sample.ts`), the citation
 * says so: "GBIF occurrence download https://doi.org/…, of 2026-10-21: at most 2,000 of its 5,412 records there, chosen
 * the same way for every page". A page that reads other GBIF keys too says which key each count is of, never a sum (two
 * keys can hold the same record). A page with no sample says nothing new: its records there are no more than it reads.
 */
import type { Sample } from '$dossier/sample';

const num = (n: number) => n.toLocaleString('en-GB');

/** The clause, or null where the page has no sample. `ownKey`: the page's own GBIF key; `others`: whether it reads other keys too. */
export function sampleWords(sample: Sample | undefined, ownKey: number | null | undefined, others: boolean): string | null {
  if (!sample?.keys.length) return null;
  const cap = num(sample.cap);
  const parts = sample.keys.map((k) =>
    k.key === ownKey && !others ? `at most ${cap} of its ${num(k.n)} records there` : k.key === ownKey ? `at most ${cap} of the ${num(k.n)} records there under its own key` : `at most ${cap} of the ${num(k.n)} records there under GBIF's key ${k.key}`
  );
  const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
  return `${list}, ${parts.length === 1 ? '' : 'each '}chosen the same way for every page`;
}

const CITE = /GBIF occurrence download https?:\/\/doi\.org\/10\.15468\/dl\.[a-z0-9]+(?:, of \d{4}-\d{2}-\d{2})?/i;

/** The record's detail for GBIF's occurrences with the clause after the download's citation; as it was where there is no clause or no citation. */
export function withSampleWords(detail: string | undefined, clause: string | null): string | undefined {
  if (!detail || !clause) return detail;
  const m = CITE.exec(detail);
  return m ? `${detail.slice(0, m.index + m[0].length)}: ${clause}${detail.slice(m.index + m[0].length)}` : detail;
}
