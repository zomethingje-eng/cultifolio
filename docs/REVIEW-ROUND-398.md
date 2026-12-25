# Round 398: a part-sea low says "reads warm" wherever it is printed (25 December 2026)

From the reviewer's reply 103, read on the live site after rounds 391, 395, 396 and 397. Built on af0df28a.

## What was wrong

A weather cell under 80% land reads its nights warmer than the land's, and the species page says so (round 376). Away from that page the figure stood bare: *Copiapoa cinerea*'s 6.7 °C (58% land) on the front page's Compare tile, in a search row, and under two of Compare's three cold rows. Round 395 had made the rule for a low from few records: printed with its reason out of sight, it carries the reason. The same now holds for a part-sea low.

## Now

- **One function** (`src/lib/core/low-note.ts`) gives a low's words: "from 3 records", "reads warm", or both.
- **Where the reviewer named it:** browse tiles and rows, search rows, the nearest climates under Related, the front page's Compare tile, Today's frost list, and "Another species" in The year. In Compare each cold row has its mark: "Reads warm: cell 58% land" under the average coldest night, the lowest night on record and the cold floor.
- **Where a sweep of every printed low found it bare too:** a hybrid's table of its parents, the genus sheet, the shared card, the spreadsheet (a column of its own, `record_low_reads_warm`), and the line a search engine prints ("no hardiness zone, nights read warm").
- **The plant of the day**, which stands in for *Welwitschia*, is never one with a part-sea low, as it is never one from few records (`/about/how#today`).
- **`/about/how#sea-lows`** says the rule.
- **`/changes`** said about 720 pages gained a zone by round 391. The final count is about 810, as the corrections page had it.

1,727 of the 51,944 species with a record low carry the mark in the index of 25 December (29bc924ceb332f4b).

**When each shows.** From the deploy, all but one: the tiles of the species with the nearest habitat climates read the card files, so theirs comes with the index step after it. A genus's own tiles print no low.

## A step of every rebuild

`scripts/compare-fields.mjs` compares every field of every page built again with the page as it was, and prints each kind of change once with its count and a page to look at. The reviewer's reply 102 asked for it: a comparison of the figures alone had passed 7,677 pages that had lost a line. It prints no value, so no position.

    node scripts/compare-fields.mjs --was backups/v3-<id> --now static/s/v3 --keys corpus-writes.txt

Each kind needs a reason before an upload; a page with a kind that has none is held.

**The upload.** The update went live on 25 December 2026 at 03:57 UTC (version affcf846) and the pages at 04:05 UTC (corpus 436cc43706b033e2), live check 27 of 27 after each. Of 1,529 pages compared over every field, 171 kinds of change, each with a cause, 1,528 went up; one is held as it was, for it would have lost its count of records and gained nothing. 700 species gained cold figures, 655 of them a zone, and 45 rest on fewer than 12 records.

## Tests

`tests/unit/r398a-reads-warm.test.ts` (the words, every place, Compare and the front page's tile mounted) and `tests/unit/r398b-compare-fields.test.ts`. Changed for the new column and words: r87c (unit and browser), r180a, r360a, r396d.
