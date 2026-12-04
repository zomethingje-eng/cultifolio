# Round 184: search, links and offline, the rest of round 68

Built on track B on 4 December 2026, from the review hand-off's round 68 (batch 5): the half of its 42 findings that
round 182 left, search, the old catalogue's addresses, links, offline, Back and the "+" menu. Where a finding and
REVIEW differ, REVIEW is followed.

## What was done

1. **Search results have their own page** (68.4, 68.31, 68.37; `src/routes/search/`). `/search?q=` is drawn on the
   server: its title ("lithops: 38 species · Cultifolio"), `noindex, follow`, the browse rows the words name and the first
   thirty species with the figures the box's rows give, "The next 30", the genus held for a cultivar, and the empty state
   with "add it as a plant". The box's form submits there, so a search works without scripts; its last row ("Every
   species matching …") and Enter with nothing listed open it. The front page is no longer both the front page and the
   results: from `/` the last row and Enter on a no-match query changed the address and left the page as it was. A bare
   `/?q=` moves there with a 301 (`_homeMoved` in `src/hooks.server.ts`); the old catalogue's own box on `/?by=…` or
   `/?view=mine` keeps its address. On the results page its box is the screen's one, as the front page's is.
2. **Enter waits for the answer** (68.10; `SiteSearch.svelte`). The box records which words its rows were answered for;
   Enter pressed before the answer to the words in the box waits for it and then opens its row, the status saying
   "Searching". A row picked with the arrows opens at once.
3. **An exact place beats a look-alike genus** (68.2; `suggest.ts`, `/api/search`). In the box's rows a country or region
   spelt as typed, or an other name of one spelt whole, comes first and no genus is guessed for it; a genus that only
   begins with the letters comes after ("Tibet" before Tibetiodes, "California" with no Salicornia). In the species group
   a query that is a place's exact name is never retried as a genus a letter or two off ("Atacama" was "Showing results
   for Atalaya"); `placeSpelt` is shared by both.
4. **A cultivar typed without quotes** (68.9). A genus of the reference spelt as typed, two words or more after it, and
   nothing answering as written is answered as "monstera albo" is: no species, the genus held, the note that the
   reference lists species and "add it as a plant" ("echeveria perle von nurnberg" was read as "echeveria perle" and
   answered Echeveria perezcalixii, which Enter opened). One misspelt word after a genus keeps its similar spellings
   ("lithops lesleii"); a title-case cultivar keeps round 62's genus answer.
5. **Everyday place names** (68.28). USA, US, U S A, United States of America open the United States; UK, U K and Britain
   the United Kingdom; Canaries the Canary Islands. An other name is begun from four letters, so "usa" no longer begins
   Usak, a province of Turkey.
6. **A genus with a place, and twin rows** (68.27, 68.38). A genus spelt as typed is the only taxon read, so "aloe
   madagascar" has its row (Aloe and Aloestrela, Euphorbia and Euphorbiaceae made it two and it was dropped). A country
   and a region of one name and count are one row; of different counts each is named "(country)" or "(TDWG region)".
7. **The species page links its genus, family and regions** (68.18). The top bar's trail is the family and the genus,
   each its browse page, not "Species" to the front page; the page's own trail, its Family row and "all N" under Other
   species link `/family/` and `/genus/`; each native region in "Native to" links its `/region/` page where TDWG's table
   names it (worked out on the server, so the page does not carry the 180 KB table).
8. **The old grouped catalogue's rows retire** (68.7, 68.8, 68.13, 68.30). `/?by=genus&open=<g>` and
   `/?by=family&open=<f>` loaded by address move with a 301 to `/genus/<g>` and `/family/<f>` (a genus of one species moves on to its
   species, as before); a species address that is a genus moves to the genus page. The front page's "Try" genus and its
   "every species of …" line link the genus page. The sitemap lists `/about`, `/about/data` and `/changes` and no longer
   the 7,231 genus rows, the genus pages being in the browse file already; a corpus built before is mended as served
   (`servedPart`), so no rebuild waits on it. A genus page with more species than its first page shows lists every
   species by name under the tiles, on its own address only (13,814 species sat past the first 48 of their genus).
9. **The "+" carries the species** (68.11). On a species page the phone's "+" menu reads "Add Copiapoa cinerea" and its
   add and sow rows carry `?species=…&key=…`, as the page's own button does; the bar's "+" link too from 901 px. "Add it
   to my plants first" in From growers sends the key.
