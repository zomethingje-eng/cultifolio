/**
 * What /about/data and the not-found page read of the reference the site serves (round eighty-seven; plan D6, D7), as
 * pure functions, so the rules are tested apart from the pages.
 *
 * - `pickOf`: the species of the day, by a stated rule: the first species the front page's strip shows today (its pool
 *   is the build's `featured.json`, one species of each of the popular genera with eight photographs or more and a
 *   habitat climate; the strip shows twelve a day, in turn, from `(day × 12) mod n`). The not-found page shows it, and
 *   /about/data reads the GBIF download its records came from.
 * - `downloadsOf`: the GBIF occurrence downloads a page's record of sources cites, each with its DOI and the day GBIF
 *   made it, read from the words the build writes there ("GBIF occurrence download https://doi.org/10.15468/dl.…, of
 *   2026-10-21"; `$dossier/build`, `$dossier/build-kew`). Nothing is guessed: a row that names no DOI gives none.
 * - `citation`: how to cite the reference, from the manifest the Worker serves: its id and the day it was built.
 * - `GBIF_DERIVED_DOI`: the DOI of a GBIF derived dataset for the records read through GBIF's API, when one is
 *   registered. Null until then, and the page's section on it is not drawn: nothing on the page says such a dataset
 *   exists before it does.
 */

/**
 * The DOI of the GBIF derived dataset that cites the records the build read through GBIF's search API rather than a
 * download (https://www.gbif.org/derived-dataset), as `10.15468/…`, once it is registered. Null: none is registered, and
 * /about/data says nothing of one. Set it here, and the section is drawn with the DOI linked.
 *
 * Round ninety: registered by the owner on 14 November 2026 from derived-dataset.csv (`--list-derived` over the pages as
 * built on 13 November). Read back from GBIF's API the same day (https://api.gbif.org/v1/derivedDataset/10.15468/dd.pmx97y):
 * 2,264 datasets, registration date 2026-11-14, source URL https://cultifolio.com/about/data.
 *
 * Round 227: registered again by the owner on 6 December 2026, the list having grown from about 48,000 species to 62,372,
 * from derived-dataset.csv (`--list-derived` over the pages as built that day: 2,999,104 in-range records on 14,189 pages
 * from 4,377 datasets; 736 pages derived before round eighty-seven hold no count and are not in it, said by the command).
 * Read back from GBIF's API the same day (https://api.gbif.org/v1/derivedDataset/10.15468/dd.wewc53): 4,377 datasets,
 * registration date 2026-12-06, source URL https://cultifolio.com. The 14 November DOI stays GBIF's record of that list.
 *
 * Round 349: registered again by the owner on 21 December 2026, the list having grown to 73,372 species, from
 * derived-dataset-2026-12-21.csv (`--list-derived` over the live pages after round 349b, at 11:50 UTC: 4,316,640 in-range
 * records on 24,009 pages from 4,871 datasets; 1,294 pages derived before round eighty-seven hold no count and are not in
 * it, said by the command). Read back from GBIF's API the same day (https://api.gbif.org/v1/derivedDataset/10.15468/
 * dd.fs86cd): 4,871 datasets, registration date 2026-12-21, source URL https://cultifolio.com/. The earlier DOIs stay
 * GBIF's records of their lists.
 *
 * Round 445: registered again by the owner on 30 December 2026, most pages having been built again from GBIF downloads, from
 * derived-dataset-2026-12-30.csv (`--list-derived` over the live pages at 10:03 UTC: 63 in-range records on 7 of 77,236 pages from
 * 23 datasets; no page without a count). Read back from GBIF's API the same day (https://api.gbif.org/v1/derivedDataset/10.15468/
 * dd.gv7t6w): 23 datasets, 63 records, registration date 2026-12-30, source URL https://cultifolio.com.
 */
export const GBIF_DERIVED_DOI: string | null = '10.15468/dd.gv7t6w';

/**
 * GBIF's citation of the derived dataset, as its API gives it (`citation`), so the page credits it as GBIF asks; and how
 * many datasets and records it cites, summed from the file it was registered from.
 */
/**
 * Round 238: the reference deposited in Zenodo by the owner on 7 December 2026, the bundle `npm run export -- --licence
 * CC-BY-NC-4.0 --answer docs/DEPOSIT-ANSWER.md` wrote that day (cultifolio-corpus-2026-12-07.zip, 709,401,469 bytes, md5
 * fbe7b035cd24302bf6008a920a72063f). Read back from Zenodo's API the same day (https://zenodo.org/api/records/24952177): the
 * version's DOI, the DOI of every version (`conceptdoi`), version 2026.12, published 2026-12-07, licence cc-by-nc-4.0, one
 * file of that size and checksum, the creator "Cultifolio". `species` is the bundle's count, as its description says.
 */
