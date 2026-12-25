# Round 391: a coast's weather cell, its share of land counted properly

From the Claude review of 24 December 2026 (its point on *Copiapoa solaris*) and our own check of it. Built on b98431b2 (round 390), joined with rounds 395 and 396.

## What was wrong

A page's cold figures come from a weather cell of NASA POWER, about 50 km across, and the rule asks how much of it is land: under half, no cold figure; under 80%, the figure and a warning, no zone. The share was worked out from 25 sampled points of the ETOPO grid, each about 9 km across and counted whole where any of its ground was land. On a coast that counted too high, always the same way: a cell of 40% land could read as 100%, and stand.

## What changed

- **The share is counted.** `scripts/power-land.bin.gz` holds every weather cell's share of land in whole percent, counted on ETOPO 2022's 60-arc-second map (`scripts/power-land.py`, pixel by pixel). Land behind dikes and below the sea with no way to it is land; the Caspian is water. `$climate/power-land.ts` reads it, and the build uses it wherever it uses a share.
- **The station check was done again with it.** 18 coastal stations with 20 or more full years, where round 376 had 23. Nine of the earlier ones stand in cells that are under half land, or 80% and over, by the counted share, so they no longer test the question. The cell of 80% land was nearer to the station at 17 of 18, and missed by 1.8 °C at the median against 4.2. With the seven stations that have gaps: 24 of 25. The bar set before the first check was seven in ten.
- **Names under a plant's own autonym.** GBIF files records of *Sanguisorba minor* under the key of *Sanguisorba minor* subsp. *minor*, which is the plant itself. They are read as the plant's.
- **The lists of the other GBIF keys** were made again for every page, for the first time since the reference passed 49,000 species. 36 names the list had held before were refused in the remaking, because GBIF files them under a species that has a page of its own by now; they were put back, since Kew's file holds each as the plant of the page that read it. The build had shown it: *Pulicaria paludosa* fell from 1,053 cells to 343 and was held by the quarter rule, not written.
- **Two downloads beside the main one**, 66,696 and 55,913 records, for the keys it had not asked for (DOI 10.15468/dl.smy3jc and 10.15468/dl.vybup5). A page that reads one cites it.
- **The public correction** is on /about/corrections, with its size. /about/how says large lakes count as land, and /about/data that the deposit of 24 December holds the old figures (the reviewer's reply 101).

## What the pages show

19,981 pages were built again on a copy of the corpus: every page whose climate the counted share could change, whose keys or names the round moves, and the 888 most recorded. 19,970 were written and compared one by one with the live pages.

| | Pages | Among the 1,000 most grown |
|---|---|---|
| Lose their cold figures | 422 | 3 |
| Gain cold figures | 403 | 9 |
| Lose the zone and keep the temperatures | 379 | 7 |
| Gain a zone | 723 | 15 |
| Typical place moved | 2,500 | 57 |
| Average coldest night moved over 2 °C | 602 | 14 |
| Over 5 °C | 88 | 2 |

No page lost its climate, 21 gained one, and no page lost a photograph. Of the 602, 430 stood in a cell under 80% land by the counted share, and 113 have every typical place read for the first time, by round 374's rule.

Eleven pages were held by the quarter rule (a reading that stands in under three quarters of the cells of the one before is not written until it is looked at). *Pulicaria paludosa* was the lost name above. The other ten had been counting another species' records, which that species' own page reads now: *Strombocarpa pubescens* held *Neltuma odorata*'s, *Hesperocyparis arizonica* held those of five other cypresses. They were let through by name.

Those pages were built once more, with the 30 others whose names were put back, and 4,348 whose place stands but whose page still printed the old share ("64% land" where it is 56%). The final counts and the day the pages went up are in the next round's record.

## Tests

`tests/unit/r391a-autonym-moved.test.ts`, `tests/unit/r391b-land-share.test.ts`; r79m, r80r and r382a moved with the new lists and the new file.
