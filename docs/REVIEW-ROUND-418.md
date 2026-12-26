# Round 418: where South African plants grow and when they flower, in published works' own words

26 December 2026. The owner's yes, on the terms of the reviewer's replies 117, 118 and 119. No page is built again: the two are list
sources, joined to a page when it is served.

## The source

The e-Flora of South Africa, SANBI, v1.42 of 26 July 2023, CC BY 4.0 (15,561,518 bytes, sha256 157fe16c...). It gathers descriptions from
published works, each text with its own citation. **Only a text whose own citation is marked [CC BY] is read.** One marked so and also
"All rights reserved" or "Copyright held by" is not.

## The rules

1. **One habitat text a page, by what the work covers**: southern Africa, South Africa or a revision of the plant's group first; then a
   flora of one region; then any other paper. Within each, the newest. The row's head names the area, from a fixed table; where a
   work's area is not settled the head is "By the e-Flora of South Africa".
2. **A text that names anywhere narrower than a region is not shown, on any page.** Some said where the last plants of a rare species
   stand. The rule reads names, features named after towns, farms, a distance or a bearing from anywhere but the sea, grid squares and
   coordinates. A vegetation type, a region as wide as a province and a count of sites are not such words. The plant's next text is taken.
3. **A page with no text says one thing whatever the reason**: "No text shown: none is given, or it is left out by our rules." The build
   writes no list of what was left out.
4. **The words are the work's own.** Past 300 characters the first whole sentences stand and the rest opens in place, as the citation
   does. No figure in a text is read into a row of the page. A text that says only an
   altitude, "Uncertain" or how widespread the plant is, or that tells one plant from another, is not taken.
5. **A flowering time** stands only where fewer than ten flowering observations are counted, says "southern hemisphere", and is never added
   to the months counted. Two works that share no month are both shown.

## Counted (the full build, 73,372 pages, the ground read of 21 December)

Habitat: taken 6,215, no text 1,349, name not matched 89, outside South Africa 65,719. Flowering: 2,475 pages hold a time; it is drawn on
the 1,135 that count fewer than ten observations (515 of them count none). Three pages show two times. 47 habitat texts fold.
The longest habitat row is 1,661 bytes and the longest flowering row 733; the row's ceiling for the habitat text is 1,750.

Before the build two checks were read whole: every chosen text on a page whose positions are rounded, and 50 pages drawn at random. The rule
in 2 is what they led to. It was then tried on the 6,256 texts first chosen: it left out 199, among them all but one of the 116 that
reading had marked; the one says only that the plant grows on one rocky hillside, and names none.

Against the read that was live (21 December), page by page: 73,370 pages are the same but for the two new sources. Two gain "Russia" beside Crimea
in GloNAF's row. The row leaves out a country as a whole where one of its regions is on it, and since round 417 Crimea is in no country's list.

## In the code

`scripts/lists/eflora.ts` (the reader and the rules), `src/lib/dossier/eflora-areas.ts` (the areas' heads), `list-cards-eflora.ts` (the
two cards). `lists.ts`: a ninth spot, `flower`, under the flowering chart; a row may carry its `work` and fold after whole `sentences`; a card may
say its own words where it holds nothing. The footer counts the two cards as one source: 32.

## Tests

`tests/unit/r418a-eflora.test.ts` (the rules, on made-up texts), `tests/e2e/r418b-eflora-rows.spec.ts` (the rows on served pages). The fixture
gains one made-up card, `test-flora`. Raised by one or two cards, or by the ninth spot: r291a, r291b, r291c, r297a, r297b, r297c, r297d,
r305a, r315a, r333a, r346a, r87p.

## Round 417, live

Live since 20:25 UTC (3:25 pm Eastern) on 26 December 2026: main 207e767a, version 5a11f680, live check 27 of 27, corpus f79da452c274d323 unchanged.
GitHub's strict pass had 18 jobs and no retry. Read on the site: the page is white in the light theme; Russia, Ukraine, Morocco, China, Jordan,
Moldova, Indonesia, Papua New Guinea, Pakistan, Spain, Italy, the United Kingdom, Lebanon, Krym and Western Sahara each say what reply 116 agreed.
