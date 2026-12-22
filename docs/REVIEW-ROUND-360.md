# Round 360: the front page's first visit

22 December 2026. Stage 2 of the first-visit rework: Design's hand-off of 22 December, parts 3, 6 and 7 (items 1 and 4), its
amendment, and the reviewer's replies 73 and 75, the latest first. An app change; nothing in the corpus changes. The next
index writes one new file, `todays-plants.json`.

## What the page is now

`src/lib/ui/front/`: `Pitch` (headline, what a look-up shows), `Below` (everything under the search), `Exhibit` (today's
plant), `Doors` (the nine doors), `YearChart`, `sentence.ts`. The search box is still the header's own, large. The
catalogue's addresses, the search and a grower's own view are unchanged, and the catalogue's address keeps its lead.

Order on a phone: headline and search, examples, four proof numbers, today's plant, "Information to help you grow a plant
well. Not instructions.", nine doors in three groups, From growers, the three kinds of line with "Check it yourself", how
a figure is made, more than climate, the example collection. From 900 px today's plant stands beside the search.

## Today's plant, by rule

`src/lib/dossier/todays-plant.ts` (the list, written by the build) and `src/lib/server/todays-plant.ts` (the record):

- The hundred species most recorded in cultivation (iNaturalist's count) among those with a habitat climate, a record low, a
  photograph and an everyday name; of equals the most photographed, then by name. The UTC date takes one in turn.
- A record without yearly lows, a quotation, or a photograph whose credit is dated is passed over for the next. Read over
  the live corpus of 21 December, all hundred records hold every part.
- Until an index has written the list, the day's plant is one of "A few to start with"; where that is not there either, the
  day's strip (the test corpus).
- The month's line is `habitatMonth`'s rule in the habitat's own months, never moved; no turn, the year's phrase of its page.
- The photograph is the species page's own lead. Round 271's wild-photograph rule and the hand pins went with the hero card
  and the pair's photographs that used them.
- "How we know" gives the number of records read only where the page counted them (`funnel`, round 356). No live page holds
  that count until it is next built, so for now it says "Published records", with no number.

## Counts

Every number is the index's, the sources table's, NASA POWER's own asked years (`POWER_YEARS`) or the example's records.
"The six closest climates among {n} species": read in the code, the build compares every page with a habitat climate of
twelve months (`withClimate` in `scripts/build-dossiers.ts`), so the count is the climates' own.

## Words brought into line

- The footer: "This site sets two cookies, for your units and your hemisphere. No analytics and no tracking cookies.", then
  that the page's fonts, photographs and scripts come from the site's own addresses, left off exactly the addresses where
  Cloudflare's check may stand in front (`ownAddresses`, held to `edgeChecked`).
- /about/how: the rules for today's plant, the examples, the pair and the windowsill example; "wild plants" is "plants not
  marked cultivated" there and in the flowering chart's caption. "Every record left out by the site's own checks is counted"
  was already said so there.
- The not-found page called its plant the first the front page shows; it now says "a species from the reference, another
  each day". Its rule is unchanged.
- /about/privacy: nothing new is kept on the device, so nothing is added.
- `scripts/live-check-front.mjs` reads the new page's count ("habitat climates, of N species").

## Kept, that the design leaves out (for Design)

At the foot, small: the Browse table with the six family doors, "All species" and "A species at random"; "A few to start
with"; "Changed lately". Each is a link or a list a reader would lose.

## Different from the design (for Design)

- The door pictures use the site's own figures: family counts (Cacti, Mesembs, Orchids) in place of three filtered lists,
  the fixed pair for Compare, and a labelled example windowsill of 13 °C set beside the average coldest night.
- The example section shows its three counts and three rows, as before, not the drawn Today boxes: those lines depend on the
  day the example is opened.
- The search's examples link straight to pages; on a phone the place is left out and four names are shown.
- The pair's table of five rows left the page; Compare holds the same rows.
- Today's plant's photograph carries its credit (rule 4), which the design does not draw.
- "Afternoon" is "a typical December day's high" and "typical year" is "average year", as the replies ask.

## Tests

- `r360a` (unit): the rule and its list, every figure against its record, the month's words, the sentence, no typed count,
  the words a phone keeps, the footer's addresses.
- `r360b` (browser): the first screens at 390 and 1,280, today's plant against its record, the order, the nine doors, scripts
  off, no sideways scroll and nothing moving with the fonts from 320 to 430 px, the checks, the footer.
- Rewritten to what replaced their subject, each saying so: r102b, r111a, r271a (4), r309b, r309f, r62w-words, r294a, r87l, r333a, r74,
  r92a (unit); r102a, r163a, r168a, r194b, r257c, r263a, r271b, r309c, r309e, r345p, r69p, r87u, r91b, r92a, smoke-3
  (browser). Gone with what they read: r194b 2, r271b 1 to 4 and 9, r309e's pair.

## What was run (21 December 2026, evening; on 9874a642, round 358 part 1, with this round's changes)

- svelte-check: one error, not this round's: `r85e-species-words.test.ts` 166, round 358's, mended on its branch since.
- Unit tests, whole: 11,079 passed, 8 failed. Three were this round's and are mended (r333a, r84u, a bare key in r74); the
  rest are lines of round 358 part 1 (r74's list, r84e, r85a twice, r87v).
- Browser, the front page's and the catalogue's files, Chromium and phone: 459 passed, 10 failed; r194b 1 and r271b 7 were
  this round's tests, mended and passed since in WebKit and Firefox, not yet again in Chromium; the rest (r309c 2, r269b 2, r61w's labels, smoke-3 twice) read round 358 part 1's
  species page.
- Browser, changed and first-download files, WebKit, the WebKit phone and Firefox: 336 passed, 3 skipped, 9 failed, all
  on the species page of round 358 part 1 (r156b 1, 1b and 2; r309c 2).
- Found by these runs and mended: the eyebrow held on one line pushed the page sideways at 320 px with the text at 200%; the
  day beside "Today's plant" wrapped in one face and not the other at 320 px.
