# Round 273: Growers reading first, Compare's pairs, the search sheet, the bar

UX-5 5.2 to 5.5 and amendments 11 and 13. The plan is docs/PLAN-273.md. On round 272.

## What a reader sees

- **Growers**, once a report is live: "How others grow it: reports and guides from people who grow these plants, signed
  and dated. The site gives no care advice of its own." Then "Latest reports" with "All {n} ›", three rows (the species
  in italics, "From their record" or "From memory", the grower, where it was grown, the day, the report's opening line as
  written), "Guides" with "All {n} ›" where there are any, and a card "Write your own" with "Pick one of my plants",
  "Write from memory" and "How reports work ›". With no report yet the page is as it was, the writing first.
- **Compare**, with nothing chosen: "Or start with a pair" under the field, three links, each the two names and the one
  figure that sets them apart ("Two cacti: 650 mm of rain a year beside 50 mm").
- **The search on a phone** (and up to 960 px): the magnifier opens a sheet from the top of the page: "Search the
  reference" with Cancel, the field with the cursor and Search beside it, then "A plant, a genus, a family or a region."
- **The desktop bar** from 1,200 px: Reference, My plants, Today, Growers, Compare, then More.
- **The search limit**: one sentence on every page, "Too many searches from this network. Try again in N minutes."

## Decisions

- **The pairs' rule** (UX-5 asks for one, stated): of the species with a habitat climate, eight or more photographs and
  at least 100 collections growing them (the index's `grown`), two of one genus. Pair two: the largest difference in the
  coldest night on record. Pair three, sharing no species with the others: the largest ratio of rain in a year. Over the
  index of 16 December (72,372 pages; 5,519 species pass): *Pinus canariensis* and *Pinus sibirica* (11.4 °C beside
  −51.0 °C), *Calliandra californica* and *Calliandra trinervia* (146 mm beside 3,035 mm). One genus rather than one
  family: within a family the rule gave a watermelon beside a gourd, two plants a reader does not think of as kin; two
  pines or two calliandras say "the same kind of plant, different worlds", as the board's two cacti do.
- **The figures are read live** from the two pages, as the index reads them (`habitatYearOf`, `recordLowOf` with the
  extremes set aside as the page sets them aside), so a label never states a figure the page no longer shows. A pair with
  a page or a figure missing is left out, never drawn with a gap.
- **No fixture pages for the pairs.** The fixture corpus is bundled into the Worker (`import.meta.glob`, eager), so five
  real pages for one test would ship in production. `pairsFrom` is tested with fixture-based pages (r273a 2); the page's
  empty state on the fixture is r273b 4.
- **Growers' two ways are folds** (`details`), so they open without scripts; the r69p list names them, drawn only once a
  report is live (r273b 1 presses them).
- **The sheet is the bar's box opened**, not a second search: one box, one list, one set of keys (round 87). The box's own
  Cancel is hidden in the sheet, whose Cancel empties and closes it as the box's did. On a phone the list drops from under
  the field, full width, rather than from under the bar, which the sheet covers.
- **Compare lights Compare**, and the bar's Reference is not lit on /compare. Below 1,200 px the bar lights nothing there
  (Compare is under More), as /growers has always been; the phone's tab bar still lights Reference.
- **Amendment 13's "one limit"**: the server already counts the front page, the bar's box and /search together (/search
  asks /api/search); what differed was the words, two rounding the wait down and one up. One sentence now, rounded up.

## Found by r273b 2 on the PC

- **Opening the sheet moved the page.** A plain `focus()` on the bar's field scrolled the page 108 px on a phone at 300 px
  down, though the field is in the sticky bar and on screen. It is focused with `preventScroll`.
- **A site-wide fix: Escape moved it 12 px on closing.** `keepFocusClear` (src/lib/ui/focus.ts, round sixty) scrolls a control reached by
  the keyboard clear of the bars. It left a fixed bar's own controls alone but not the top bar's, which is sticky: the
  magnifier, given the focus back by Escape, was measured as under the bar and the page scrolled. Cancel, a tap, was never
  scrolled. Any control in the top bar reached by the keyboard while the page was scrolled met the same; they are now left
  alone as a fixed bar's are (`if (el.closest('#topbar')) return;`). Its own test is r273b 2: the page at 300 px, the
  sheet opened by a tap and closed by Escape, the magnifier focused again and the page still at 300 px (288 before). The
  specs that hold keepFocusClear's other cases, r283c and r62a, pass.
- **The test taps where the magnifier is drawn** (`page.mouse`). Playwright's `click()` first scrolls its target into view,
  and for one in the sticky bar that is the top of the page, which hid both of the above until the probe found it.

## Found by the gate on 7d5240d8

- **r105b 3 and r155a 1** stated the bar's three places at 1,280 px, which amendment 11 changes: they read five there now
  (r105b 3 still reads three at 1,024 px). The magnifier is not in the `Main` landmark and is hidden on a desktop.
- **The trail's room at 1,280 px** (r85u W14: the species' name shown, at least 60 px). The two places take 150 px; the
  trail and the search field shared it by shrinking alike, and the name fell from 108 px to 51. From 1,200 px the trail
  now shrinks a quarter as fast. Measured on /species/copiapoa-cinerea, Chromium and Firefox alike (the bar is held to
  the page's column, so 1,200, 1,280 and 1,440 px measure the same):

  | | trail | search field | places | the species' name |
  |---|---|---|---|---|
  | before (round 272) | 237 | 327 | 200 | 108 |
  | round 273 as first pushed | 180 | 243 | 350 | 51 |
  | round 273 now | 217 | 211 | 350 | 88 |

  The board draws the trail as family and genus with the field beside it (UX-5 5.5); the field keeps 211 px.

## Found by the gate on 7375ebb8

Rebased on main 390b0262 (rounds 291, 272, 271), the gate failed in every engine on r273b 4 alone: an empty Compare drew
"Or start with a pair". Round 271 added Astrophytum asterias's page to the fixture (fixtures/dossiers/layout/k2664164.json)
beside Copiapoa cinerea's, so "Two cacti" has both its pages there and is drawn, as the rule says it should. The page is
right; the test's first form asked for no pair, which held only while the fixture lacked one side. r273b 4 now asks for
that one pair (its names, its link to both pages, its rain line) and neither pair whose pages are missing.

Run on the PC beside it at --repeat-each 3, r273b 1 failed and passed on retry: Growers shows the newest three reports, and
reports posted by the same test's other repeats (and in the gate by r191b, r193b and r197b) pushed its own report out of
the three before the page loaded. It now holds every row to the row's form, its own row's words where it is still one of
the three, and three rows where it is not. r273b in Chromium, phone and Firefox at --repeat-each 5: 35 passed, none flaky.

## Rule 5

/about/how: #compare-pairs (the rule), #search-sheet, #search-limit, #growers-page.

## Tests

- r273a (unit, new): the limit's sentence; the pairs (the first is the front page's, the lines in both units, read from
  pages, a pair with a page or figure missing left out); a Growers row and its opening line. FAILED on e24c956b.
- r273b (e2e, new): Growers reading first after a report is posted; the phone's search sheet (Escape, Search); the bar's
  two from 1,200 px and Compare lit; an empty Compare on the fixture offers its one whole pair. 1 to 3 FAILED on e24c956b.
- Moved: r63v V1 and smoke-3 (a visitor's places) read five places at 1,280 px; r191b 1 and r241b 5 take /growers in
  either state (tests/e2e/helpers/growers-page.ts), since the e2e server keeps every report the run posts; the r69p list
  names the three new folds; r74-growers names Compare's "Two cacti" as a fact (both species are of Cactaceae).
