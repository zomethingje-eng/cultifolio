# Round 427: seven words and rules after the outside review (27 December 2026)

The second half of round 426's findings, those that change what a page says of a figure or of a plant: the owner's choices of 27 December 2026 and the reviewer's reply 131, in its words. The two rounds went live together.

1. **Crossings of freezing.** CHELSA gives no figure for a cell the temperature never crosses freezing in, and the page gave the median of the cells that hold one as the whole range's. No line now where half the cells or more hold none (15,191 of the 31,414 pages that had it). Where fewer than half are blank (10,626),
   how many cells hold a figure and the median there. Two pages say crossings and no frost night: both can be true, and the page says the nights are read at one spot, by another source.
2. **A plant IUCN gives as Extinct in the Wild** is given no habitat climate, and the page says so beside IUCN's category: ten pages, 19 others having had none. The species file says only that its records are not read as wild ones; the index, the lists and the CSV hold no climate and no reason. `--fill wild-extinct`, in the daily plan.
3. **Kew's words on a page whose points are rounded** leave out a place narrower than a province, marked "(…)", by the place rule of round 418 (`src/lib/core/kew-words.ts`): 961 of 17,305 such pages. The page, its data file, the head and the export are served by one function. The stored files are as they were.
   The typical spot's state or province stays (the owner, on the reviewer's advice): the map shows the point to about 10 km already.
4. **A food, by GRIN.** Where GRIN Taxonomy's line on the page names human food, a line over the climate says that some records may be of planted or escaped plants (1,035 pages). No source held marks long-grown garden plants, and /about/how says that.
5. **English names under an older name.** A page with none takes those GBIF holds under the page's own Kew name, or under a name Kew gives as the same type, at species rank, and says which. `scripts/older-names.ts` makes the list and asks; `--fill older-names`, in the daily plan. The names go up after this code.
6. **"Wet winters" in the tropics.** Where the wet months are the cooler ones and the coldest nights fall in a dry month, the page says "Rainy season", on average cooler than the dry months: 260 of 299 tropical pages. The rows, the filter and the CSV follow when the index is next written.
7. **The Red List on newer pages.** The day's new pages are matched to the read the site holds, by the same rule, in the daily plan (`redlist`). Nothing is asked of IUCN. 3,000 pages said it was not asked.
8. **"Black fellow"** joins the list of words that keep a name off the pages and out of the search (`src/lib/core/names-rule.ts`; the owner's decision of 27 December 2026), before the names of item 5 go up. GBIF holds one name with it.

The reviewer's item 3 in the first form, no state or province on a rounded page, was the owner's choice and was taken back by the owner the same day.
