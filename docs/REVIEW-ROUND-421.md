# Round 421: one place is not split by a grid line (27 December 2026)

Rounds 419 and 420 round the positions of a plant this reference holds only a few wild places for. Squares of 0.1 degree counted on one grid
depend on where its lines fall: one small area a line runs through was four or five "places" and shown exactly. And with a climate the
places were its grid cells, of which one valley can hold four (the reviewer's reply 125).

- **One measure for every page:** the squares that hold the plant's in-range records, counted on four grids (the plain one, and it moved half a
  square north, east and both), the least taken. Three or fewer, and the page is rounded. A climate read on three grid cells or fewer rounds it
  too, as before. A rounded page is exact again at 12 records and five squares by the same count.
- **Every in-range record counts, open or restricted.** No page's file holds where the restricted ones are, so the build counts them and stores a
  yes or a no (`occurrences.fewPlaces`), and only where the page's own points and cells would say otherwise. No position and no number is stored.
- **A hidden record is never what makes a page exact** (reply 126). iNaturalist moves the point of a threatened or collected plant at random inside a
  0.2 degree cell, so hidden records of one hill look like several places. Only a record that may say where the plant is counts toward the squares and the
  12: not one its dataset places worse than 10 km, which is how iNaturalist gives a hidden point, nor one of iNaturalist's that states nothing
  (`saysWhere`). A page all of whose records are so is rounded.
- **`--fill few-places --offline --bulk bulk --keys <file> --count`** reads the records of the pages already built and lists each page's mark
  (`few-places.tsv`); **`--fill few-places --from few-places.tsv`** writes those marks and nothing else, on the pages that still count the same records.

## Counted first, over all 73,372 pages (the stop is 10,000)

5,890 pages are rounded for few places on round 420. A first count, of 4,418 pages and with the hidden records in it, gave about 6,650: 84 more by the
site itself, 802 more by every record, and 128 rounded today that would be exact. It also found 203 pages with no answer: the builder of the pages
without a GBIF key did not hand the count on. It does now, and the type check holds both to it.

Without the hidden records the question is wider, since a page exact today may be so by hidden records alone. 47,226 pages could be, by how many of their
records are placed vaguely or not said; 12,488 could not, whatever those are. The 47,226 are read again in one pass of the download of 22 December, nothing
sent. Its figures are in the next round's record; no mark is written before they are read, nor if the total passes the stop.

`src/lib/core/cites-points.ts` (`leastSquares`, `fewPlaces`, `markFewPlaces`); `src/lib/dossier/build.ts` (`saysWhere`); `src/lib/dossier/places-fill.ts`; r421a, r419a.

## Round 420, live

Live since 01:24 UTC on 27 December 2026 (8:24 pm Eastern on the 26th): main 1dacdb7c, version bfb4f030, live check 27 of 27, corpus f79da452c274d323
unchanged. GitHub's strict pass had 18 jobs and no retry. Read on 30 pages of the site, by kind: each rounded or exact as the rule says.
