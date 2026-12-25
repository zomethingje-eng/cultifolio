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

7,671 and 6 make the 7,677. The other 4 of the 10 are held for another reason: they read a new name with 2,000 records or more and do not say how many GBIF holds. Three of the four never had the line; the fourth (*Eriophorum gracile*) had it put back for its first name and still lacks it for the new one.

## What changed

- **The count is by key.** The builder keeps which file each key's records came from. A key with all its records in one file has its count, however many files there are. A key with records in two has none, as before. The cut to the native range follows the same rule.
- **The kept reading** (`bulk/.cache`) holds this too. One of several files made before this round gives no counts. The cache's key changes with the code, so the next build reads the files again once.
- **The count is said of the file it was made in.** Where a page reads another name's records from a second file, the count stands beside that file's own citation. Beside the first file's it would have been untrue.
- **`--fill sample` works by key.** It refused a download in several parts. Now a page is counted in the file it cites. A page that reads a key with records in two files, or in another file than the one it cites, is left as it is, and the run says how many. Neither loses a count.
- **A guard.** Where a page had a count, still reads 2,000 records of a key, and has no number to say, the build names the page and the key in `drops.txt` and ends as it does for a lost photograph or a lost identifier: the run fails and the plan stops there to be read. It does not rest on the cause, so another way of losing the count is said too. A page that now reads fewer than 2,000 has lost nothing.

## What is left as it is

A key with records in two files still has no count: it would take every record number of the key held in memory to count each once. If a page had a count and comes to this, the guard says it.

## Every field of every page, before the upload (the reviewer's reply 102)

The first comparison of round 391 read the figures and the photographs, not every field, so it did not show the lost line. All 24,319 pages (24,329 less the 10) were compared again with the live ones over every field: 277 kinds of change. Each was tested page by page against the cause beside it. No page shows a change without one, so none was held for it.

| What changed | Pages | Why |
|---|---|---|
| The land share of the weather cell | 13,866 | Counted on the map, not from 25 points (round 391) |
| The place, its position, height, cell and region's name | 2,613 | Its cell is under 80% land by the counted share, or its figures were set aside for height, or the typical places were read for the first time |
| No elevation given | 17 | The new place's cell stands below sea level (the Caspian lowland, the Jordan valley) or on a shore, where the land's mean is not known; the rule is round 391's |
| Cold and heat figures, kept or set aside | 2,793 | The place, the share, or the page's records changed |
| Zone and band, in the file | 4,243 | The same; a zone is no longer stored for a cell under 80% land, where the page already showed none |
| The other typical places (how many, their coldest, middle and mildest) | 14,969 | The counted share decides which of them count, and the cells read since fill the gaps |
| The day the place was chosen, and whether it was kept | 23,843 | Round 374's record of it, written at each build |
| Records, range counts, map marker, datasets, class, months, rain, snow, frost change, ecoregions | 763 | They read records under more names of the plant (or leave to its own page a name that is another's) |
| A first habitat climate | 21 | Records found under those names |
| The GBIF row's words | 785 | It names those other keys; 565 then cite two sources of different days, and give each its own |
| Kew's or GBIF's form of a name | 3 | *Viola fennica*, *Iris kopetdagensis*, *Dryopteris slossoniae*: cited as Kew cites them, as 5,547 live pages are |
| Three photographs more | 1 | *Pulicaria paludosa*, from another of its names |
| "Kept by the build of ...", "asked ...", for a source this build did not ask | all | The day of the build |
| The mark that another species' page holds the same photograph | 143 | The index writes it, after the build; read again after the index, before the upload |

**The final counts,** from the pages that go up: 424 lose their cold figures and 380 only their zone; 502 gain cold figures and 813 a zone.

**One of the 98** stands over 2 °C from the middle of its typical places: *Tillandsia mooreana*, 3.0 °C where the middle is 5.2. The rule took the nearest to the middle of those that can be read, so no other is nearer.

This comparison is a step of every rebuild from now on.

## Tests

`tests/unit/r397a-parts-count.test.ts` (15; all failed on a3546ca8), and a case more in `tests/unit/r344a-sample.test.ts`. `tests/unit/r67n-builder.test.ts` holds the builder to giving the guard the keys it read.
