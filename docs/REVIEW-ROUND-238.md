# Round 238: the reference deposited in Zenodo (7 December 2026)

The owner uploaded the dataset bundle to Zenodo on 7 December 2026, following docs/DEPOSIT.md and the form text the
coordinator prepared (the export of that morning, with round 217's README sentence on Wikipedia's summaries corrected
first, 32b63f7). This round puts the deposit where the site and the repository say how to cite the reference, as
DEPOSIT.md's step 4 asks.

## The deposit, read back

Zenodo's API, read the same day (https://zenodo.org/api/records/24952177):

- the version's DOI 10.5281/zenodo.24952177, and the DOI of every version (`conceptdoi`) 10.5281/zenodo.24952176;
- title "Cultifolio species reference, dataset 2026.12", version 2026.12, published 2026-12-07;
- licence cc-by-nc-4.0, the creator the organisation "Cultifolio";
- one file, cultifolio-corpus-2026-12-07.zip, 709,401,469 bytes, md5 fbe7b035cd24302bf6008a920a72063f.

The checksum is the same as the zip on this PC, so the stored file is the bundle as exported. https://doi.org/10.5281/zenodo.24952177
answers with a redirect to the record.

Zenodo's preview of the zip says "Too many files inside the ZIP file". Its listing stops at about a thousand entries and
the bundle holds one file per species; the file itself is whole.

## What changed

- `DEPOSIT` in src/routes/about/data/reference.ts: both DOIs, the version, the day built and the species count (63,372,
  the bundle's own count), with where each was read.
- /about/data:
  - "How to cite it" gains a paragraph (#deposit): the site's pages change every day; a fixed copy as built on 7 December
    2026 is deposited in Zenodo as version 2026.12, each part under the licence given above, with both DOIs linked.
  - The Licences paragraph's "No copy has been deposited yet." now says a copy is deposited in Zenodo under those terms,
    linking #deposit.
  - The page's Dataset record (JSON-LD) names the every-version DOI as `archivedAt`.
- /about: "The reference itself is not deposited in an archive." now says a copy as built on 7 December 2026 is deposited
  in Zenodo, an open archive, with the version's DOI linked.
- CITATION.cff: the message says how to cite the reference as a fixed dataset, and a `references` entry names the deposit
  (dataset, version 2026.12, 2026-12-07, its DOI, CC-BY-NC-4.0). The software's own licence, AGPL-3.0-only, is unchanged.
- docs/DEPOSIT.md: a "Deposited" section with the record as read back, and how the next version goes up (Zenodo's "New
  version" on the same record, which keeps the every-version DOI).
- /changes: round 238's entry.

## Tests

- r238a (new, unit): the constant; /about/data's paragraph and links from it; the Dataset record's `archivedAt`; /about's
  link; CITATION.cff and DEPOSIT.md. On 401ae54 every case FAILED: there was no `DEPOSIT`, and both pages said nothing
  was deposited.
- r196a and r217a: their sentences on the deposit follow the pages, with the old wording kept in a comment.

## Runs

The record of the runs is in the commit message and docs/AWAY-2026-11.md.

## After merge9's gates

- Gate a stopped in the unit tests: r102b 2, the reader sentence 29 words against the changelog's 24. Now 24.
- Gate b, r62bw and r62ba N10 in Chromium: the line "… as version 2026.12: https://doi.org/10.5281/zenodo.24952177." put a
  41-character word on the front page's catalogue, which cannot wrap, and /?by=family was 509 px wide at 320 px with
  text at 200%. The line now ends "as version 2026.12, with its own DOI."; the DOI is linked on /about/data, where the
  line points. r87p now fails on any word past 24 characters in a line or a reader sentence. r62bw and r62ba in the five
  engines 95 of 95 with no retry.
