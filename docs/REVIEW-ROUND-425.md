# Round 425: one cold figure on every tile, and four smaller things (27 December 2026)

From the fourth outside reviews, on the owner's yes, in the words of the reviewer's replies 128 and 129 and Design's replies 30 and 31. Rounds 422 to 424 went first.

## Rounds 422 to 424, as deployed

Live since 14:15 UTC (9:15 am Eastern) on 27 December 2026: main cfe80aa6, version 053c84f5, live check 27 of 27, corpus ab801598e92cea5b unchanged. GitHub's strict pass had 18 jobs and no retry.

## This round

1. **One cold figure.** A browse tile, a list's row on a phone and a related species' tile led with the record low where a page had one and with the coldest month's nights where it had not: two kinds of cold side by
   side. Each now says "3.3 °C · coldest month's nights, average", which every page with a habitat climate has, and on the line under it "−2.6 °C · record low", always, or "no record low on this page". The figure stands
   before its label so that the numbers line up from tile to tile (Design's reply 31). In the index of 27 December 56,369 species have the nights, 53,190 of them a record low too, and 3,179 the nights alone. "reads warm" is off
   those 3,179, since the mark is of the weather cell the record low is read in. "from 3 records" is on both. The orders are "coldest month's nights, coldest first" and "record low, coldest first"; a saved link by either sorts
   as it did. A related species' tile says the nights once the index has been written again.
   **A search row**, for finding a plant, gives one cold figure, the record low, and the rain; where the page has no record low, the rain alone. The average is not put in its place: an average alone would read as a plant that
   meets nothing colder. The season's words left the row (the reviewer's reply 129, the owner's yes).
2. **The flora's words** on where a South African plant grows moved, whole, from "Where it grows wild" to directly under "Habitat in brief", outside its "more". Moved, not copied. The flowering time stays under the counted
   months. No line is picked for a word in it.
3. **Light.** The sheet begins "Light over open ground where it grows wild. It does not count shade from other plants or rocks.", and the bar's sentence says "under open sky" at both ends. /about/how says the terrain is
   counted on a grid of about 1 km and nothing smaller.
4. **"Plant groups"** for "Care groups", which promised what the site does not give. The address stays /group. The CSV's column `care_group` keeps its name, and /about/formats says what it holds.
5. **A lost plant.** Where a report is of one, the newest such report is among the card's three lines on the species page, and the reports page says so.
6. **/about/privacy** says that a place of two letters, too, goes to the server when Go is pressed ("ca", "oh"), as it does (the reviewer's reply 130).

"no yearly lows on this page" stays in one row of the front page's comparison, the average coldest night of the year: a page can lack that average and have a record low, so the other words would be untrue there.

Tests: `tests/unit/r425a-one-cold.test.ts` and `tests/e2e/r425b-one-cold.spec.ts`; on the code before, every one fails.

Live since 15:23 UTC (10:23 am Eastern) on 27 December 2026: main ba8b8312, version 2cc35459, live check 27 of 27, corpus ab801598e92cea5b unchanged. GitHub's strict pass had 18 jobs and no retry.
