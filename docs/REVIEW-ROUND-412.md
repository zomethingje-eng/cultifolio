# Round 412: what two outside reviews of 25 December 2026 still found on the reference's pages (26 December 2026)

Two reviewers read the live site on round 409 again. This round takes the points on the reference: lists, Compare, search, the words. Each was looked up in the code first.

## Lists

- **A list of one region names it on its tiles.** A tile named the first origins of the species, so on Colombia's page a tile said "Myanmar, Florida, +28". `whereOf` now puts the regions the list is of first: "Colombia, +29".
- **The order by record low** says what it is: "These are plants native to Angola, in the order of a low read anywhere in their range: at one typical spot, which can be outside Angola." Each row in that order names where: "low −3.8 °C, read in Ontario, Canada". The dossier holds it (`climate.place`); the index did not. The builder writes it as `spot`, and the browse table as `spots` and `spot`. **The live index has no such field, so nothing is said until an index step runs.** Of 3,097 pages with a low read as a sample, 3,095 have a place, 30 bytes an entry with its name: about 1.6 MB on an index.json of 64.2 MB.
- **Rain** is said as rain on a tile and a search row ("52.8 in of rain a year").
- **A family's plants** stand above the reader's own collection, as a genus's and a region's do since round 407. **A region's TDWG code** is at the foot, by its sources. **"Yours · 1"** stands beside a genus's count on the device that holds the plants; the server's page has no such words, and the room is kept from the first paint.
- **Share link** on a list that is one genus, family or region gives that page's own address, which opens without the check a filtered address asks for.

## Figures and words

- **"Reads warm"** was missing on seven printed lows. The first sentence of the brief gives the average coldest night, and only the record after it was marked; a phone shows no more than that sentence. The others: the front page's plant, its heading, the first door, the seasons sheet's cold row, a plant page's six, and the species page's note on its extremes. All now ask `lowNote`.
- **"Under 120 mm"** beside "78 mm" read as a second amount. Round 405 changed one place. The rest (the seasons sheet, the front page's plant, the rain figure's working, the offer of months, Compare) now say a rainy season is named only from 120 mm.
- **Compare**: "from 7 records" stands under each figure of a species read from fewer than 12. When months are moved, the habitat's own stands beside: "January (July there)". With one plant, on a phone, the search box lay over the line on whose months (rounds 407 to 411): it stands clear.
- **Who writes the words** is told in one visit on the front page and on About: plant descriptions quote named sources, the site's own sentences are fixed wording around figures, and Claude helped build the site. Checked against /about/how#written. The owner's own paragraph on About is as he wrote it.
- **Light**: the comparison gives both figures, then how far apart they are. "23.8 less than the open sky" read as something to correct. It adds that shade in the wild is not known and that one reading can miss changes through the day. The light's sheet links to it.
- **/changes**: every month folded. The import check links to Import, which does it.

## Search

- "Welwitscha mirablis" printed a half-corrected "Welwitschia mirablis". It prints the name it found.
- **A name several species share** (`everydayLevel`). Read on all 4,686 names of two words or more that two species or more show whole. A name now opens none of them by Enter, and they stand together, in three cases:
  1. the first's page is not headed by the name, another's is, and the first has under 3,000 observations marked cultivated and under 10 times the other's;
  2. another holds it as high in its list, with more than half the first's count;
  3. the first is under 3,000 and does not head its page with it, and the headlines of three species of one other genus end with it.
  - 612 of the 4,686 change, among them curry plant, easter lily, mother of millions, bird's nest fern, Japanese rose and lily of the Nile. Rose of Sharon, umbrella plant, money tree, snakeplant, jade plant, ponytail palm and Christmas cactus open as before.
  - A floor of 5,000 with no ratio was tried first: 1,192 names, and it stopped "ponytail palm" and "neem tree", whose plant is plain.
- **"Air plant"** is the third case. Kalanchoe pinnata holds it as its second name (2,768); it also ends the headlines "Giant Airplant", "Upright airplant" and "Fuzzy air plant", all Tillandsia. The four stand together, and Enter opens the list. "Butterfly pea" would have been caught too, though Clitoria ternatea has 2,788 against 10, so the other genus must have at least one in 20.
- **"Pathos"** is read as "Pothos", and now leads with the houseplant as "pothos" does. Enter opens the list.
- **On a phone** the search sheet's list has a lower edge, in ink: the page goes on under it.
- **Left: two identical old names told apart by weather alone** (Dendrobium aggregatum). The index holds an older name without its author, and authors only for a name that is another page's own (`homBy`). Showing them needs a new field for every older name.

## Back

Back from Settings to a species page landed lower each time: 1658, 2568, 3478 px in a run of three. The page's late parts are drawn after the router has put it back, and the browser's scroll anchoring moves the reader by the height of each part drawn above what is in view: 910 px for the year panel. The page is now held where it was left while they come (`hold-scroll.ts`), and lets go at the reader's first touch, wheel, key or scroll, and after three seconds. The place is kept in the page's own snapshot, which /about/privacy already names.

## Left

- The rule itself, "under 120 mm", where /about/how states it; and three places in the tracker (Today's plant, a plant's page, Today), which other rounds hold.
- The older names' authors, above.

## Tests

`tests/unit/r412a-browse.test.ts`, `r412b-words.test.ts`, `r412d-search.test.ts`; `tests/e2e/r412b-pages.spec.ts`, `r412c-back.spec.ts`. The shared names were read with `scripts/dev/r412-shared-names.ts`. Changed for the new words: r405d-pages (every month folded), r379e, r359-set-beside, smoke-1, r371c; r355b 8, sheet, r359a, r380a, r407a.

## The index step this round needs

`dossier --index`, then review, `img`, upload and live check, as round 374's index plan. The index gains `spot`; its line says how many have it. No page is rebuilt.

## For /changes

The entry of round 412 in `src/lib/changes/rounds.ts`.

Live since 08:17 UTC on 26 December 2026 (3:17 am Eastern), rounds 410 to 412 together: main 786dfb04, version 917c23a0-a006-4e4e-8f06-07efe1baf96a, live check 27 of 27, corpus unchanged.
