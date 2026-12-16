# Round 290: the counts before the new reference sources (the data hand-off's step 0)

The owner's decision of 16 December 2026 (D27): fourteen new sources were downloaded to `bulk\data1\`, and before any
of them reaches a page each is counted: how many pages it reaches by the name rule, what its line would say, and whether
it passes the hand-off's floor. This round is the scripts that count, their unit test and this record. **It builds
nothing, fetches nothing and changes nothing a reader sees.** No file under `src/` is touched.

The counts themselves are not in the repository: one file for the owner in the reports folder
(`2026-12-16-data1-counts.md`, with a row a source in `DECISIONS.md`), and the per-source tables in
`bulk\data1-counts\`.

## The scripts (`scripts/dev/`)

| File | What it does |
|---|---|
| `r290-data1-lib.ts` | The count itself: Kew's names with their IPNI numbers; the name rule (`matchRow`); the four states; the six groups; the cut; the seeded twenty; the checksum guard; a reader of delimited text |
| `r290-data1-sources.ts` | One description a source: files with bytes and SHA-256, version, licence as read and on which day, the reader, the draft line. The first draft of the descriptions round 291's loader will read |
| `r290-data1-counts.ts` | The runner: guard, read, count, write. `--only 6,7` for some, `--list` for the list |
| `r290-data1-points.ts` | The map sources: reach by Kew's native range, and the open records' cells of the most grown pages |
| `r290-data1-maps.py` | Reads the SoilTemp and EGDI rasters at those cells and writes the example lines. Run with `-I` |
| `r290-gbif-request.ts` | Writes the GBIF download request for the pages the held archive lacks. It does not send it |
| `r290-zip-head.mjs` | The members of a zip and the first line of each, from its first bytes, without unpacking |
| `r290-peek.ts` | The first lines of a file, a zip's member or a workbook's sheet |

```bash
npx tsx scripts/dev/r290-data1-counts.ts --bulk "..\Cultifolio v3\bulk" --index "..\Cultifolio v3\static\s\v3\index.json" --out "..\Cultifolio v3\bulk\data1-counts"
```

The downloaded files are data. The scripts sit outside their folders and take every path as an argument; nothing in a
download is run, and nothing is unpacked to disk (zips are read in memory, a member at a time). None of them runs while
`corpus-step.lock` is held: they read `bulk\`.

## The rules counted by

- **The name rule** is round 264's `matchName`, unchanged, with two things before it: the IPNI number where a source
  carries one (a Kew row of species rank that is accepted, or a synonym Kew marks homotypic or orthographic), and an
  author written into the name split off. Taken by: IPNI number, the exact name, the name with Kew's author, a
  homotypic synonym. Never taken: a heterotypic synonym, a name of two species, a name below species rank.
- **The four states** of a page for a source: taken; none in this source; not matched (a refused name might have meant
  this page, with the reason); not asked (outside what the source says it covers, or no Kew number). A page a refused
  name might have meant is never "none" (rule 2).
- **The cut** is the hand-off's: under 200 pages and no group above 3%. A source under it is reported as cut, with its
  count, not dropped.
- **A source whose file is missing or is not the bytes its description states is not counted**, and the report says
  so.

## What the counts showed (16 December 2026, 72,372 pages)

| Source | Pages matched | With a line | Of the 1,000 most grown |
|---|---:|---:|---:|
| 2 gypsum flora (Pérez-García et al. 2018) | 171 | 171 | 0 (under the floor) |
| 6 growth form (Taseski et al. 2019) | 38,309 | 8,241 | 791 |
| 7 Flora e Funga do Brasil v393.434 | 9,531 | 5,322 | 666 |
| 9 GRIN economic uses | 9,311 | 9,311 | 882 |
| 9 GRIN common names | 16,190 | 16,190 | 941 |
| 10 GloNAF 2.02 | 10,745 | 10,745 | 907 |
| 11 GRIIS Country Compendium 1.0 | 9,226 | 2,832 invasive | 874 |
| 12 EIVE 1.0 | 5,885 | 5,885 | 363 |

Not counted: 4, 5 and 19 (not fetched), 8 (an R workspace; the repository has no reader and `package.json` is not to
change). 13 is in the size table since round 264; 15 is on the site since round 137.

Found on the way, each in the report:

- **The name rule and a list with no author.** Where a source writes an author and the words are of two species, the
  author chose the page whose own accepted name it is 4,631 times and the other species once. Taking a bare name for
  that page would add 2,181 pages to source 6 and 1,026 to source 12. Not taken: it is the owner's decision.
- **GRIN's poison classes** record what a plant is poisonous to, not a use as a poison, on most rows.
- **GRIIS adds one page** to what GloNAF already marks as invasive.
- **Brazil's list covers exotics**: the draft draws its line only where the list says native.
- **Source 6's woody column** is another paper's (Zanne et al. 2014) and mostly empty.
- **The EGDI map has gaps**: 82% of the example places are on a mapped class.
- **The held GBIF archive** (`bulk\occurrence.zip`) is a full Darwin Core Archive and already carries habitat,
  occurrenceRemarks, fieldNotes, license, dataGeneralizations and informationWithheld for the 46,020 pages whose key
  was in its request. The request written here is for the 22,731 pages added since.

## The test

`tests/unit/r290a-data1-counts.test.ts`, 17 tests: the groups are the front page's doors; each branch of the name rule,
with its reason where it refuses; the four states add up to the index; the cut; the seeded draw repeats; the guard
holds a wrong or missing file; quoted fields; a zip's member read from a cut stream; the GBIF request holds the
build's columns, the six fields and the build's filter, and names no creator and no address. On 7023ec5f it FAILED:
none of the scripts existed.

## Not done

- No browser test and no screenshot: no page changed.
- The USGS polygons (948 MB) were not read: a heavy run on a shared PC.
- The maps' reach is by Kew's native range, not by places: a page keeps only its open records' points.
- Run on the PC: the one unit file, in Node. The whole unit suite and svelte-check run in the pre-push hook.
