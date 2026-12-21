# Round 352: the second queue, species of the genera people grow

21 December 2026. Tooling and one data file: nothing a reader sees changes, so the round has no entry on /changes. Built
on round 351. The words a reader will see come in a round of their own, with the first of these pages.

## What it does

The list grows from `scripts/species-queue.txt`, every accepted species with a cultivated record. That queue holds 2,864
more and ends the site at 76,236. `scripts/species-queue-second.txt` is what comes after it, up to 100,000. A species is in
it when all four hold:

1. Kew accepts it, and neither the list, its additions, a page nor the first queue holds it.
2. iNaturalist's open data (27 September 2026) holds at least two open-licence, research-grade observations of it not
   marked cultivated.
3. Its genus has a species with three cultivated records or more, counted as the list counts them.
4. Its name is matched by the list's own rule; each refusal is in `bulk/select/second-refused.tsv`, with its reason.

Most observed first, then Kew's name. Having no cultivated record counted does not mean that nobody grows it.

- `scripts/select-species.ts --second` writes the file and nothing else in `scripts/`. Beside it, in `bulk/select/`, it
  writes the refusals and the 50 species of the trial (ten each from the top, the bottom and three places between).
- `build-dossiers.ts --grow N --second-queue` takes from it only when the first queue has run out, and never past 100,000
  species. Without the flag it is never read, so the daily plan is unchanged by this round.
- Each species it adds carries "open N" in the additions, with the days of the open data and of the cultivated counts as
  they stood then, so a queue written again later cannot misdate it. It is never written "inat N", which readers of the list take as the count in
  cultivation.

## The figures

| | |
|---|---:|
| In the second queue | 26,330 |
| ...with a GBIF key | 24,645 |
| ...with 3 observations or more / 10 / 24 | 20,497 / 8,124 / 3,179 |
| Genera | 3,128 |
| The list, both queues together | 102,566 |
| Taken from it when the list reaches 100,000 | 23,764 |

Of 101,718 species read, 4,384 were refused: 3,903 have no Kew name (Kew's checklist holds no mosses or liverworts, which
are the largest of them), 206 lead to two or more species, 139 to none, 135 are artificial hybrids, 1 names no species.

## Two things found on the way

- **An observation of a subspecies counted twice.** A species' line in the open data already holds its subspecies', and
  each of those has a line of its own. Only the species' line is read (14,131 lines below species rank passed over).
- **5,177 names refused as ambiguous, 4,971 of them wrongly.** The open data carries no ancestry, so the rule that follows
  iNaturalist's framework for vascular plants never applied, and Lonicera japonica was refused. A genus is now taken as
  vascular where every taxon of it in iNaturalist's cultivated answers, which carry their ancestry, is one. Nothing is
  guessed: a genus they do not hold stays under the strict rule.

## Checks

- r352a, 8 tests: counted once, the ancestry, the four conditions, the order, the first queue first, the stop, the trial.
  On 797d07da there was no second queue and every one failed. r110a (the first queue) passes unchanged. r333b now holds
  the new file's Kew licence line too.
- Every row read back against its sources by a script outside the repo that shares no code with this one: none listed, already
  queued, a page (by Kew's id, GBIF key or name), not accepted, of a genus not grown, under two observations or out of order.
  25,065 counts equal the species' own line; 118 are larger, an older name's observations added; 1,147 are counted under
  an older name, or from observations identified to a lower rank.
- `growList` on the real files, writing nothing: 3,000 takes the first queue's last 2,864 and 136 of the second; 60,000
  stops with the list at 100,000.

**Before a corpus upload:** the index's stamp reads `scripts/*.txt`, so this round goes to `main` before a daily run's
index, never between an index and its upload.
