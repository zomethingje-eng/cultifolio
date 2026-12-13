# Round 256: the UX hand-off's ten small faults, browse's list on a phone, and the hemisphere before the months

The UX hand-off (UX-HANDOFF.md, outside the repo) rounds 93, 95 and 98, taken as one round by the owner's decision of
12 December 2026 (the combined queue: 256 is UX 93 + 95 + 98). Nothing in it changes a figure, a source or a rule; each
item is a layout or wording fault on a page as served.

## Round 93: ten small faults

1. **The month table on a phone widened the page to 560 px.** A span hidden by `.sr` (absolute, 1 px) inside the table
   took its place from the nearest positioned ancestor outside the scroller, so the page itself scrolled. Every shown
   `.scroll-x` is now `position: relative` (theme.css). The hand-off asked for `.scroll-x` alone; that does not hold
   against the code: YearPanel's scroller carries `class:sr` in Chart view, and a rule of equal weight later in the file
   would have put the hidden table back in the flow. The rule is `.scroll-x:not(.sr)`. The table's sentence ("Each
   cell: the month's median…") was its caption, as wide as the table and cut at a phone's edge; it is now a paragraph
   above the scroller that the table names with `aria-describedby`, and the caption names the table. The table has the
   batches table's fading right edge while there is more to see.
2. **The line under the six figures said its count twice and ran "How" into the next sentence.** The sentence's own
   words are the link to the records ("from 7 records", "placed only to within 30 km"), the cold card's "Placed to
   30 km" note is not said again on the line, the last link reads "How this is worked out", and the site's sentence
   below has a paragraph's space above it.
3. **A species with no habitat climate showed a band with its label and nothing in it, then the "Why there is no
   habitat climate" fold in a white band.** The fold is now in the band, under "Its habitat"; the white band is drawn
   only with a climate.
4. **Browse's list at 1280 px ran 36 px past its column.** The number columns' headers wrap (each "?" kept with its
   header's last word, `.nw`) and a species' name has room for two words. Not in a scroller: tried first, the sticky
   head stuck to the scroller instead of the page and covered the first row (r250b 4 caught it).
5. **The batches table's text headers were right-aligned over left-aligned cells.** Species, Method, Date and Status
   head left, as their cells. My plants and a batch's own tables already agreed and are unchanged.
6. **A log row's × fell under the date.** The row is a three-column grid and Edit and × were two cells; they are one
   cell now, level at the row's right, and the × reads "Remove". Its accessible name and what it does are unchanged.
7. **The report form's foot read as an unfilled template** ("where it grows to choose above, hemisphere to choose
   below · open to reuse with credit"). It says "Still to choose: where it grows, your hemisphere." until both are
   chosen, then "Windowsill, northern hemisphere." and "Open to reuse with credit." as its own sentence. The preview's
   list opens only once both are chosen, so its line always reads as a setting.
8. **Today: "6 more species one has no habitat month to show".** Parted by " · ".
9. **The example collection on a phone.** The top bar's page name is read, not drawn, while the Example pill shows at
   480 px or less (it had room for two letters). The folded banner's Leave sits 4 px inside it (the banner had no
   padding and the button touched its border): r183b 1's bound on the bar's height is its old 50 px and the 8 px of
   padding (56.5 px in Chromium at 390 px, where the bar's words take two lines), and it checks Leave is inside by 4 px on each side. "last 2026-11-25· you": the space before "·" was a plain space where a
   phone wrapped the line; it is a no-break space, so "·" stays with the date.
10. **My plants on a phone had no "Add a plant" but the top bar's bare "+".** The head's button is shown at every width,
    as New space and New batch are. The "Add your first plant" the reviewer saw beside the 12 example plants is the
    example banner's offer to a visitor with no collection of their own (DemoBar, `hasOwn === false`): it leaves the
    example for /plants/new. It is meant and is left.

## Round 95: browse's list on a phone (board 16)

Below 900 px a species was nine labelled lines (299 px). It is three: the name with Compare at its right as a 44 px
control; the English name, family and native range ("· only here" kept) in the muted colour; and the figures as one
run with their words, "record low −0.5 °C · coldest month's night 8.0 °C · 552 mm a year · wet winters · 60,488
grown", ending "you grow this" where the Yours cell says it (src/lib/browse/row-run.ts). Rule 2: a figure the index
lacks keeps its label and its cell's words ("record low not in the index", "rain a year not in this index", "grown not
counted"); a species with no habitat climate says the climate cell's words once ("habitat climate not checked") where
the four climate cells each said them. The run follows the units switch as the cells do. From 900 px the table is as it
was: nine columns, the CSV unchanged. The cells stay in the page at every width and are what a screen reader on a
desktop reads; on a phone the two lines are read.

## Round 98: the hemisphere before the months (board 19)

In the from-memory form the hemisphere is asked after the coldest night and directly before "Months kept dry" and
"Months it flowered". The form from a plant or a batch asks no months, so there it stays above Preview, where it was.
Preview with no hemisphere now brings the question into view and puts focus on its first choice, and says what it said
("Say which hemisphere you grow in."). No question added, dropped or reworded; what is kept with the grower's name
(round 189) is unchanged. Round 93's item 7 takes "to choose below" out of the foot, as the hand-off says.

## Tests

- tests/unit/r256a-small-faults.test.ts: the phone row's words in each case (a figure, a figure missing, a column the
  index lacks, no habitat climate once), the containing-block rule, the foot's words (Add a plant on a phone is
  r256b 5's, drawn: r85q allows no new source-text test of markup).
  On 7f636624 each FAILED.
