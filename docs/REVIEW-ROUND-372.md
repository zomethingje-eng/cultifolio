# Round 372: a page keeps its typical spot while it still fits

23 December 2026. The owner's yes, on the reviewer's reply 83.

1. **The rule** (`src/lib/climate/kept-spot.ts`). At a rebuild the page's typical spot stays while (a) a record the page keeps still
   stands in its cell; (b) its coldest month's mean nightly low is no more than 1 °C further from the median than the nearest cell's;
   (c) the records read are not up or down by half or more since the spot was chosen, counted from that day; (d) its weather cell is
   mostly land and within 1,000 m of its height. Otherwise it is chosen afresh, by the rule as it was. The proposal had (a) and (b);
   the reviewer added (c) and (d).
2. **The proof** (`scripts/dev/r372-points.ts`, `r372-typical-proof.ts`, `r372-typical-table.mjs`). Trials in which the average coldest
   night moved by more than 2 °C:

   | | Chosen afresh each time | Kept, (a) to (d) |
   |---|---|---|
   | A. 1,923 pages drawn at random, 5% of the records left out, three draws each | 4.6% | 0.5% |
   | B. 1,161 pages that jumped in the pass of 22 December, the old file against the new | 84.2% | 4.9% |
   | C. 474 pages that did not | 0.2% | 0.0% |

   Six other rules for choosing were measured. On column A the best (the cell nearest all the others) gave 3.2%, and it would have moved
   23% of pages by more than 2 °C once. An earlier note that it cut the jumps from 24% to 5.8% was on pages picked because the rule in use
   had failed on them. Not measured: 361 of 1,996 pages of B and C whose records are not in the old file under the page's keys; 77 of the
   2,000 drawn for A, with no records in the new file or fewer than three places; pairs whose NASA POWER square is not on the PC.
3. **What it does not do.** It makes the figure steadier, not better. Of the same 1,923 pages, on 1,136 (59%, at least) the cells as typical as
   the nearest differ by more than 3 °C in their average coldest night. That is the next piece of work on the cold figure.
4. **What a page says.** The sheet under the coldest night: why this place, that it is kept, the day it was chosen and the records then
   (`climate.chosen`). For a page older than the rule, the first build known to have read it. "Nearest the middle" is "close to the
   middle" where it was said of the typical spot. `climate.chosen` moves no page's `changed` day.
5. **No pass was run for it.** The rule works from each page's next rebuild. The pages that moved on 22 December stay as they are.
6. **GBIF's rest is sat out** (part 1). An offline build that asks GBIF's search went on through its ten-minute rest and wrote every page of
   those minutes "refused": 2,763 of the pass of 22 December, 1,938 of those again that night. They were built again on this mend, none
   refused, and are live since 08:42 UTC on 23 December (corpus 4400a36115d5c1da). Conophytum tomasii alone waits: Kew's file has no row
   for it. The walk's counter no longer counts a page's "Δ" line as a page.
7. **Mends** (the reviewer's reply 82, Design's reply 9): the lead photograph's licence is a link to the licence with its version; the
   season's sentence stands beside the photograph on a wide screen; "published records read"; Compare's placeholder letter is whole on a phone;
   the lines on Welwitschia's photograph on /changes and /about/how say what is known of it.

Tests: r372a (the front page and Compare), r372b (the licence's link), r372c (the rest), r372d (the rule). r358a, r87v, r87y and r87l read
the new words.

The rule as built, run on the pages of B and C with the old file's places offered to the new file's records (`scripts/dev/r372-built-check.ts`), kept
1,575 of 1,635 and moved 56 by more than 2 °C, the proof's own counts. The browser tests' corpus holds the older pages, so they read the "first known" line.