10. **Back stays in the app** (68.12). The session's first arrival is not counted as a move, so "‹" on a collection page
    opened by address (a scanned label) follows its link, where it went back to the blank tab.
11. **Offline** (68.3, 68.29). A move inside the app that fails on the network is loaded once in full (`+error.svelte`,
    guarded for ten seconds per address in sessionStorage), so the service worker's answer applies: the kept page, or
    "No connection". That page says "You are offline", has Try again, and loads the address by itself when the
    connection returns. The species picker says "No connection. The name is kept as typed and checked when you are back
    online." first when the device is offline. The error page itself, offline, says no connection, not "Something went
    wrong".
12. **What is searched, said once** (68.35): "Botanical names and English names are searched." under the results page's
    box, in the empty state and in the panel's foot.
13. **Without scripts** (68.41). The collection's pages, which render only in the browser, show under the shell a
    `<noscript>` line: "Your plants are kept in this browser, so this part needs JavaScript. The reference works without
    it", linking the front page and browse.

## Rule 5

/about/how: `#search-page`, `#exact-region`, `#cultivar-typed`, `#search-languages` and the Browse row and Enter in the
search fold; the sitemap's sentence (it said a genus row took its species' days); `#offline-fallback` in the on-device
fold; "the results page" in the privacy list. Visible words 7,245, under r85a's 7,250.

## Pushed back, or left

- **The front page's own results view** (`+page.svelte`'s `q` state) is no longer reached by address; it stays for the
  old catalogue's box, which still searches in place. Its removal is a tidy round's, with the old catalogue itself.
- **A search's hits as a browse view** (68.8's last line: filter, order, map and download the hits). A change to the
  browse engine's query; the results page links the browse rows the words name.
