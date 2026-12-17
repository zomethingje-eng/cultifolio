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
| `r290-rdata.ts` | A reader of R's serialisation format, decoding only (source 8 is one R workspace). See below |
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
| 8 seed dormancy (Rosbakh et al. 2023) | 6,911 | 6,911 | 434 |
| 9 GRIN economic uses | 9,311 | 9,311 | 882 |
| 9 GRIN common names | 16,190 | 16,190 | 941 |
| 10 GloNAF 2.02 | 10,745 | 10,745 | 907 |
| 11 GRIIS Country Compendium 1.0 | 9,226 | 2,832 invasive | 874 |
| 12 EIVE 1.0 | 5,885 | 5,885 | 363 |

Not counted: 4, 5 and 19 (not fetched). 13 is in the size table since round 264; 15 is on the site since round 137.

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

## The reader of the R workspace (`scripts/dev/r290-rdata.ts`)

Source 8 comes as one file R wrote with `save()`. The repository has no R, and `package.json` is not to change, so
the file is decoded with Node's own zlib and nothing else (the coordinator's answer of 16 December).

- **A workspace can hold code.** The reader builds nothing that can run and evaluates nothing. It reads NULL, logical,
  integer, double and character vectors, lists, attributes (so factors and data frames), the symbols that name them,
  and the compact form of a plain sequence. **Anything else refuses the whole file**, naming the kind and where it
  sits: a function, an environment, a promise, a call, an expression, byte-code, an external pointer, a weak
  reference, an S4 object, a complex or raw vector, a namespace or package reference, any other compact form.
- It reads the file as a stream (the table is some gigabytes unpacked) and keeps a character column as its distinct
  strings and one index a value. The dormancy file reads in about ten seconds.
- **What the file holds**, read before anything was counted: one variable, a data frame of 4,025,433 rows and 11
  columns. A row is one place of a species, with the species' dormancy class repeated on it. 10,166 species; one
  class each for all but four; the class is one of four codes (PD, ND, "PY(PD)", "M(P)D"). Nothing was refused.
- It is TypeScript, not the Python first proposed: the unit suite runs no Python on any runner, and round 291's
  loader can read the file through it directly.

## The tests

`tests/unit/r290b-rdata.test.ts`, 18 tests, on fixtures written by hand, byte for byte: a workspace with a data frame
read whole (a factor, a missing string, a Latin-1 string, R's NA beside a computed NaN, a symbol by reference), in
any chunk sizes and inside gzip; the compact form of 5:7; and each refusal with its words (a function, an
environment, a call hidden in a column's attribute, an external pointer, byte-code, a compact form of another
package), a cut file, bytes after the end, R's text form, bzip2. On 33f9f15e it FAILED: the reader did not exist.

`tests/unit/r290a-data1-counts.test.ts`, 17 tests: the groups are the front page's doors; each branch of the name rule,
with its reason where it refuses; the four states add up to the index; the cut; the seeded draw repeats; the guard
holds a wrong or missing file; quoted fields; a zip's member read from a cut stream; the GBIF request holds the
build's columns, the six fields and the build's filter, and names no creator and no address. On 7023ec5f it FAILED:
none of the scripts existed.

## Not done

- No browser test and no screenshot: no page changed.
- The USGS polygons (948 MB) were not read: a heavy run on a shared PC.
- The maps' reach is by Kew's native range, not by places: a page keeps only its open records' points.
- Run on the PC: the two unit files, in Node, and a type check of the round's own files. The whole unit suite and svelte-check run in the pre-push hook.
