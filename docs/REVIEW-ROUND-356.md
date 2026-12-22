# Round 356: what the first-visit rework needs from the data

The owner's yes of 21 December 2026 to the data round, the GBIF request and one pass over every live page. Builder and
index only: no page draws any of this yet, so no /changes entry.

## 1. Where every record a page read went (`occurrences.funnel`)

A page said how many records stood near a garden, at a default point, or were left out by their notes, in the words of its
record's citation. The records marked as living in a collection, introduced or managed were left out before those tests
and counted nowhere. `readRecords` now counts them, and `funnelOf` writes one line for each reason, in the order the rules
run, the lines adding to `read`:

    read = living + introduced + notes + gardens + defaults + outside + inRange

`read` is of records with a position, each once across the page's keys, at most 2,000 of a key; `occurrences.sample` (round
344) holds what the download has under a key over that. `notes` is absent, not nought, where no notes file was read.

## 2. The subspecies and varieties Kew accepts (`infra`)

Read in the pass over Kew's file that already reads each page's citation: rows Kew accepts, of rank subsp. or var., whose
`parent_plant_name_id` is the page's entry, with Kew's authors and area. Forms and hybrids of the rank are not listed.

## 3. Where the six figures sit (`positions.json`)

The index step writes, for each of the six figures, how many species have it and 99 cut points. A page's "N in 100" is how
many cut points its figure reaches, which is exact, not an estimate, and nothing is stored a species. On one page in eight
the file is under 7 kB. Which figure is taken for Light and Air (the mean of the twelve months, since those cards give a
lowest and a highest month) is Design's to confirm with stage 3.

## 4. The GBIF request (`scripts/dev/r356-gbif-request.ts`)

Sent 22 December 2026 at 00:33 UTC (the evening of the 21st, Eastern) on the owner's yes: the records
(0011963-261214114630708, the 27 columns of round 290) and the images (0011964-261214114630708, iNaturalist's left out),
each for 100,080 keys. GBIF accepted the first form of the records' request in its validation and refused it when sent
(HTTP 413: at most 101,000 items; it held 104,578). The keys GBIF counts no record for are therefore left out: 6,927 such
keys were counted again first, 2,439 had records by now, and the 4,488 that still have none are kept in
`no-record-keys.txt` beside the request. 891 keys over 100,000 records stay with GBIF's search.

## Tests

r356a (on f5a70d6c the file did not import: none of the three was held): each record in one line and the lines adding up;
Kew's rows by its own parent id, a second run changing nothing; the place of every value checked against a plain count on
seven sets with ties. r87l's step line carries the new count.
