# Round 416: the care groups by Kew's words, and the first plants sooner on a phone

26 December 2026. The reviewer's reply 113 (both parts; the owner's yes of the same day, with no group for the epiphytes listed as
temperate garden plants), Design's reply 26 and its hand-off on the rows above the plants. One round, one push, on top of round 415.

## The care groups (`src/lib/core/arch.ts`)

1. **A listing gives way.** A genus listed as tropical foliage keeps no species Kew calls a bulb, tuber, corm, caudex or succulent;
   "rhizomatous" alone counts for nothing, so the gingers and heliconias stay. A genus listed as temperate garden plants keeps no
   epiphyte. A species listed by its own name keeps its listing (Euphorbia leuconeura).
2. **Kew's words where the list has no answer**, for three groups alone: succulent; an orchid said to be an epiphyte or lithophyte;
   a bulb, tuber or caudex for a genus or family the list holds. A pseudobulb is no bulb. The genera under `none` stay in no group.
3. **The page says whose word it is:** "a bulb, tuber or caudex, by Kew's description".

No page is built again: the page works its group out from Kew's words it already holds, and the index step writes it for the lists.

Every page read before and after (73,367, on 26 December): 2,514 change.

| Before | After | Pages |
|---|---|---:|
| tropical foliage plant | bulb, tuber or caudex | 76 |
| tropical foliage plant | cactus or succulent | 8 |
| temperate garden plant | none | 26 |
| none | orchid | 1,613 |
| none | bulb, tuber or caudex | 587 |
| none | cactus or succulent | 204 |

No other page that had a group lost or changed it; 53,166 pages are in none (55,544 before). Against the reviewer's list of 2,520: nine
species stand on both under two names of theirs, and two Ceropegia change here that the list does not hold. Eight on the list do not change here: Euphorbia leuconeura, listed by its own name;
five orchids Kew calls a pseudobulbous geophyte, which are no bulbs; and Salvia lavanduloides and Rhodiola crenulata, a "geophyte"
with no store named.

## The rows above the plants, under 700 px (`BrowseView.svelte`)

Pin, Share, Download CSV and "Its columns and sources" stand under the results, above the pages; from 700 px where they were. They are
in the page twice and drawn once, by width alone, so nothing moves after the first drawing. Filters, the count and Tiles / List / Map
are one row: a count of 1,000 or more is its number alone, and a filtered one says of how many ("312 of 1,788"), the total of the one
region, genus or family the address names, or of the reference; it names none where the address names two.
What a pinned view gained or lost, opened from the button under the plants, opens under that button.

## A misspelt place (`where-live.ts`)

Go keeps the word in the box and shows the names a typing error away, of countries too, as rows to press. The site opens none itself.

## Tests

r416a (unit), r416b (browser); r415a and r415b hold the near spellings; r87c reads the links that are drawn.

## Live

Since 17:54 UTC on 26 December 2026 (12:54 pm Eastern): main 82d33c8a, version e29d5141-3d1e-4fcf-ac65-3eee4b917f6a, live check 27 of 27. The lists and
filters since 18:23 UTC: corpus f79da452c274d323, 2,514 rows with another care group by the counts above, read field by field against the
index before, and no other field moved.