- **The catalogue view's canonical and H1** (68.13): the opened rows now move, so there is no such view to mend.
- **Add on the first press offline** (68.29's second half): the first reviewer's, not repeated by the second; the
  picker's two-press keep-as-typed is unchanged.
- **Names in other languages** (68.35's "later"): GBIF's vernacular names with their language tags are a pipeline change.
- **A four-letter stem shown more strongly** (68.35): the relaxed line already names the stem; no change to the reading.

## Pages

Everything is read at serve: no rebuild. The sitemap files a build wrote are mended as served; the next `--index`
writes them without the genus rows. Batch 4's plan (`scripts/corpus-plan-r180.txt`) is unchanged.

## Tests

- `tests/unit/r184a-search-links.test.ts`: Tibet and California first and no guessed genus, Aloe first; "aloe
  madagascar", "madagascar aloe", "euphorbia madagascar" rows; USA, US, UK, Britain, Canaries, never Usak; one "Conophytum
  native to Namibia" row; "atacama" never Atalaya and "echeveria perle von nurnberg" held, with no species, through
  `/api/search`; "lithops lesleii" keeps its similar spelling.
- `tests/e2e/r184b-search-links.spec.ts`: the last row to `/search` with hits, title, noindex and the languages line;
  Enter at once after "copiapoa cinerea" opens the species; the trail's `/family/` and `/genus/` links and no `/?by=` link,
  `/?by=genus&open=copiapoa` a 301 to `/genus/copiapoa`, the sitemap without genus rows and with /about/data; the phone's
  "+" adds Copiapoa cinerea; "‹" on /backup opened by address follows its link; offline, a tap on the family link ends on
  "No connection" with Try again.
- Moved: hooks (a bare `/?q=` and an opened family move), r61q and sitemap (the fixed pages, no genus rows), r76w (a
  genus address to `/genus/`), r102a (Try links, the old rows and `/?q=` move), r104b (the last row, the held genus on
  `/search`, no script, one box), r81s 1 (the catalogue's own search address), r87l look 4 (`/search`).

On ac7a199: r184a FAILED ("tibet" put Tibetiodes first; "aloe madagascar" gave no row; "usa" gave Usak and "uk"
nothing; two "Conophytum native to Namibia" rows; "atacama" answered Atalaya; "echeveria perle von nurnberg" answered
Echeveria perezcalixii); r184b FAILED (no `/search`; Enter opened the genus; `/?by=family&open=` links; "Add a plant" with no
species; Back to the blank tab; "500" offline).

## The gate

`node scripts/predeploy.mjs --tier=smoke` from PowerShell (PW_WORKERS 2, WebKit and Firefox 1): svelte-check 0 errors in
2,118 files; 6,926 unit tests passed (12 skipped); 73 smoke browser tests passed first time in every engine; "the deploy
may go ahead". The first run failed three smoke-1 tests in every engine, which opened the old catalogue's rows in place:
the move is now made only for a page loaded by address (a data request inside the app is still answered, so the old
catalogue opens a row in place until it retires whole), and smoke-1 reads the genus and family pages for the rows loaded
without scripts and for `/species/copiapoa`. Also moved: smoke-1's "condenses its cultivation sheet" reads 6.2, the mean
the Cold line leads with since round 178 (outside the smoke tier, so not caught then). r184b 6 runs in Chromium only:
offline, Playwright's Firefox still reached the local server (measured), and its WebKit takes the network away in front
of the worker.

## The whole gate on main, and its fix

The coordinator's `--tier=app` gate on main at 54a2c29 (rounds 176 to 184 with the counts edits) failed 29 tests outside
the smoke tier, nearly all in every engine: 88 failures, 3,249 passed. Each was read against the rule it holds.

Code fixed:

- **The six cards past the first screen in Safari's engine** (r156b 1, round 156's rule: at 1280 × 900 the photograph,
  the name, the brief and the six cards on the first screen). Round 178's Cold line, "the mean of each year's lowest
  night at a typical spot; record 4.0 °C in 1997", ran a line longer, every card with it (209 px), and WebKit sets the
  name on two lines: the six ended at 908.75 px. The typical spot is said once, by the card's source line ("1 typical
  spot, 40 years"), so the Cold line drops it (`HabitatLine.svelte`).
- **r84k 3 under load**: it failed once in the whole Chromium run and passed on its retry, its `before` read while a
  line above the bar was still going (Add 24 px higher under the finger than measured; 36 of 36 alone). The test now
  waits for the form to go quiet before it measures; the code is unchanged.

Tests moved, because a round changed on purpose what they read:

- **Round 184's move of the old catalogue's opened row** (68.7) to the genus page: r73p (keys 1 and 2), r75g (range 1
  and 2) and r83a (1, 2 and 4) reach the species page from `/genus/copiapoa`'s tile; r80u back 3 is the same steps from
  the genus page; r76p strip 4 fits the genus page's credits; smoke-3 "round thirty-four" follows the old address to
  `/genus/copiapoa` and finds the grower's species on `/?view=mine`; smoke-2 reads Refusia's "climate not checked" on its
  family's page (a genus of one species moves on to the species); r87pd 6 opens the row inside the app, where it still
  opens in place. r80s: a genus typed alone links "its genus page", `/genus/echeveria`. The browse tile carried no title
  for "climate not checked", so smoke-2 stopped reading it here; round 186 gives the tile and the table cell their
  title again ("a source refused or did not answer") and smoke-2 reads it.
- **Round 184's trail and last row**: r105b reads the trail "Cactaceae › Copiapoa › Copiapoa cinerea"; r87c search 7's
  last row for a plant number is "Your plants matching “2026-0013”", `/plants?q=2026-0013`, so the number stays on the
  device (it was "Every species matching", which now asks the server).
- **Round 182's one select on a phone** (68.20, 68.23): r126b 1, r127b 1, r128b 1 and r148b 1 pick and read "Compare
  with" through `tests/e2e/helpers/lens.ts`, the buttons on a wider screen and the select on a phone. r144b reads "in 1
  of them". The frost tests' own answers (r82d's `forecast`, smoke-2's and smoke-3's) wrote "-2.0 °C" with an ASCII
  hyphen where `/api/forecast` writes U+2212 through `temp`; they now write what the server writes.
- **Round 180's CSV columns**: r87c 5 reads record_count, rain_mm_year and rain_season.
- **Round 178's Cold card**, which leads with the mean of the yearly lowest nights: smoke-3 (the first screen, the
  units, the cold floor) and r84e 3 read 6.2 (43.1 °F) on the card, "the mean of each year's lowest night", and the cold floor, 6.5 °C (43.7 °F), in its
  panel.

Run before the hand-over: the whole suite in Chromium (desktop, phone and files), then the smoke gate. The unit tests: 6,926 passed (12 skipped). The whole suite in Chromium,
  desktop, phone and files: 1,247 passed, 7 skipped, r84k 3 flaky (above), the 20 moved files passing first time in
  desktop and phone. The smoke gate (`--tier=smoke`, PW_WORKERS 2, WebKit and Firefox 1): svelte-check clean,
  6,926 unit tests passed (12 skipped), 73 smoke browser tests passed first time in every engine, "the deploy may go
  ahead".
