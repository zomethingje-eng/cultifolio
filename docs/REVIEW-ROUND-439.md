# Round 439: an outside test of 28 December, and what it found right

29 December 2026. The owner's yes to the points confirmed, and to rounds 438 and 439 going live together.

## This round

1. **Six lead photographs, by hand.** Pelargonium zonale led with a planted one that looks like the garden hybrid, Aloidendron dichotomum with a young planted tree that shows neither trunk nor crown. Each now leads with a wild one (`corrections/hand-list.json`). Design's reply 35 agrees a wild photograph should lead, by a rule that waits on a sample read by the owner. Four more came from reading the 138 pages of ten genera with garden hybrids by eye (Begonia, Camellia, Clematis, Echeveria, Fuchsia, Hippeastrum, Paeonia, Pelargonium, Rhododendron, Rosa) for a lead that looks like another plant, and nothing wider: Hippeastrum reginae, Rhododendron ponticum, R. thomsonii and Paeonia officinalis. Two doubtful ones were left: Pelargonium cucullatum and Rhododendron indicum.
2. **"Mountain Ash"** is held back from the first names of Tetracentron sinense. Two of its sources give it; it is the usual name of other trees. It stays in the full list and in the search.
3. **The names rule** holds "black boy", an old name of the grass trees, and "black gin", which headed Kingia australis from GRIN: that page is headed Bullanock (the reviewer's reply 140; "gin" alone is not held). And a name on the list is taken out of a quotation: "[…]" in its place, and the credit says "a common name removed". 14 species' pages and 3 genera's gave one. The corpus file's quotations are read by the same rule.
4. **An older genus typed.** "notocactus" listed Parodia with a label on each row and nothing on the genus. The box and the results page now say "These plants have older names in Notocactus; Kew places them in Parodia.", on the page with the genus linked. It is said of the rows shown, and only where every one of them has a name in that genus and none is in it now. It never says the genus is retired: a genus Kew accepts may have no species here yet. Where one of the names is GBIF's own today, "older" is not said.

5. **Records outside Kew's words for the range** (the reviewer's replies 140 and 141). The snapdragon's hardiness was read in Normandy, and Kew gives it as "N. Spain to SC. & E. France". Where a page's place, or a tenth or more of its records, lies outside Kew's words, the climate now says so, in the food caution's place, with a link beside the zone. 264 pages: 138 for the place, 149 for the records, 23 for both. The rule is in `scripts/dev/r439-range-words.py`: compass words, provinces in brackets (100 km), "A to B" as all the area between (250 km), 22 phrases read by hand. No figure is changed. An entry whose words, place or records have moved since says nothing (`src/lib/dossier/range-words.ts`).
6. **Rain in the high Andes**, on How it is made: five of NOAA's gauges above 3,400 m read half to two thirds of CHELSA's rain (El Alto 659 mm against 1,014, Potosí 386 and 644, Oruro 408 and 812, the centre of La Paz 557 and 1,013, La Quiaca 356 and 550; GHCN-Monthly v4, 15 years or more behind each month of 1981 to 2010). No page is marked: they are four places, and the bar in northern Chile is twice. With eight places above 3,400 m, all 1.5 or more, the pages would be, and the same bar taken to Chile. The page's own words were shortened to make room.

**Not built.** Leading with a wild photograph wherever a page has five: a sample of 60 pages was worse on about a third (Design's reply 36).

**Not changed.** The chromosome count of Lycoris radiata: the source gives one. "Desert or dry shrubland" is not used as a check of rain: Kew's file gives it to rainforest trees too.

**Before the deploy:** `scripts/img-lead.ts` makes the large copies of the six new leads, or the pages ask for files that are not there.

**Tests:** r439a, r439b, r439c (their heads say what failed before).
