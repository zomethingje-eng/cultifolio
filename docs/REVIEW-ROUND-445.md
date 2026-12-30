# Round 445: why the climate rests on some of the spots, and GBIF's new dataset

30 December 2026.

1. **"How we know"** (the reviewer, reading entry 132 live). "62 of the 188 wild spots in Kew's native range" read as if 126 were outside it. It now says "188 wild spots in Kew's native range; the climate rests on the 62 placed to within 10 km". Counted over all 77,236 page files, 19,540 pages have the form (fewer than half of the spots kept):
   - 15,824, where 10 km (or no accuracy given) is the only reason: the reviewer's words;
   - 1,488, where some also lie in cells with no land: "the climate rests on 340: those placed to within 10 km, but for any in cells with no land";
   - 2,159, whose range crosses the equator: "but for any across the equator or in cells with no land" (the page's record counts the two together);
   - 69 read from spots placed only to within 30 km: "the climate rests on the 8 placed only to within 30 km, as too few are placed closer".
2. **The full list of what was left out**, on 132 of the 419 pages read from spots placed to within 30 km: the closely placed spots (25 at most on a page) were counted as "placed more roughly than 30 km, or in an area with no land". They are now said apart: "placed to within 10 km, too few for a climate".
3. **GBIF's derived dataset**, registered again by the owner: DOI 10.15468/dd.gv7t6w, read back from GBIF's API: 23 datasets, 63 records. On 21 December it was 4,871 and 4,316,640; nearly every page has since been built from downloads, each cited by its own DOI.
4. **The counts of the run of 30 December** for the about pages: 77,236 species, 58,358 with a climate.
5. **Pages that joined after the lists were read** (the reviewer's reply 145). The lists' last read was of 28 December, so 1,864 pages said GRIN, seed dormancy, GloNAF and the rest were "not asked": the 1,000 of the second list and 864 before them. All are read again from the files on this PC, with nothing asked of anyone (read 2026-12-30-8ecd6673, 77,236 pages):
   - GRIN's uses are shown on 50 of them: 32 of the 46 pages of the second list's first group, 5 of the other 954, 13 of the 864. 12 of the 46 hold only uses the site does not show, and 2 are not matched by the name rule.
   - 33 carry GRIN's food (28, 1 and 4), and 32 of those draw a climate, so they gain the note on planted ones.
   - No page read before shows anything else. On 3, a list's name that fitted two species is now the new page's own, so "not matched" becomes "no entry".
6. **The daily plan reads them** (`lists`, scripts/lists-day.mjs), after the index and before anything goes up: about 40 seconds. It stops the run if a page read before would show something else, and names the pages.

**Tests:** r445b, five (the plan's order, what is sent and in what order, what stops it). r110b holds the plan's new step. r445a, four; each failed on 5b5c7824. r358a, r442b, r395b, r87p and r196a hold the new words.
