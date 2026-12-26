# Round 419: a few wild places are shown rounded (26 December 2026)

Where this reference holds only a few wild places for a plant, it shows them rounded to 0.1 degree (about 10 km), as it does for the plants
CITES lists (the reviewer's reply 120; the owner's yes, for every plant). CITES names only the
plants in trade.

## The rule

- **A few:** a habitat climate read on three grid cells or fewer; or, with no climate, one to three open records. Not by plant group, and
  not by Kew's extinction-risk prediction.
- **What is rounded:** what round 375 rounds for a CITES page: the points, the marker, the spot the climate is read at, the sheets, the
  page's JSON and the export. The stored page keeps the exact places and no figure changes.
- **What the page says**, beside the map: "This reference holds few wild places for this plant, so the points and the marker are shown rounded
  to 0.1° (about 10 km), here and in this page's own data file." Where CITES also lists the plant, the CITES sentence stands alone.
- **It stays:** once rounded, a page stays so until it holds 12 records and five cells, so one record more does not turn it back and forth.
  The builder keeps the mark (`occurrences.fewPlaces`) on the stored page; it is never served.
- **Its limit**, said on /about/how: a collected plant with four cells or more is shown exactly, unless CITES lists it. The points are public
  at GBIF already.

## Counted first, over all 73,372 pages

| | Pages |
|---|---|
| Rounded already, for CITES | 9,521 |
| A climate on three cells or fewer | 1,718 |
| No climate, one to three open records | 3,652 |
| **Rounded by this rule** | **5,370** |
| Stay exact: a climate on four cells or more | 48,552 |
| Stay exact: no climate, four open records or more | 6,699 |
| No open record | 3,230 |

The reviewer's stop was 10,000.

## Also

The day-one list on Today said "4 things left of four". It says "four things", then "three of four things left", down to one.

On Today, a plant's name in the row of plants with no watering rhythm made its line 1 px taller until the italic face had come, in WebKit, on about
one load in five, so what follows moved up a pixel. The line's height is the upright's alone now. It was so on round 418 too (r318b 6: 3 of 20 there).

## In the code

`src/lib/core/cites-points.ts`: `fewPlaces`, `keepFewPlaces`, `roundedWhy`; every caller of `withRoundedPoints` and `asServed` follows. The
builder calls `keepFewPlaces` as it writes a page.

## Tests

`tests/unit/r419a-few-places.test.ts`; r180a holds what CITES pages did before, unchanged.

## Round 418, live

Live since 21:55 UTC (4:55 pm Eastern) on 26 December 2026: main f18fbc6c, version d3c007c2, live check 27 of 27 before and after the lists'
upload (read 2026-12-26-b653c4f0), corpus f79da452c274d323 unchanged. GitHub's strict pass had 18 jobs and no retry.
