# Round 353: the words of the second rule

21 December 2026. Built on round 352. It goes live with the first pages of the second rule, not before.

## What a reader sees

- **The site's line** is "A reference for the plants people grow and their wild relatives", one constant (`SITE_REACH`):
  the front page's line and introduction, its title and description, the share card and its alt text, the manifest and the
  footer. The description drops "with a private plant record", which would take it past 160 characters at 100,000 species;
  "Your records, encrypted before sync" still says it.
- **A page the second rule brought** says so once, in "Where this page came from": the observations iNaturalist's open data
  held, on which day, and that the list counted no cultivated record of it, on which day; genebank records are not counted.
  The build writes it (`listed` in the dossier) from the list's additions.
- **/about/how** gains the rule's sentence in the summary and the rule in full, with what "wild relatives" means: the same
  genus, and nothing more.

`SECOND_SINCE` (src/lib/ui/second-since.ts) is the day of the first such species, null until there is one; while it is null
/about/how reads as it does today. r353a 3 holds it to `scripts/species-added.txt`, so it cannot be forgotten or guessed.

## The trial of 50, built and not published

Ten species each from the second queue's top, its bottom and three places between, records from GBIF's search.

| | Asked for | Got |
|---|---:|---:|
| A photograph | 45 | 48 |
| A habitat climate | 40 | 46 |
| Kew's native range | | 50 |
| A Wikipedia summary | | 15 |

Every name is the one Kew accepts. As first built the climates were 38: ten of the 50 have no GBIF key, and the list of
older-name keys (`scripts/kew-extra-keys.ts`) had not been made since October. With it made again for them, eight of the ten
have a climate.

**Found by the trial:** a new page is built under its GBIF key and takes its own id at the index, so the line, looked up by
the id alone, was missing from it. It is looked up by both.

## Tests

r353a, 5 tests; on round 352 every one failed. r198a, r62w, r74 (unit), r155a, r63u and r87l (browser) follow the new line.
