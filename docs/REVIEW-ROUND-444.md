# Round 444: what the outside reviews of 29 December found in the plant data

29 December 2026. The reviewer's reply 144 (on entry 130) says yes to all five rules with the changes in part 6, which are built, and that no further reply is needed; the owner's yes was given on 29 December. Every rule is worked out as the page is served, from what the page or the index already holds: no page is built again, and no figure and no zone changes.

## 1. Outside Kew's words, the pages the rule let through

Round 439's rule lets a place stand up to 250 km outside the area drawn round "A to B", since the area is drawn from where the site's own pages have their spots and is often too narrow. All 432 pages between 100 and 250 km outside were read against Kew's words on 29 December. Nearly all are as they should be: the Caucasus north of its ridge, Central Asia, and countries between the two that Kew names. **26 pages are added by hand** (`FIRM` in `scripts/dev/r439-range-words.py`), each with its reason and the day it was read beside its name, and a page read by hand is no longer handed back to the drawn area:

- 21 of the 432, plainly in another part of the country than the part the words name: *Allium staticiforme, Allium tuberosum, Aphelandra crispata, Campanula herminii, Chionanthus pubescens, Cleome boliviensis, Collinsia heterophylla, Echinopsis pachanoi, Hedera colchica, Heliconia pastazae, Lagunaria patersonia, Macrozamia lucida, Mertensia viridis, Narcissus × compressus, Persea bernardii, Phacelia campanularia, Phyllostachys aurea, Pilea cadierei, Prestoea decurrens, Romulea clusiana, Sobralia powellii*.
- Four read by hand in round 439 as outside and then handed back, since one end of their words cannot be drawn: *Armoracia rusticana, Cynoglossum montanum, Habenaria pantlingiana, Utricularia alpina*.
- *Aspidistra elatior*, which no rule reaches.

**Why each named page was missed.** *Hedera colchica* ("N. Türkiye to W. Caucasus") was on round 439's hand list, and the 250 km gave it back: its spot is 152 km outside, on Türkiye's south coast. *Aspidistra elatior* ("S. Japan"): the rule asks for the opposite third of the country, and its spot is in the middle third. Kew writes "C. & S. Japan" or "SC. & S. Japan" on 454 pages here where a plant reaches central Japan, and "S. Japan" alone on 63. *Rhododendron luteum* ("Poland to Caucasus and Türkiye"): its spot is in Poland, which Kew names, so no drawing can find it (below).

The rule run on today's corpus also adds two pages (*Acacia ramiflora*, *Utricularia nephrophylla*), and drops *Roystonea princeps*, which is now held by hand. The file has 292 pages: 166 for the place, 150 for a tenth or more of the records, 24 for both. The controls stand: no note on *Galanthus woronowii, Hypericum calycinum, Brunnera macrophylla, Picea orientalis*; the note kept on *Antirrhinum majus, Juglans regia, Moringa oleifera, Mandragora officinarum, Roystonea princeps, Alyssum montanum*.

**Asked and refused: *Rhododendron luteum*.** Poland's environment inspectorate (siedliska.gios.gov.pl, wyniki/2023-2025/dla_roslin/Rozanecznik_zolty.pdf, found by a search and not fetched) knows one site there held to be natural, in the Sandomierz Basin; the page's spot is elsewhere in Poland. Kew's words do hold Poland, so the note's "lies outside it" would be untrue. It would have needed a sentence of its own with that source. The reviewer's answer is no: a sentence written for one page, from a report about one site, is a door that does not close. The page stays as it is.

## 2. A spot whose height is not the plant's usual one

`src/lib/ui/ref/spot-height.ts`, in "How cold it gets", outside its folds. Where the typical spot's cell stands more than 300 m outside the 10th to 90th percentile of the page's cells, with five cells or more: 310 pages, on 299 of which a cold is read there and the sentence is drawn (28 below, 271 above).

> The spot was chosen because its coldest month is close to the middle of the range's. Its height is not this plant's usual one: it stands at 1,900 m, and eight in ten of the grid cells read here lie between 500 m and 1,500 m.

