# Round 395: the species page says what its figures rest on (24 December 2026)

From section 4 of the list made of three outside reviews (24 December 2026): items 1, 3 to 10, 12, 13, 15, 17, and the species parts of 18 and 19.

## No zone from fewer than 12 records (the owner's decision D229)

- **Why.** Round 82 marked such climates and never hid a figure. A zone reads as a verdict on the plant, and three records can stand at one edge of where it grows.
- **Now** a climate from fewer than 12 records shows no USDA zone and no RHS band: not under the name, in "How cold it gets", in the page's text, its description or its structured data. "3 records: too few for a zone" stands there. Every temperature stays.
- **How.** One number, `FEW_RECORDS` in `few-records.ts`. `withoutUnfoundedZone` leaves the stored zone out as a page is served, beside the part-sea rule; `hardinessOf` gives none to later builds. No page is built again, and no stored figure changed.
- **Counted** over the corpus of 73,372 pages: 55,751 climates, 8,544 of them from fewer than 12 records. 6,958 pages lose a zone they showed (of 49,896 that show one). 379 more had none already, for the sea.
- **The lows** say "from 3 records" where the count is out of sight: the page's Cold card, closed lines and share card, browse, search, related species, the comparisons with a space, the space's table, Today's frost list. `fromRecords` is the one function. A plant label's "floor" does not say it: the line is cut to the label.

## The rest

- **Links inside a figure's sheet** (and any sheet) close it and land on the place, with the focus. One handler, in `Sheet.svelte`. A sheet opens at its top.
- **One figure for a year's rain.** "Compare with another species" added up twelve monthly medians; both sides now give the page's own figure.
- **The hemisphere** is named in the climate class's panel. "The year as one chart" opens in the same months as the panel over it. The month table's heading row stays in sight on a phone, as its months did: it scrolls in a box a little shorter than the window. The habitat's month stands under yours, not in a column of its own.
- **Outdoors** asks for your own coldest night, kept as a garden space, and sets it beside the average coldest night of the year.
- **The day a source was asked** is one function's (`askedDay`). One list read the day a page was worked out again as the day its source was read.
- **Words.** "No paper with this name in its title". "127 of 824 wild records" where under half are kept. "The recorded places read here". "102 species in *Dracaena*", linked. A plain sentence opens the tips for zone, band, class and DLI. Rain: the season's rule, and "Rain where it grows wild, not a measure for a pot." Air: fog and dew. Heat: why the hottest day can be under the warmest month. 32 °F and feet for a reader in US units.
- **Can I trust the zone?** gives the measured error (ten mountain stations: 4.5 °C, 1.7 half zones) and the 12-record rule.
- **The record** gives iNaturalist's count of the plant marked captive or cultivated, with its day.
- **Script.** `/about/how` was at its ceiling. The share image's words and the served title are a file of their own (`head-site.ts`), so a page with a `SiteHead` no longer loads the species page's sentences: 8 kB less on `/about/how`.
- **The map against the climate.** Where the leading biome is the Mediterranean one, the year's rain is under 120 mm and the class is a desert's, the page says the two disagree: 91 pages (74 in Chilean Matorral, 17 in Baja California's coastal sage).
- **The index beside a wide page** marked The year at the habitat all through How cold it gets. A wide page draws The year first and holds it second in its markup, and the mark was read in the markup's order. It is read from where the headings stand, and a section counts from its heading.
- **The fade at a scroller's right edge** moved with what scrolled, so on the About pages' row it lay across a link, and in the month table across its figures. It is a mask on the scroller itself (`theme.css`).

## Waits on the next index step

The count beside a low on a related species' tile, and the cultivated count: both are read from the card files.

## Left

- The deposit in Zenodo packages the stored zones, from few records too. `/api/dossier` leaves `hardiness` out under 12 records, and `/about/formats` says so.

## Measured

At 390x844 and 1280x800, Copiapoa cinerea (full), Maihueniopsis domeykoensis (4 records) and Ariocarpus fissuratus (127 of 824 records): the name card, the six figures and the first screen stand where they stood before, to the pixel, and no page is wider than its window.

**Tests:** r395a (the rule, its words, the lows), r395b (days, map and climate, counts, the garden space, tips), r395c in the browser. Changed for the new words and rules: r62bw, r62w, r74, r82u, r84u, r87v, r106b, r114b, r118b, r128a, r196a, r334b, r358a, r372d, r376b, r378a, r380b, r382c.

## For /changes

- Species read from fewer than 12 wild records no longer show a hardiness zone. The page says "3 records: too few for a zone", and keeps every temperature.
- A low from so few records says so in browse, in search and beside your own spaces.
- A link inside one of the six figures' sheets now closes the sheet and takes you to what it names.
- On a phone the month table keeps its heading row in sight as you scroll down it. The one chart opens in your months.
- "Set it beside where you grow" now takes your own coldest night outdoors.
- The zone's measured error is on the Questions page: at ten mountain stations it was 1.7 half zones off on average.
