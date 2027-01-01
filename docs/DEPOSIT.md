# Depositing the reference: readied, not done

Round 217 (the review hand-off's 83.1). The reference's citation on `/about/data` names a corpus id that changes with
every daily build, so yesterday's citation points at nothing anyone can fetch. A deposited, versioned copy with a DOI
(on Zenodo, say, monthly) would fix that. One question came first, and only the owner could answer it: he did on 6 December 2026, CC BY-NC 4.0
(docs/DEPOSIT-ANSWER.md). **The first copy was deposited on 7 December 2026** (round 238, below).

## The owner's question

The build reads GBIF records published under CC BY-NC to place the map marker and to read the habitat climate. It never
publishes those records (rule 4). So the derived figures (the habitat climates, seasons, cold floors and the CSVs) rest
partly on non-commercial records.

> May figures derived partly from CC BY-NC records be released under an open licence such as CC BY 4.0? Or should the
> deposited figures be rebuilt without those records first?

This is a question about the sources' terms, not a technical one, and this note is not legal advice. Until the answer is
written down and committed, no export states a licence for the derived figures and nothing is deposited.

## Where things stand

- `npm run export` writes the bundle: the species files, `species.csv`, `climate.csv`, the index, a README, a
  `LICENSE.md` and a `CITATION.cff` for the dataset. Until the answer is in, its `LICENSE.md` says that no licence is
  stated for the derived figures and why, and its `CITATION.cff` names no licence. Each source's own part keeps its own
  licence, as before.
- `/about/data` says the same: the site states no licence of its own for the derived figures, and neither does the
  export yet.
- `CITATION.cff` at the top of the repository cites the software, which is AGPL-3.0.

## Once the owner has answered

1. The owner writes the answer in a file in the repository (`docs/DEPOSIT-ANSWER.md`, say), dated and signed, and it is
   committed.
2. If the answer is a licence:
   ```
   npm run export -- --licence CC-BY-4.0 --answer docs/DEPOSIT-ANSWER.md
   ```
   The export refuses a licence without `--answer`, and an `--answer` file that is not there.
   If the answer is to rebuild without the non-commercial records, that is a builder change of its own round, before
   any export.
3. Deposit the zip by hand, as a new version of one Zenodo record, so it has a version DOI and an all-versions DOI.
4. Add both DOIs to `/about/data` ("How to cite it"), with the version and the day deposited (rule 5), and to the species
   page's citation if wanted.
5. Repeat monthly, as a new version of the same record.

## Deposited

- 1 January 2027 (round 460): version 2027.01.1, https://doi.org/10.5281/zenodo.25869001, by the owner, as a new version of the same
  record: `cultifolio-corpus-2027-01-01.zip` (834,595,249 bytes, md5 a5b8a9c3e7ed3b6bb64a9efadbef334c, 79,236 species, 60,224 with a
  climate). No position of a plant the site rounds, for any of its reasons, is finer than a tenth of a degree
  (`scripts/dev/r375-zip-check.py`, 13,565 plants read).
- 24 December 2026 (round 386): version 2026.12.1, https://doi.org/10.5281/zenodo.25601710, by the owner, as a new version of the same
  record: `cultifolio-corpus-2026-12-24.zip` (822,642,469 bytes, md5 bc2edcd9234342d9427055be10e5001c, 73,372 species). It gives no
  position of a plant CITES lists, or whose listing is not decided, more finely than a tenth of a degree
  (`scripts/dev/r375-zip-check.py`), and its LICENSE.md names every source. Its files are Restricted since 1 January 2027, the first version's since 23 December.
- 7 December 2026 (round 238): version 2026.12, https://doi.org/10.5281/zenodo.24952177; every version,
  https://doi.org/10.5281/zenodo.24952176. The owner uploaded the bundle the export wrote that day,
  `cultifolio-corpus-2026-12-07.zip` (709,401,469 bytes, md5 fbe7b035cd24302bf6008a920a72063f, 63,372 species), as a
  Dataset by the organisation "Cultifolio" under CC BY-NC 4.0, related to cultifolio.com, the repository and GBIF derived
  dataset 10.15468/dd.wewc53. Zenodo's API read back the same day gives the same DOI, version, date, licence, size and
  checksum. Both DOIs are on /about/data ("How to cite it", `DEPOSIT` in src/routes/about/data/reference.ts), the version's
  on /about, and the version in CITATION.cff. Zenodo's preview of the zip says "Too many files inside the ZIP file": its
  listing stops at about a thousand entries; the file itself is whole.
- The next version goes up as a new version of the same record (Zenodo's "New version"), which keeps the every-version DOI.