No zone moves. Both figures stand on every such page already (the typical cell's elevation, and "Elevation across the range"), so a page whose points are rounded gives nothing finer than it did.

## 3. Plants of water

`src/lib/dossier/water-ground.ts`, over the rock line of "What it grows on". Kew's life form holds "hydro" on 336 pages. The sentence is for the 307 whose every form is of water: 21 more are given a life on land or in marsh too, seven are *Smilax*, climbers of the land that Kew's file gives a water form, and one lives in the water another plant holds. 102 of the 307 have a rock line, by the read of the lists of 21 December.

> By Kew's life form this is a plant of water. The map shows the rock of the land around that water, not what the plant grows in.

Kew's words do not tell a floating plant from a rooted one (*Lemna* and *Najas* are both "hydroannual"), nor does any other source held, so one sentence serves all and the rock line stays. *Ruppia maritima* keeps its climate and *Sarracenia purpurea* ("perennial") its rock. Water plants Kew files as "helophyte" (*Pistia*) are missed.

## 4. Houseplants

"Houseplants", "house plants" and "indoor plants", in either number, now lead to a list: the first row in the search box and on the results page, and a page, /houseplants, in the sitemap. The list is the species whose Wikipedia summary, as the dossiers hold it, has the words "houseplant", "house plant" or "indoor plant". All 148 matches were read by hand and 12 left out, each named with its reason in `scripts/dev/r444-houseplants.py`: seven said of another plant or of hybrids raised from it, and others such as "not often found or offered as a houseplant". **136 are listed**, the most seen in cultivation first, with whose word it is and the days read. A match no one has read stops the script, by its name. **Read the list again whenever Wikipedia's text is read again**: run the script, read the new sentences by eye, and publish the file it writes. The days on the page are the summaries' own, held in that file, so they move with the list. The list is a file only the server reads (`src/lib/browse/houseplants.json`), so no page's download grows. It does not grow by itself with the daily run.

The comment in `starters.ts` that no source says the word is corrected.

## 5. Far more often seen planted than wild

`src/lib/dossier/grown-note.ts`. The first proposal was 1,000 or more observations marked cultivated on iNaturalist and over five times `open`: 1,034 pages. But `open` counts openly licensed records, not wild spots, and a page reads at most 2,000 of a plant's records, so the saguaro (30,093 in cultivation; 1,585 spots) was among them although GBIF holds about 51,500 wild records of it. The rule built sets the count beside an estimate of the published records inside the native range: GBIF's total by the share of the records read that lay in range, or every record in range where all were read. Where the total is not held and the read may have been cut short, nothing is said. **396 pages meet it.** 21 have the range note and 34 the food note already, which stay; 341 gain the sentence, in the same place:

> iNaturalist holds 31,762 observations of this plant marked as cultivated (counted 17 October 2026). Planted ones not marked so may be among the spots here.

30 taken at random were read, then the names and counts of all 341: every one is a plant of gardens, streets, houses or kitchens. As with the food note, such a page says "spots" and not "wild spots". *Brunnera macrophylla* and *Hypericum calycinum*, controls of part 1, have this note, which is not of the range.

It stands over the year's chart, where the other two do, with its rule linked, and not in the line "How we know" as first proposed. How it is made (`#food`) said that no source held marks long-grown garden plants; it now gives the rule.

## 6. What the reviewer's reply 144 changed

- **Height.** The range is the 10th to 90th percentile of the page's cells, so the sentence now ends "eight in ten of the grid cells read here lie between".
- **No soil temperature on the 307 pages of a plant of water.** It is read as the temperature at the roots, and these are under water or hang in it. 183 of the 307 had one, by the read of 21 December. Its line in "Lists asked for this page" says "not shown: a plant of water; the temperatures held are of soil on land". The soil temperature stands nowhere but on the species page and in that list: not in the sheet of figures, Compare, a plant's own page or a file one downloads. A page the source had no entry for still says so. Nothing is done to the seagrasses' pages, which have neither climate nor soil already.
- **Light, on the same 307.** The sheet says "It does not count shade from other plants or rocks, or the water over it."
- **The short link beside the hardiness zone.** The 341 pages of part 5 had it already, since it goes with the note: "Some spots may be of planted ones". It now has a test.
- The hand list, the houseplants' day and *Rhododendron luteum*: above.

## 7. Looked at in a browser

The built site was served on this PC with 14 pages of the real corpus, its search and list files, and the lists' read of 21 December, and read at 390 and 1280 px: /houseplants, *Lemna minor* (water), *Trachycarpus fortunei* (height, and planted), *Aspidistra elatior* (range), and as text *Ruppia maritima, Nymphaea alba, Syringa vulgaris, Hedera colchica, Rhododendron luteum, Acer saccharinum, Carnegiea gigantea*. Each sentence stands where it should, and nothing runs off the page's side. Two things were wrong and are mended:

- On a plant of water the closed section "What it grows on", and the page's own index beside it, still said "unconsolidated, undifferentiated under 18 of 40 places" with no word of the water. Where the water sentence stands they now name no rock; the lines inside are as they were.
- /houseplants: the foot said "Grown:" of a column headed "Seen in cultivation"; it has the column's words now. On a phone a name on one line stood far above its common name; they now stand together.

Both were looked at again on the build with them. The results page for "houseplants" shows its row; its species rows were not seen, since the local copy held no photograph files for the search.

## Tests

r444a-notices, r444a-page and r444a-houseplants: 13 tests. With the changed files put back as they were on 5c912c67 the five that read them failed, and the other eight read modules, a page and lists that did not exist there. r427e's line on How it is made has the new words. r444b-reply-144: four tests for part 6; with the first commit's files put back three failed, and the fourth, on the short link beside the zone, passed, since the link was there. The whole unit suite passes (12,392), the type check has no error, and the site builds within every page's limit: How it is made 745 bytes free, the species page 2,792, the front page 947. No browser test was run: no fixture page holds a plant of water, a spot at another height or a listed houseplant.
`scripts/dev/r444-counts.ts` makes the counts above by the site's own functions.

**Live** on 30 December 2026, 02:33 UTC (29 December, 9:33 pm Eastern), rounds 442 and 444 together: main 7c465cb3, version f43f7a92-c3e4-4646-9dc7-4b26f6b5d5e8, live check 27 of 27. GitHub's full check passed on the first run, nothing on a retry. The reviewer read both live (entry 131): they stand, with one mend, in round 443.
