# Round 375: a listed plant's marker rounded as its points are (23 December 2026)

From an outside review of the live site. /about/how promises that a species CITES lists in Appendix I or II is shown to 0.1 degree. Round 180
rounded its open record points and nothing else.

- `withRoundedPoints` (`src/lib/core/cites-points.ts`) now rounds every place in the copy served: the points, the map marker, the spot the
  climate is read at, its cell's name and the cells off the shapes. The stored page keeps the exact ones, which the offline checks read.
- A latitude by the equator rounds to 0.1, never to 0, so the hemisphere a page's year is read in stays.
- The sheets a plant page and Compare read (`sheetOf`) and every column of the export are taken from the rounded copy. The sheets are files
  of the corpus, so theirs changes at the next index step.
- The page says "The points and the marker are shown rounded to 0.1°", and names no climate cell for such a plant.
- For every species, the words iNaturalist gives for where a photograph was taken are not served or exported (`asServed`): some name a street (the
  reviewer's reply 91). 27,363 of 73,372 stored pages hold some. They can come back as a state and country, matched by a rule.
- `scripts/dev/r375-listed-scan.ts` read all 73,372 pages as served: 8,372 are listed, on 6,326 the marker is one open record's own position, and none now
  gives a place finer than 0.1°. What it still matches is chance: region boxes, the weather grid's own centres and times of day.
- No climate figure moves. The day length is worked out from the rounded latitude, so it can differ by a minute or so.
- Left as they are: the weather cell (half a degree, and the weather model's own grid) and the region's name.

Tests: r180a, the round 375 part (four of its five failed on the code before), r180b 1 (the page and its data as sent). `export.test.ts`, `sheet.test.ts` and
`smoke-2` 92 held the unrounded figures and read the rounded ones.

This record was held back until the older deposit, whose files gave some markers more finely, had been restricted and replaced (round 386).
