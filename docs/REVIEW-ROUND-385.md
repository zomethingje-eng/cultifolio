# Round 385: the type specimen's line put back, and a check for what a rebuild drops (24 December 2026)

Found while the new deposit was read part by part against its licence: the site's table of sources names the type specimen, and none of 2,500 pages read held one.

- **What was lost.** Round 278 wrote the line in a step of its own. A build makes a page anew and carries over what such steps wrote (`links-carry.ts`); the type
  specimen was never named there. While builds were a few pages at a time the loss was small. The walks of 22 and 23 December built every page.
- **How long.** From the upload of 22 December (22:31 UTC) to the upload of 24 December (09:14 UTC, corpus aa32041e4090b35b, live check 27 of 27; fifteen pages read live after it, five of each kind, each as stored). The pages said nothing in its place: no line, not "none".
- **Why nothing said so.** The index's change check compares the pages no step wrote since the last index. A walk writes them all.
- **Put back** by the same step from the same file (GBIF's type-only download of 14 December 2026, doi:10.15468/dl.mmhn4x), and compared page by page with the last copy
  that held it (corpus 1edc666974e4aa4a). Of the 71,367 pages that held the field, 71,355 read exactly as before and 12 differ: ten where nothing was found, and two with a line, now say that records were
  found and none named (a name newer pages hold too places no record). None lost it. 2,000 newer pages have it for the first time. Now: 15,752 pages with a line, 9,832 with records found and none named, 47,783 with none found,
  5 with no entry in Kew's checklist and no field.
- **Nothing else moved.** Against the copy before round 382, 72,264 pages differ in this field and their change stamp or not at all, and the other 1,108 are round 382's own

**So that it cannot happen quietly again:**
- A rebuild carries the line while the page is the one it was read for (`carryLinks`; r385a 1 fails on the code before).
- The index counts how many pages hold each part of a page's file and compares with the index before. A part held by over one in a hundred fewer pages, and more than ten, is named with
  both counts, and holds the kept figures until it is read (`lostParts`; r385a 2). The daily plan's review stops on it.
- The daily plan runs the step for the day's new pages, which had no line until it was run by hand.

**The deposit's licence** (`scripts/export-corpus-lib.ts`) named nine sources and left out others whose data the files carry: Kew's risk predictions, ChromoDB, the WFO Plant List, the CITES
Appendices, RESOLVE's ecoregions, ETOPO, Natural Earth, GBIF's type specimens and the flowering counts. The site's own table had them. The deposit of 7 December (now restricted) has the same gap; the
new one names each, and a test holds every part of a species file to a row. It says the IUCN Red List's categories are not in the file, and why.

**The deposit's check** (`scripts/dev/r375-zip-check.py`) found ten numbers of a listed plant's stored positions as text in other fields. Each was looked at: six in the seconds a page was built at, three in
frost days a year, one in a share of rain. None is a position; the three fields are named in the script with that reason.

**The deposit's file** made after the upload, from the same pages: 73,372 species, 55,751 with a habitat climate; the check read all of it and passed: 9,521 listed plants, none with a position finer than 0.1 degree.

**To do on this code before the daily run of 27 December:** one index, so the kept figures hold the counts of parts; without them the plan's review stops, since the check says "not run". It also signs off
the one page the change check still names (Aphelandra squarrosa: its span, written by round 384's step, which kept no ledger).

**Tests:** r385a, 3 new; the export's test names every part of a species file; r253a reads the new line from the real builder on both of the index's paths; r110b's list has the new step. Unit suite 11,413 passed.
