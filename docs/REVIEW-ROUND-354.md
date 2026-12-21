# Round 354: older-name keys for every species the site has or has queued

21 December 2026. Data and tooling: a page changes only when it is next built, so nothing a reader sees changes with it.

A species GBIF's backbone gives no key of its own can still have records there, filed under an older name Kew places in
it (rounds 79, 86 and 93). `scripts/kew-extra-keys.ts` lists those names' keys. It read the species list as made in
October, so no species added since was ever in it: those pages say that GBIF's records were not asked. The trial of 50
found this (round 353).

With no `--list`, the tool now reads the list, its additions and both queues (`everySpecies`). Both parts were run again:

| Species without a GBIF key | | Now read one key or more |
|---|---:|---:|
| The list as made | 2,354 | 2,090 |
| Added since (live pages) | 1,293 | 1,169 |
| The second queue | 1,685 | 1,455 |

- `extra-keys-kew.txt` goes from 1,933 keys to 4,393, `extra-keys-infra.txt` from 1,148 to 2,532, `extra-keys-kew-none.txt`
  says why for each page that reads none.
- **Nothing is lost.** Every key of the old files is in the new ones. 50 moved from the first to the second: GBIF files
  each under a species that has had its own page since, so that page leaves those records out and the right one reads them.
- No key is on two pages, and none is another listed or queued species' own.
- 1,123 pages, 498 before, leave out records Kew places in another species. They change when they are next built.

**Before the GBIF download.** The request took one list file, so it could not name the additions and both queues at once.
`bulk-fetch.ts gbif every` (and its counts and forms) does, with every key these files give (r354a 3). The live pages gain
their records from that download, in one build, and are not built from GBIF's search first. Run both parts again
when the queues are written anew.

**The common dandelion** (Kew's *Taraxacum* sect. *Taraxacum*, k2916959) keeps its key given by hand. Only the line that
says why the rule gives it none changed: *Taraxacum campylodes* has had a page since 27 November, and GBIF files *Leontodon
vulgare* Lam. under it.

r354a, 3 tests; on round 352 all three failed. r79m, r80r and r192a hold the new counts, over every species.
