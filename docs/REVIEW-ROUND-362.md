# Round 362: every live page from GBIF's new file

The live pages were built from GBIF's file of 21 October 2026. The new one (10.15468/dl.cjxdbm, 176,340,620 records, made on
22 December 2026) names every key a page reads, for the species live and those queued.

**The records' notes** for it: 174,251 records whose own notes say the plant was planted or tended are left out
(`notes-left-out.ts`). A build from the old file refuses this list, so this round joins main when the file is changed over.

## The trial: 500 live pages, 22 December 2026

Built offline, asking only GBIF's search and NASA POWER, beside the live page:

| | |
|---|---|
| With a habitat climate | 375 before, 383 after; none lost |
| More records in the climate; fewer | 240; 25 |
| Typical spot moved | 82 |
| Average coldest night | 286 of 354 the same to a tenth; nine in ten within 1.0 °C; 20 over 2 °C |
| Warmest month's high | nine in ten within 0.2 °C; 1 over 2 °C |
| Rain in a year | nine in ten within 32 mm; 4 over 200 mm |
| Hardiness zone changed | 46 |
| Number of photographs changed | 7 |

One page (Scutellaria pontica) keeps its climate and loses its cold figures: its new typical spot is over 1,000 m above the
weather cell there. The live pages were built by several versions of the code, so some of these moves are the code's.

The first run took 5,176 iNaturalist photographs off 303 pages; round 357, part 3 keeps them.

## The pass

`scripts/corpus-plan-r362-walk.txt`. It stops after the walk, before the index and the upload, for the owner to read.

**The corpus step** refuses a word it does not know and does nothing (test r362a). `--help`, asked in the trial folder,
had begun the default plan: it copied the 500 trial pages aside and was stopped a second later. Nothing changed.
