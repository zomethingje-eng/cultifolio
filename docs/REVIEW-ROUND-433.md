# Round 433: lists, search words and rounded places after an outside review (27 December 2026)

Six findings of an outside review, each read in the code and seen before it was changed. All six held.

1. **A tile on a phone was too tall.** It said "climate known" over the very figures and gave the cold in three lines. The cold is one line of words now, "59.0 °F average, 53.1 °F record low", and what the first figure is stands once over the list: "Average: of the coldest month's nights."
   A reader who hears the page is told both labels whole on every tile. "climate known" is left out only where the tile has figures; every other state keeps its words. "Reads warm" stays by the record low, few wild spots by both. At 390 px, with the same photograph and words, a tile is 316 px high where it was 374.
   The same on a list's rows on a phone. The search's rows are as they were, and so are the tiles at the foot of a species page, which give the record low alone.
2. **"Yours" on a list of more than one page** kept only what the page of results held, and Next led to an empty page. It shows every species of the list the grower grows, A to Z, worked out in the browser from what the lens had read already, and the pager says "2 of 59 · yours" with no link. The order and the jumps, which are the server's, stand aside meanwhile.
   Found beside it: a link from one region's page to another kept the first region's lens. It is read again, and "Yours" is let go.
3. **One everyday word that is a genus's own.** "roses" gave one rose, then a desert rose, a Lenten rose and a moss rose. The genus's most recorded species in cultivation come next now, five at most, after the first hit and those under it named by the word and nothing more. None goes before a plant recorded more than ten times as often in the first eight, so "lily" gives two more lilies and still the peace lily and the calla. A genus counts as the word's by the answer's own headlines, so the index and the key files agree (`GENUS_OF_WORD` in `src/lib/core/search.ts`).
   Read before and after over the live index with 892 words that end English names, the everyday ones and their plurals among them: the first answer is the same for every one; the first eight changed for 260, in 180 of them by order alone. Every change of which plants are shown was read, and every change of order that put a plant under one recorded a third as often. Nor does it go before a more recorded plant of the first hit's own genus ("box" stays Buxus, "rue" stays Ruta). "spidr plant", "peace lilly", "snakeplant" and "lilac" answer as they did.
4. **/changes** gives the newest five rounds a line each, after what a reader may have to check. Every month is still closed on arrival.
5. **The front page's plant** says "78 mm of rain in an average year, too little for the site to name a rainy season." The 120 mm of the rule stands by the rain figure, in the reader's units: "A rainy season is named from 120 mm". The species page's own sentence says it plainly already and is as it was.
6. **A third reason to round a plant's places** (the owner's yes): a published source says it is taken from the wild. The list is `corrections/wild-theft.json`, empty in this round, each entry with its source; `src/lib/server/wild-theft.ts` checks an entry and gives the site the keys alone. Such a page is rounded wherever the other two reasons round, and says one reason, the first that applies: CITES, few wild places, taken from the wild.
   The list stands under `$lib/server`, so a page's script that came to import it stops the build. The words a page says moved to `src/lib/core/rounded-words.ts` for that. /about/how and /about/formats say the rule.

The answers to words so common that the build keeps them ready, and the plant sheets My plants reads, are written by the index step: items 3 and 6 reach those at the next one.

Tests: `r433a` to `r433d` and `r433f` (unit), `r433e` (browser), each seen to fail on the code before. Changed because the words they hold were meant to change: `r425b` 1 (two lines of cold, now one), `r371a` 5 (the front plant's sentence), `r412a` 2 (where a low was read, shown and heard), `r419a` (the two about pages' words), `r74-growers` (the file a sentence stands in).

## The method page, lighter

The five rounds joined put /about/how 43 bytes over what its first download may weigh. What draws its table of coverage (and the sentence on /about) now loads with the counts themselves, since nothing of it can be shown before they answer; the words said meanwhile are the same.

## The reviewer's reply 135 and the owner's yes

The list of plants taken from the wild has 39 entries. Ten of the eleven proposed: one whose leaves alone are picked was left out. Three more that a page already cited names as threatened by illegal trade. And every *Dudleya* that Kew gives as native to California, 27 species, one of them with a source of its own: the state made a law for the whole genus in 2021. The law's own text refuses automated reading, so its source here is the State Senate's analysis of the bill, which says which plants the law covers and why.

A page names who says so and gives no link, since some of these articles say where the plants were taken; the links stand in `corrections/wild-theft.json`. No quotation there names a place. /about/how says that the list is short and that a plant missing from it is not thereby safe.

Four sentences changed on the reviewer's word: "59.0 °F average, 53.1 °F record low" on a tile, with "Average: of the coldest month's nights." over the list (two lines on a phone's tile, broken between the figures: 335 px high where it was 374, and 316 with the shorter words); "how shaded it stands in the wild is not known here"; "bought" and no more, since a price can be for a seed or a bulb; "Some wild spots may be of planted ones" beside the zone.

Live since 28 December 2026, 05:57 UTC, with rounds 429 to 432: ece5ca4c, version fa7f2ab7, live check 27 of 27, corpus ab801598 unchanged.
