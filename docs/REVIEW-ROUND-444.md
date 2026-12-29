# Round 444: what the outside reviews of 29 December found in the plant data

29 December 2026. Built, not live: it goes up after the reviewer's answer to entry 130 (the owner's yes was given on 29 December). Every rule is worked out as the page is served, from what the page or the index already holds: no page is built again, and no figure and no zone changes.

## 1. Outside Kew's words, the pages the rule let through

Round 439's rule lets a place stand up to 250 km outside the area drawn round "A to B", since the area is drawn from where the site's own pages have their spots and is often too narrow. All 432 pages between 100 and 250 km outside were read against Kew's words on 29 December. Nearly all are as they should be: the Caucasus north of its ridge, Central Asia, and countries between the two that Kew names. **26 pages are added by hand** (`FIRM` in `scripts/dev/r439-range-words.py`), and a page read by hand is no longer handed back to the drawn area:

- 21 of the 432, plainly in another part of the country than the part the words name: *Allium staticiforme, Allium tuberosum, Aphelandra crispata, Campanula herminii, Chionanthus pubescens, Cleome boliviensis, Collinsia heterophylla, Echinopsis pachanoi, Hedera colchica, Heliconia pastazae, Lagunaria patersonia, Macrozamia lucida, Mertensia viridis, Narcissus × compressus, Persea bernardii, Phacelia campanularia, Phyllostachys aurea, Pilea cadierei, Prestoea decurrens, Romulea clusiana, Sobralia powellii*.
- Four read by hand in round 439 as outside and then handed back, since one end of their words cannot be drawn: *Armoracia rusticana, Cynoglossum montanum, Habenaria pantlingiana, Utricularia alpina*.
- *Aspidistra elatior*, which no rule reaches.

**Why each named page was missed.** *Hedera colchica* ("N. Türkiye to W. Caucasus") was on round 439's hand list, and the 250 km gave it back: its spot is 152 km outside, on Türkiye's south coast. *Aspidistra elatior* ("S. Japan"): the rule asks for the opposite third of the country, and its spot is in the middle third. Kew writes "C. & S. Japan" or "SC. & S. Japan" on 454 pages here where a plant reaches central Japan, and "S. Japan" alone on 63. *Rhododendron luteum* ("Poland to Caucasus and Türkiye"): its spot is in Poland, which Kew names, so no drawing can find it (below).

The rule run on today's corpus also adds two pages (*Acacia ramiflora*, *Utricularia nephrophylla*), and drops *Roystonea princeps*, which is now held by hand. The file has 292 pages: 166 for the place, 150 for a tenth or more of the records, 24 for both. The controls stand: no note on *Galanthus woronowii, Hypericum calycinum, Brunnera macrophylla, Picea orientalis*; the note kept on *Antirrhinum majus, Juglans regia, Moringa oleifera, Mandragora officinarum, Roystonea princeps, Alyssum montanum*.

**Proposed and not built: *Rhododendron luteum*.** Poland's environment inspectorate (siedliska.gios.gov.pl, wyniki/2023-2025/dla_roslin/Rozanecznik_zolty.pdf, found by a search and not fetched) knows one site there held to be natural, in the Sandomierz Basin; the page's spot is elsewhere in Poland. Kew's words do hold Poland, so the note's "lies outside it" would be untrue. It needs a sentence of its own with that source.

## 2. A spot whose height is not the plant's usual one

`src/lib/ui/ref/spot-height.ts`, in "How cold it gets", outside its folds. Where the typical spot's cell stands more than 300 m outside the 10th to 90th percentile of the page's cells, with five cells or more: 310 pages, on 299 of which a cold is read there and the sentence is drawn (28 below, 271 above).

> The spot was chosen because its coldest month is close to the middle of the range's. Its height is not this plant's usual one: it stands at 1,900 m, and most of the spots read here lie between 500 m and 1,500 m.

No zone moves. Both figures stand on every such page already (the typical cell's elevation, and "Elevation across the range"), so a page whose points are rounded gives nothing finer than it did.

## 3. Plants of water

`src/lib/dossier/water-ground.ts`, over the rock line of "What it grows on". Kew's life form holds "hydro" on 336 pages. The sentence is for the 307 whose every form is of water: 21 more are given a life on land or in marsh too, seven are *Smilax*, climbers of the land that Kew's file gives a water form, and one lives in the water another plant holds. 102 of the 307 have a rock line, by the read of the lists of 21 December.

> By Kew's life form this is a plant of water. The map shows the rock of the land around that water, not what the plant grows in.

Kew's words do not tell a floating plant from a rooted one (*Lemna* and *Najas* are both "hydroannual"), nor does any other source held, so one sentence serves all and the rock line stays. *Ruppia maritima* keeps its climate and *Sarracenia purpurea* ("perennial") its rock. Water plants Kew files as "helophyte" (*Pistia*) are missed.

## 4. Houseplants

"Houseplants", "house plants" and "indoor plants", in either number, now lead to a list: the first row in the search box and on the results page, and a page, /houseplants, in the sitemap. The list is the species whose Wikipedia summary, as the dossiers hold it, has the words "houseplant", "house plant" or "indoor plant". All 148 matches were read by hand and 12 left out, each named with its reason in `scripts/dev/r444-houseplants.py`: seven said of another plant or of hybrids raised from it, and others such as "not often found or offered as a houseplant". **136 are listed**, the most seen in cultivation first, with whose word it is and the days read. A new match stops the script until it is read. The list is a file only the server reads (`src/lib/browse/houseplants.json`), so no page's download grows. It does not grow by itself with the daily run.

The comment in `starters.ts` that no source says the word is corrected.

## 5. Far more often seen planted than wild

`src/lib/dossier/grown-note.ts`. The first proposal was 1,000 or more observations marked cultivated on iNaturalist and over five times `open`: 1,034 pages. But `open` counts openly licensed records, not wild spots, and a page reads at most 2,000 of a plant's records, so the saguaro (30,093 in cultivation; 1,585 spots) was among them although GBIF holds about 51,500 wild records of it. The rule built sets the count beside an estimate of the published records inside the native range: GBIF's total by the share of the records read that lay in range, or every record in range where all were read. Where the total is not held and the read may have been cut short, nothing is said. **396 pages meet it.** 21 have the range note and 34 the food note already, which stay; 341 gain the sentence, in the same place:

> iNaturalist holds 31,762 observations of this plant marked as cultivated (counted 17 October 2026). Planted ones not marked so may be among the spots here.

30 taken at random were read, then the names and counts of all 341: every one is a plant of gardens, streets, houses or kitchens. As with the food note, such a page says "spots" and not "wild spots". *Brunnera macrophylla* and *Hypericum calycinum*, controls of part 1, have this note, which is not of the range.

It stands over the year's chart, where the other two do, with its rule linked, and not in the line "How we know" as first proposed. How it is made (`#food`) said that no source held marks long-grown garden plants; it now gives the rule.

## Tests

r444a-notices, r444a-page and r444a-houseplants: 13 tests. With the changed files put back as they were on 5c912c67 the five that read them failed, and the other eight read modules, a page and lists that did not exist there. r427e's line on How it is made has the new words. The whole unit suite was run once (12,386 passed; r427e and r74 failed on the words, both mended and passed since), the type check has no error, and the site builds within every page's limit: How it is made 751 bytes free, the species page 2,825. No browser test was run, and /houseplants has not been looked at in a browser with the real corpus.
`scripts/dev/r444-counts.ts` makes the counts above by the site's own functions.
