# Round 292: GBIF's SQL download asked for a status no record holds any more

A builder-side round: the request library, the live check's note, their unit tests and this record. **It sends
nothing, fetches nothing and changes nothing a reader sees.** No file under `src/` is touched.

## What happened (17 December 2026; times in UTC, Eastern is five hours earlier)

Round 290 wrote one GBIF SQL download request for the 22,731 pages whose records the held download does not carry. By
the owner's decision it was sent at 00:58. GBIF prepared it at 01:07: download `0006014-261214114630708`,
doi:10.15468/dl.sn6hv3, **0 records**, 389 B. GBIF's public search, asked with the same three flags, counted 124, 237,
307 and 18 records for four of its keys. So the request was wrong, not the plants unrecorded.

Four one-key requests followed (key 12266845, *Gentianella stevenii*, 18 records by the search; `SELECT gbifid`; none
fetched), with the coordinator's yes for each pair:

| # | Status asked | Keys asked | Download | DOI | Records |
|---|---|---|---|---|---:|
| 1 | `= 'PRESENT'` | `EXISTS(…taxonkeys, taxonkey -> taxonkey IN (…))`, as the build sent it | 0006067-261214114630708 | 10.15468/dl.9jgmvn | 0 |
| 2 | `= 'PRESENT'` | three plain lists (below) | 0006071-261214114630708 | 10.15468/dl.3pa7md | 0 |
| 3 | `IN ('PRESENT', 'DETECTED')` | three plain lists | 0006080-261214114630708 | 10.15468/dl.gvzwv9 | **18** |
| 4 | `IN ('PRESENT', 'DETECTED')` | `EXISTS(…)`, as the build sent it | 0006081-261214114630708 | 10.15468/dl.w8zhk3 | **18** |

Tests 1 and 2 were sent on a first reading of GBIF's validation (item 2 below), which was wrong as a cause. Tests 3
and 4 settle it: with the status mended both forms of the keys' clause return the search's 18.

**The cause: the status.** Each of the 18 records the search finds reads `"occurrenceStatus": "DETECTED"`. The search's
own count of all its records by status, at 02:15: DETECTED 3,781,422,980, NOT_DETECTED 138,200,708, and none PRESENT
or ABSENT. GBIF's list of the values (`/v1/enumeration/basic/OccurrenceStatus`) holds all four. The search still takes
`occurrenceStatus=PRESENT` as a query and answers as for DETECTED: 27 records for the test key either way, and for
*Fagus sylvatica* 1,533,168 either way (the coordinator's count; 1,594,733 with no status asked, 61,565 ABSENT). The
SQL table holds the word as written, so `occurrence.occurrencestatus = 'PRESENT'` matches nothing. The records' own
stamp says they were last interpreted on 11 December 2026; the day the word changed is not read at a source.

GBIF's conversion of the DWCA's predicate gave `= 'PRESENT'` on 20 October 2026, and the SQL download of that month
answered in full, so the form was right when it was written.

## What is changed

1. **`SQL_FLAGS` (scripts/gbif-request-lib.ts): the status is asked as `IN ('PRESENT', 'DETECTED')`.** A table of either
   wording answers. `sqlQuery` and round 290's `data1Query` both read the one constant, so the two cannot differ.
2. **The keys' clause is not changed.** GBIF's validation refuses the `EXISTS` form with any inner name but
   `taxonkey` ("At line 1, column 222: Column 'k' not found in any table"), which reads as if it took the name for
   the table's column, now the Catalogue of Life's key. Test 4 shows GBIF does not run it so: the form as the build
   writes it returns the 18 records, as the three lists do (test 3). The form is kept because it also takes a key
   above species rank, which the three lists would not; none of the 22,731 keys is one (22,372 binomials, 358
   hybrids of species rank, one subspecies). `taxonFilter`'s comment now says the inner name must stay as it is,
   and `r80o` already holds the name.
3. **A guard for the builder's reads (rule 2).** The builder reads every page's records by GBIF's search with
   `occurrenceStatus=PRESENT` (`occurrences`, src/lib/dossier/sources/gbif.ts; the counts in scripts/bulk-fetch.ts and
   `countUrl`). That works today because the search takes the old word. If GBIF drops it, every page would read no
   records, and a page that reads none is not the same as a plant with none. `scripts/gbif-backbone-check.mjs` now
   counts its probe plant by the builder's own query with each word (`STATUS_URLS`), and `statusVerdict` says a WARNING
   when PRESENT is refused, finds nothing, or counts other records than DETECTED. A count that did not answer is "not
   checked", never a change. DETECTED refused while PRESENT answers is no warning. The live check prints the sentence
   as a second note; it never fails on it, as with the backbone's. Today it prints: "GBIF's search still takes
   occurrenceStatus=PRESENT as DETECTED (Fagus sylvatica: 1,533,168 records either way)."
4. **The builder's own query is not changed** (the coordinator's ruling): one change at a time, and the old word is what
   the held answers under `bulk\api-answers` were asked with.
