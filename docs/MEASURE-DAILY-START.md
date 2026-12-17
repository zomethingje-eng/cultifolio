# The daily run at 07:00 UTC: the first week's figures

The owner's decision of 14 December 2026: from the run of 15 December the daily run starts at 07:00 UTC, not 00:00. For
the first week (15 to 21 December) each run's GBIF 429 answers, Wikidata 502s and total time are set beside the week of
00:00 runs before it, and shown to him; clearly worse, and the run moves back to 00:00.

Read by `node scripts/dev/daily-run-figures.mjs` from corpus-step.log (it writes nothing). A GBIF 429 is each 429 answer
GBIF's API gave (the builder slows down and retries); a Wikidata 502 is each line naming a 502 from Wikidata's query
service; "grow and build" is the grow and its build of 1,000 pages, where GBIF is asked most; "total" is the first step
to the done line.

| Run of | Start (UTC) | GBIF 429s | Wikidata 502s | Grow and build | Total |
|---|---|---|---|---|---|
| 9 Dec | 04:13 | 138 | 0 | 2 h 05 | 10 h 48 (stopped and resumed) |
| 10 Dec | 00:00 | 197 | 0 | 2 h 24 | 4 h 39 |
| 11 Dec | 00:28 | 230 | 3 | 2 h 34 | 5 h 35 |
| 12 Dec | 00:00 | 207 | 0 | 2 h 26 | 4 h 41 |
| 13 Dec | 01:02 | 94 | 3 | 1 h 50 | 4 h 55 |
| 14 Dec | 00:00 | 84 | 3 | 1 h 49 | 4 h 10 |
| **15 Dec** | **07:00** | **79** | **0** | **1 h 46** | **5 h 56** |
| **16 Dec** | **06:59** | **106** | **0** | **1 h 43** | **4 h 50** |
| **17 Dec** | **09:38** | **137** | **3** | **1 h 57** | **4 h 44** |

## 15 December

The first run at 07:00: fewer 429s than any of the week before (79 against 84 to 230), no Wikidata 502, and the grow
and build the shortest of the seven (1 h 46). The total is the longest of the 00:00 week's full runs, and the excess is
one step: the prune deleted 163,366 old search files in 73 minutes (13 December's 128,415 took 38), with round 268's PC
gate running beside it on the same PC. Without the prune the run took 4 h 42. The prune's delete runs at rclone's
default of eight at once; the upload runs at 32 (a one-line change, for the next round).

## 16 and 17 December, and the pause

16 December started at 06:59 and took 4 h 50 (106 GBIF 429s, no Wikidata 502). 17 December started late, at 09:38,
behind the full PC gate of rounds 291, 272 and 271 (a full PC gate and a daily run never overlap): 137 429s, 3 Wikidata
502s on the names fill (1,200 pages left as they were, carried to the next run), 1 h 57 for the grow and build, 4 h 44
in all. Its review's 11 checks held: 1,000 built of 1,000, the index at 73,372 species, no page moved with no step
writing it.

The week's comparison is cut short by the owner's decision of 17 December (D38): no daily run from 18 to 22 December,
and no species added until the remaining work is live. Three runs near 07:00 stand against the 00:00 week: 79, 106 and
137 429s against 84 to 230; totals of 5 h 56 (with the long prune), 4 h 50 and 4 h 44 against 4 h 10 to 5 h 35. Not
clearly worse and not clearly better; the 17th is a 09:38 start, so it says little of 07:00. The question is open until
runs resume.
