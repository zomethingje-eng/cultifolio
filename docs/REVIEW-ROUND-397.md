# Round 397: "at most 2,000 of its records" kept when GBIF's download comes in several parts

From our own comparison of 25 December 2026, before the coast's pages (round 391) went up. Built on a3546ca8 (round 396).

## What was wrong

A page reads at most 2,000 records of a GBIF key, and where the download holds more, the page says so with the number (round 344): "at most 2,000 of its 6,034 records there". The builder gave that number only where the download was one file, since two files can hold the same record and a sum would count it twice.

On 24 December two small downloads were put beside the main one, for the keys it had not asked for (round 391). The main download became part 1 of 3, and the builder gave no number for any key, though almost every key has all its records in one file. 24,329 pages were built again that way. 7,677 of them lost the line, and nothing in the build said so. Such a page had read a sample of its records and no longer said it, which rule 2 does not allow.

No figure was wrong. The records read, the climates and the maps are the same with the line or without it. None of these pages was live: the comparison of the pages built with the pages live, made before the upload, found the loss.

## The pages

| | Pages |
|---|---|
| Built again | 24,329 |
| Lost the line | 7,677 |
| Had it put back from the live page, because they cite the same file under the same key | 7,671 |
| Held, to be built again with this round's builder | 10 |

Of the 10 held, 6 cite no file or another file than the live page, and 5 read a new name with 2,000 records or more. One page is in both lists.

## What changed

- **The count is by key.** The builder keeps which file each key's records came from. A key with all its records in one file has its count, however many files there are. A key with records in two has none, as before. The cut to the native range follows the same rule.
- **The kept reading** (`bulk/.cache`) holds this too. One of several files made before this round gives no counts. The cache's key changes with the code, so the next build reads the files again once.
- **The count is said of the file it was made in.** Where a page reads another name's records from a second file, the count stands beside that file's own citation. Beside the first file's it would have been untrue.
- **`--fill sample` works by key.** It refused a download in several parts. Now a page is counted in the file it cites. A page that reads a key with records in two files, or in another file than the one it cites, is left as it is, and the run says how many. Neither loses a count.
- **A guard.** Where a page had a count, still reads 2,000 records of a key, and has no number to say, the build names the page and the key in `drops.txt` and ends as it does for a lost photograph or a lost identifier: the run fails and the plan stops there to be read. It does not rest on the cause, so another way of losing the count is said too. A page that now reads fewer than 2,000 has lost nothing.

## What is left as it is

A key with records in two files still has no count: it would take every record number of the key held in memory to count each once. If a page had a count and comes to this, the guard says it.

## Tests

`tests/unit/r397a-parts-count.test.ts` (15; all failed on a3546ca8), and a case more in `tests/unit/r344a-sample.test.ts`. `tests/unit/r67n-builder.test.ts` holds the builder to giving the guard the keys it read.