5. `scripts/dev/r290-gbif-request.ts` takes `--name`, so the corrected request is written beside the one that was
   sent and not over it. `docs/DEPLOY.md` gives the query as it is now sent.

**Not tested and not changed:** the Darwin Core Archive request's predicate (`OCCURRENCE_STATUS equals PRESENT`,
`recordsPredicate`). Whether a download's predicate takes the old word as the search does is not known; no such
request is planned, and it must be asked of GBIF (the predicate's SQL conversion, `/occurrence/download/request/sql`,
needs an account) before the next one is sent.

## The About pages (rule 5)

Read for any sentence on which records are taken: `/about/how` and `/about/data`, every use of "present", "presence",
"absent", "absence" and "geospatial".

- `/about/how`, "Which records count": "The build reads a species' georeferenced records with no flagged geospatial
  issue: at most 2,000 from GBIF's download, or, where the download does not hold the species, up to three pages of 300
  from GBIF's search." Still true of the site as served. It names two of the three flags and does not say that records
  of absence are left out; it did not say so before either. That is an omission and not a false sentence, so no word
  is changed here; whether to add it is the coordinator's.
- `/about/how`'s other uses are of Kew's ranges ("doubtfully present"), national checklists ("state presence, not
  native status") and "A refusal is not an absence". None is about GBIF's status.
- `/about/data` uses none of the words.

No served page shows a record's status, and nothing under `src/lib` or `scripts` compares one: the word is only ever
asked, in the three queries named above.

## Tests

| Test | What it holds |
|---|---|
| `tests/unit/r292a-gbif-status.test.ts` 1 (4 tests) | The flags as one string; the build's query split into its four clauses; a record of either wording passes the status clause and NOT_DETECTED or ABSENT does not; round 290's request asks the same flags |
| `tests/unit/r292a-gbif-status.test.ts` 2 (10 tests) | The two counts are the builder's own query, read from what `occurrences` asks; the check asks both and hands the verdict back; GBIF offline is no warning; 17 December's answers read as still taken; the three WARNINGs; not answered is not checked; DETECTED refused is no warning; the live check prints a second note and fails on neither |
| `r79d-gbif-requests`, `r290a-data1-counts` 8 (changed) | The whole query and round 290's request with the status as either word |

Checked to fail: with `SQL_STATUS` back to the one word, six tests FAILED (r292a 1's first three, r79d's two on the
query, r290a 8).

The first push was refused by the hook, rightly: `r85q-source-text` allows no new test that reads a script's source
for a line of code, and r292a's first form read `gbif-backbone-check.mjs` and `gbif.ts` so. Both are now tests of
behaviour: the builder's query is read from what `occurrences` asks a recording fetcher, and the check is run with
`fetch` stubbed.

## The corrected request

`bulk\data1-counts\gbif-request-data1-r292.json`: the request of round 290 with the status mended and nothing else
(22,731 keys, 27 columns, 251,877 B). GBIF's validation accepted it on 17 December 2026 at 02:20 UTC (HTTP 201).

It was sent at 03:04 UTC, after this round's commit, under the owner's yes to the first request (the coordinator's
word: the same request with the status word mended), with no address and no notification. GBIF prepared it at 03:27:
download `0006111-261214114630708`, doi:10.15468/dl.kxksma, **12,330,292 records**, 734,448,673 B zipped, 7,030
datasets, where the first request held none. It is not fetched: the fetch waits for the owner's yes on that size.
