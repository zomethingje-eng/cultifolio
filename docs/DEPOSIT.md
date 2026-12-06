# Depositing the reference: readied, not done

Round 217 (the review hand-off's 83.1). The reference's citation on `/about/data` names a corpus id that changes with
every daily build, so yesterday's citation points at nothing anyone can fetch. A deposited, versioned copy with a DOI
(on Zenodo, say, monthly) would fix that. **Nothing has been deposited.** One question came first, and only the owner
could answer it: he did on 6 December 2026, CC BY-NC 4.0 (docs/DEPOSIT-ANSWER.md).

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
