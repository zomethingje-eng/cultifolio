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

## Part 2: the page takes the iNaturalist taxon the rule counted (reviewer reply 74)

**The fault.** The trial page of *Zygophyllum orientale* (k3225872) said that iNaturalist held two observations of it, and
that iNaturalist has no taxon of exactly its name.

**The cause.** The queue matches iNaturalist's names to Kew's, older names included. iNaturalist holds the plant as
*Fagonia orientalis* (taxon 1109707), and the queue counted its two observations. The page has no GBIF key, so its taxon is
found by `--fill inat`, which searches iNaturalist for the accepted name alone. The search answers an older name only where
iNaturalist itself links the two, and here it did not.

**The match is right.** Kew's file has one row for *Fagonia orientalis*: C.Presl 1822, the name *Zygophyllum orientale* was
first published under, a synonym of it with the same type. It leads to no other species. The rule's fourth condition stands.

**The mend.** The queue's reason now names the taxon it counted: "open 2 as 1109707 Fagonia orientalis". The list's
additions keep it, and the build gives it to the page, before Wikidata's taxon and before any search by name. The check of
ids (`--fill inat-ids`) and a later rebuild keep it. A second rule's line without its taxon stops the build. No second rule
for matching names was added.

**The line**, where iNaturalist's name is another one: "on 2026-09-27, iNaturalist held 2 open-licence, research-grade
observations of it, as Fagonia orientalis, not marked cultivated." Where it is the same, the line is as approved.

**The count** (`scripts/dev/r353-second-taxa.ts`, offline; every species' observations came to the queue's own count):

| | Species |
|---|---:|
| In the second queue | 26,330 |
| Held by iNaturalist only under another name than Kew's | 727 |
| of these, with no GBIF key | 474 |
| of the 727, in the queue's first 23,764 | 662 |
| Counted from more than one iNaturalist taxon | 136 |
| of these, one of them under Kew's own name | 120 |
| Whose line names iNaturalist's names (727 and 120) | 847 |

How many of the 727 the build before this would have missed cannot be known offline: a search on the accepted name misses
all of them, but iNaturalist's own synonymy, or the taxon Wikidata gives, finds some. In the trial, nine species were
held under another name; iNaturalist's search found seven and missed two, *Zygophyllum orientale* and *Zygophyllum
harpago* (*Fagonia harpago*). So 727 is the most, and the trial is too small to give a rate.

**Left as it is, and said here:**

- Where Kew joins several species iNaturalist keeps apart, the count is of all of them and the line names them all, but
  the page takes the photographs of one: iNaturalist's taxon of Kew's own name, else the most observed.
- Three species of the queue have a taxon that a live page of another name already holds: *Polhillia involucrata* (on
  *Genista involucrata*), *Primula* × *pumila* (on *Primula eximia*) and *Geonoma congesta* (on *Geonoma
  calyptrogynoidea*). All three carry iNaturalist's own name for it, so the build before this would have met them too.
  To be read before those pages are built.
- The trial's 50 pages were not built again.

## Tests

r353b, 12 tests; on e72d097c nine failed, and the three that passed are the match itself, a guard that holds the fault, and
the line as approved. r352a and r353a give their species a taxon. r353a, 5 tests; on round 352 every one failed. r198a, r62w, r74 (unit), r155a, r63u and r87l (browser) follow the new line.