/**
 * Round 386: the owner's second version, 24 December 2026 (cultifolio-corpus-2026-12-24.zip, 822,642,469 bytes, md5
 * bc2edcd9234342d9427055be10e5001c; its pages built 22 to 24 December). The first version's files are Restricted since 23 December.
 * Read back signed out the same day (https://zenodo.org/api/records/25601710): the version, the date, the licence, open, one file of that
 * size and checksum; the DOI of every version leads to it.
 */
/**
 * Round 460: the owner's third version, 1 January 2027 (cultifolio-corpus-2027-01-01.zip, 834,595,249 bytes, md5
 * a5b8a9c3e7ed3b6bb64a9efadbef334c; its pages built 22 December to 1 January). Read back signed out the same day
 * (https://zenodo.org/api/records/25869001): the version, the date, the licence, open, one file of that size and checksum.
 */
export const DEPOSIT = { doi: '10.5281/zenodo.25869001', every: '10.5281/zenodo.24952176', version: '2027.01.1', built: '2027-01-01', species: 79236 } as const;

export const GBIF_DERIVED = { citation: 'Derived dataset GBIF.org (30 December 2026) Filtered export of GBIF occurrence data', datasets: 23, records: 63, counted: '2026-12-30' } as const;

/** A DOI as the pages take one: `10.<registrant>/<suffix>`, with or without the resolver's address before it. */
export const doiOf = (x: string | null | undefined): string | null => {
  const m = /^(?:https?:\/\/(?:dx\.)?doi\.org\/)?(10\.\d{4,9}\/[^\s"<>]+)$/i.exec((x ?? '').trim());
  return m ? m[1] : null;
};

/** The day number the strip turns on: whole days since 1970 in UTC, as the front page counts them. */
export const dayNumber = (now = Date.now()) => Math.floor(now / 86_400_000);

/** The day number as a calendar day, YYYY-MM-DD, in UTC on purpose: the strip turns at midnight UTC, for every reader. */
export function dayOf(day: number): string {
  const d = new Date(day * 86_400_000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

/** The first species the front page shows on `day`, or null with no pool. */
export function pickOf<T>(pool: readonly T[], day: number): T | null {
  if (!pool.length) return null;
  const i = (((day * 12) % pool.length) + pool.length) % pool.length;
  return pool[i] ?? null;
}

export interface Download { doi: string; day: string | null }

/** GBIF's download DOIs are `10.15468/dl.` and six letters or digits; the row writes the day after ", of ". */
const CITED = /GBIF occurrence download https?:\/\/doi\.org\/(10\.15468\/dl\.[a-z0-9]+)(?:, of (\d{4}-\d{2}-\d{2}))?/gi;

/** The downloads a row's words cite, in the order cited, each once. */
export function downloadsOf(detail: string | null | undefined): Download[] {
  const out: Download[] = [];
  for (const m of (detail ?? '').matchAll(CITED)) {
    const doi = m[1].toLowerCase();
    if (!out.some((d) => d.doi === doi)) out.push({ doi, day: m[2] ?? null });
  }
  return out;
}

export interface Cite { id: string; built: string | null }

/**
 * The reference as served, for a citation: the manifest's id and the day it was built (YYYY-MM-DD of its `built`), or
 * the corpus id alone where the Worker serves no manifest (the fixture, a corpus built before the manifest), the day then
 * not known. Null when nothing names the corpus.
 */
export function citeOf(c: { corpus?: string | null; manifest?: { id?: unknown; built?: unknown } | null } | null | undefined): Cite | null {
  if (!c) return null;
  const id = typeof c.manifest?.id === 'string' && c.manifest.id ? c.manifest.id : typeof c.corpus === 'string' && c.corpus ? c.corpus : null;
  if (!id) return null;
  const b = typeof c.manifest?.built === 'string' ? /^\d{4}-\d{2}-\d{2}/.exec(c.manifest.built)?.[0] ?? null : null;
  return { id, built: b };
}

/** The citation's words: "Cultifolio species reference, corpus 41e65994323067ef, built 2026-11-08. https://cultifolio.com" */
export function citation(c: Cite, site = 'https://cultifolio.com'): string {
  return `Cultifolio species reference, corpus ${c.id}${c.built ? `, built ${c.built}` : ''}. ${site}`;
}
