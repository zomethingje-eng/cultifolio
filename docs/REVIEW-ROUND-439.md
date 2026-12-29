# Round 439: an outside test of 28 December, and what it found right

29 December 2026. The owner's yes to the points confirmed. Not live.

## This round

1. **Two lead photographs, by hand.** Pelargonium zonale led with a planted one that looks like the garden hybrid, Aloidendron dichotomum with a young planted tree that shows neither trunk nor crown. Each now leads with a wild one (`corrections/hand-list.json`). Design's reply 35 agrees a wild photograph should lead, by a rule that waits on a sample read by the owner.
2. **"Mountain Ash"** is held back from the first names of Tetracentron sinense. Two of its sources give it; it is the usual name of other trees. It stays in the full list and in the search.
3. **The names rule** holds "black boy", an old name of the grass trees, and "black gin", which headed Kingia australis from GRIN: that page is headed Bullanock (the reviewer's reply 140; "gin" alone is not held). And a name on the list is taken out of a quotation: "[…]" in its place, and the credit says "a common name removed". 14 species' pages and 3 genera's gave one. The corpus file's quotations are read by the same rule.
4. **An older genus typed.** "notocactus" listed Parodia with a label on each row and nothing on the genus. The box and the results page now say "These plants have older names in Notocactus; Kew places them in Parodia.", on the page with the genus linked. It is said of the rows shown, and only where every one of them has a name in that genus and none is in it now. It never says the genus is retired: a genus Kew accepts may have no species here yet. Where one of the names is GBIF's own today, "older" is not said.

**Not changed.** The chromosome count of Lycoris radiata: the source gives one. "Desert or dry shrubland" is not used as a check of rain: Kew's file gives it to rainforest trees too.

**Before the deploy:** `scripts/img-lead.ts` makes the large copies of the two new leads, or the pages ask for files that are not there.

**Tests:** r439a, r439b (their heads say what failed on b5c61666).