- tests/e2e/r256b-small-faults.spec.ts: as drawn, in every engine (item 4 on the phone projects too).
- tests/e2e/r256c-menu-first.spec.ts: the menu opened as the page starts stays open (gate c, below).
- tests/e2e/r256d-hero-holds.spec.ts: a tap on a plant's cover is the button's own, and its placeholder keeps the height (gate f, below).
- Changed to read the new words: r219b 5 (the sentence by `aria-describedby`, the caption), r82u, r85e, r108a, r103c
  (the line's links), r183b 1 (the banner's height and Leave inside it).

## Gate

Gate a (12 December, 08:45 UTC) stopped in its unit tests, as it should: r214e (the month table's new ResizeObserver
wrote inside its call; it now writes in the next frame) and r85q (r256a held a source-text test of markup; it is
r256b 5's). Fixed before the next gate; the browser suite had not run.

Gate b (08:52 to 09:46 UTC) stopped at ten failures, 1,961 passed: r103d 1 in every engine at its three widths (it read
the line under the figures ending "How"; it now ends "How this is worked out") and smoke-3's round-fifty phone test,
which held round fifty's design that a phone's head shows no "Add a plant" and the count beside the title; 93.10
reverses that, so the test now asks for "Add a plant" there and the count on the line under the title, and still that
both plants are on the first screen. Both specs pass in Chromium; the browser suite did not run to its end, so gate c
is a full one.

Gate c (09:52 to 12:03 UTC) ran to its end: 3,464 passed, 52 skipped, and r67p P6 in WebKit passed only on its retry,
its second sighting (the first in round 243's gate c), so by the owner's rule it is fixed before this deploy. At the
failure the menu was closed. The root layout's afterNavigate closed the menu on every call, the session's first arrival
included; SvelteKit makes that call after the layout has mounted, set data-ready and drawn the Menu button, so a tap in
the gap opened the menu and the arrival closed it, for a reader as for the test. Only a move closes it now
(src/routes/+layout.svelte), as round 214 meant ("a menu opened before the start stays open"). r256c taps Menu the moment
the button is drawn: without the fix it FAILED in Chromium, the phone and WebKit; with it, it and r67p P6 pass in all
three. docs/GATE-FAILURES.md has the row.

Gate d (12:10 UTC) stopped in its unit tests: r85q's sleep guard read r256c's fixed one-second wait. r256c now waits for
the first arrival to have been handled, which the layout marks for the tests as it marks data-ready (`data-arrived`, set
in the same afterNavigate call that closed the menu). Without the fix it FAILED in Chromium, the phone and WebKit again;
with it, r256c and r67p P6 pass in all three.

Gate e (12:15 to 12:35 UTC) stopped after its first files: r256b 5, new in this round, failed once in Firefox and passed
on its retry. It read the log row's boxes in three calls while the example's log was still being laid out, and the boxes
came from different layouts (Edit and Remove 192 px apart). It now reads them in one call, once two reads agree; 20 of
20 in Firefox two at once, and r256b passes in Chromium and WebKit. Gate f is a full one.

Gate f (12:42 to 13:03 UTC) stopped after its first files: r219b 10 in WebKit passed only on its retry, the viewer not
open after a tap on a plant's photograph: its second sighting (the first in round 247's gate a), so it is fixed before
this deploy. An instrumented copy, 40 to 100 times in WebKit two at once, failed 5 in 299 and showed the cause: the press
landed on the cover's picture and the release on the hero outside the button, so no click. Two photographs are added at
once; the second, newer, takes the cover, and the picture is drawn again ({#key cover.id}). The press was on a node the
swap removed, and until the new picture was read from the vault the button held PhotoImg's 40 px waiting placeholder, the
hero falling from 260 or 430 px to 40 and back on every photograph added. Not the resize to 390 px the test makes: started
at 390 px it failed the same way. In the plant page the cover's picture now takes no pointer events (the tap is the
button's own, and the button is not drawn again) and the placeholder has the picture's height. r256d reads both as they
stand (with the rules taken out it FAILED in Chromium, the phone and WebKit); r219b 10, unchanged, then passed 100 of 100
in WebKit two at once.

Gate g (13:50 to 16:05 UTC): 3,984 passed (the 519 of the changed, last-failed and budget specs first, then 3,465), 52
skipped, every test first time in every engine.

Deployed 12 December 2026 as version 6512c220 (0606252e; the deploy's unit tests 8,037 passed; live check 26 of 26). Live:
a species page's line under the figures ends "How this is worked out" and the month table is described by #bymonth-what.
