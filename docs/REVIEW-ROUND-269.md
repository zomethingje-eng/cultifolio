# Round 269: the species page on a phone (UX-5 4.1 and 4.2, amendments 5 to 7)

16 December 2026. UX-5's round 269 (its amendments of 15 December 2026, part 10, amendment 14), built in its own worktree on main da54ee79 by the first of
the two UX-5 sessions (reports\2026-12-16-ux5-plan.md, outside the repo, section 1).

## Room first

The species page's first download was 296,755 B of its 296,960 B ceiling on da54ee79 (205 B of room; round 264's branch
adds about 130 B). The ceiling is not raised. Room was made before anything was added:

- **Every map is drawn by the server**, for the page's HTML (as rounds 276 to 278 draw their parts: a mark the hook
  fills once) and now for a move inside the app too (the data carries the drawn SVG, not the points). The page's script
  no longer holds `$lib/map/still`, the regions' drawing or the label table: 296,755 B to 285,292 B.
- The identity line, the trust line and the compare row then cost 538 B. The page is **285,830 B, 11,130 B under the
  ceiling**. Session 2's layout (round 273) was told it may use up to 3,000 B over main with 264.

A data request no longer carries `points` (r83w, r85q now say so); `mapFiles` still names the files a move fetches.

## What changed

1. **The identity line** under the common names (4.1, point 1; amendment 7):
   `A “succulent subshrub”, in Kew’s words · native to Chile North`. Kew's life form quoted, "An" before a vowel, the
   first two native regions then "and N more"; no life form: "Native to …"; a cultigen takes the page's own words for
   its region of origin ("Peru (as a cultigen)"), never "native to"; no native range: no line.
   `src/lib/ui/ref/identity-words.ts`, drawn from the page's own record.
2. **The trust line** under the six (4.1, point 4; amendments 5 and 6), worded to what is true of each tile:
   `From 352 wild records in 40 grid cells. The cold figure is at one typical spot, over 40 years. The others are
   taken across the cells. Fog, dew and shade are not measured.` Only the cold tile is NASA POWER's at the typical
   spot; heat, rain, light and air are CHELSA's across the cells; the ground is the cells' median elevation, or "the
   ground at the typical cell" where the record has no range. With no cold floor: "Each figure is taken across the
   cells." "Wild records" only where the records were tested against a native range (not a cultigen); otherwise
   "records". Few records link their count to the note (`#few-records-line`, "4 wild records"); records placed only
   to within 30 km link that phrase (`#coarse-line`) and count areas. The last sentence is fixed and always said; the
   rain card's own "Fog and dew are not measured." (under 120 mm a year) is gone, said once here. The line keeps
   "How this is worked out" and "The record" after it. `src/lib/ui/ref/trust-words.ts`.
3. **The compare row** (4.1, point 5), every width, under the six: "Compare with where you grow", and under it the
   reader's plants of the species ("You grow one of these ›", to My plants), their place in short, or "Outdoors, a
   greenhouse, a windowsill or under lights". The whole row goes to Cultivation, with or without script. Its second
   line holds the room of its first words, so the reader's place or plants, read after the first paint, move nothing
   (r280a 2 at 390 px FAILED before: "Add another" 1378 to 1359). `src/lib/ui/ref/CompareRow.svelte`, which passes to
   round 272 (session 2) once this round is on main.
4. **The trail is one line on a phone** (4.2; the retry-pass of r67v V1). The "You grow" chip, landing once the
   collection opens, wrapped the trail to two lines at 390 px and moved everything under it 34 px. Now the family and
   genus give way first (an ellipsis, still links), then the chip's numbers.
5. **"What it is", closed,** shows the opening of the Wikipedia quotation with "Wikipedia" after it, else Kew's
   description, else the family and native range as before (4.2). Growing's closed line with no location: "No location
   set yet" (UX-5 7.2's name; it said "No site set yet").
6. **The year's month table** colours each column as its measure (heat, cold, rain, light, air), the current month's
   row in ink (the measure colours are under 4.5 to 1 on its sunk band in the light theme: heat 4.46, rain 4.48, light
   4.49).
7. **The open section's Close** is a link's colour, underlined. **From growers' guide card** is a card: an accent edge,
   the guide's cover line in small capitals, its title in the serif.
8. **The first screen keeps its figures.** The identity line took a line of the name card (28 px at 390 px, 27 at
   1,280); it is set small and on one line where it fits, and the name card's gaps give the room back (on a phone the
   card's top 12 to 8 px, under the name 4 to 2, over the marks 10 to 6, over the six 12 to 6; on a desktop over the
   marks 16 to 12, over the brief 22 to 18, over the six 30 to 20; under 361 px 6 px more). The photograph's height
   (30.8% of the window, r87pd) is not touched. With the photograph loaded: at 390 × 844 the six end at 778 px, the
   tab bar at 787; at 320 × 568 the first tile begins at 485, the tab bar at 511; at 1280 × 900 the six end at 839 px,
   and 883 with the species on the wanted list (881 on da54ee79).
9. **/about/how** says what the trust line and the identity line are (`#trust-line`, `#identity-line`), names the
   Wikipedia quotation and Kew's description in the closed "What it is" line, and drops the rain card's fog sentence.

Unchanged and checked: marks are pills; the six tiles carry their measure colours and the year strip its measure
colours (round 268); the sections keep the owner's order (What it is, How cold it gets, The year at the habitat,
Where it grows wild, Cultivation, From growers, Photographs, Related, Names & registers, Literature, then The record);
an open section's heading is sticky with Close (round 265).

## Rule 5

Each new sentence says only what the record holds. The trust line's "wild records" is said only where the records were
tested against the native range (amendment 5); the cold figure's "typical spot" only where the page has POWER's cold
floor; "across the cells" is CHELSA's. The identity line quotes Kew's own term and never says "native to" for a
cultigen. Nothing is said where its figure is missing: no counts, no count sentence; no native range, no identity line.

## Tests

- r269a (new, unit): the identity line's cases (the life form, "An", two regions and "and N more", no life form, a
  cultigen, no range, every word escaped) and the trust line's (the typical spot, across the cells, the ground at the
  typical cell, no cold floor, wild or not, one record, the few-records and 30 km links, no counts).
- r269b (new): 1, inside the example at 390 px with the database answered 1.5 s late, the trail, "Add another" and the
  compare row stay still as the "You grow" chip lands, and the trail stays one line (on da54ee79 FAILED: the chip moved
  "Add another" 34 px; the photographs are held loaded, since a lead photograph failing offline moves its credit into
  the box, a late source of its own); 2, both lines in the HTML sent without script and the same once started.
- Changed for the new words or layout: r103c, r108a, r85e-species-words (the trust line is the page's to give to the
  strip), r265c (the closed lines), r83w and r85q (a data request carries drawn maps, no points), r103d 1, r156b 4,
  r82u 12 (the trust line's words; "from 4 records" was the old link); r77c 3 (the data carries the maps drawn, not
  the records' places).

## Heights and screenshots

shots\ux5\ (outside the repo): 269-first and 269-trust at 390 and 1,280 px, light and dark, and at 320 px; the month
table at 1,280 px; 269-heights.md. On the fixture corpus at 390 px, closed: Copiapoa cinerea 3,389 px; Copiapoa
humilis (no photograph: the range leads) 3,341; Welwitschia mirabilis 2,630 (board 27: 3,249; its fixture climate is
pending, so no six, no trust line and no compare row, the existing note in their place, and its identity line "Native
to Namibia and Angola", Kew giving no life form in the fixture). The edge cases are held by r269a (no range, a
cultigen, no counts) and r156b 7 (no climate).

Found on the way, not this round's: a lead photograph that fails to load moves its credit from under the box into it,
24 px up, and everything under it with it (r269b holds the photographs loaded so it measures the trail alone). And r208b
8 (the front page's letter jump at 1,280 px) failed twice under the 22-spec local run, the heading 22 px lower with
script, and passed 6 of 6 alone; the front page draws nothing this round changed (its six are HabitatLine's, but drawn without the line under the
cards, where the trust line went).

In the changelog (src/lib/changes/rounds.ts) the round is dated the day its record was finished, 16 December, and
stands at the top. The list now runs newest first by day, then by number within a day (r87p changes 1; the order round
272 proposed, taken here because 269 lands first, the coordinator's word of 16 December): by number alone a round
numbered before 276 to 280 and finished after them could only be dated wrongly, and a reader's date must be true.

## GitHub's first gate (f0f27277), and the fix

The gate failed on three specs, none a retry-pass:

- **r106c and r156a** (every engine): the trust line counts "352 wild records" where the page said "352 records", and
  both specs take a figure as a number directly before its unit. The figure and its source are on the page; both now
  read "wild" between as the same figure.
- **r269b 1** (WebKit on GitHub's runner, both tries): the whole species article stood 52 px lower in the first frames
  and rose to its place, the trail with it (".spcrumb 492 -> 440"). On the PC the article is at its place from its first
  frame in WebKit (a probe of every frame, 16 December). What above the article changed (the site's bar, the example's
  bar, or a face arriving on Linux) cannot be told from the PC. The spec's claim is the trail and what follows it, so
  each move is now read against the article's own in the same frame; the article's move is noted on the test result.
  The shift itself is a found issue, outside this round: a first-frame move of the page's head in WebKit on Linux, in the
  example, at 390 px.

## Round 269c: the example's bar holds its height (17 December 2026)

The train's gate at af48425b (run 49955667708, webkit 2/4) failed r269b 1 on its first try and passed it on its retry:
".spcrumb 492 -> 440", the 52 px found on f0f27277 and left there as an issue of its own. Its cause, found on the PC:

- The example's bar is drawn by the server before the own-collection note (`cultifolio.demo.own`) can be read, so it
  draws "Add your first plant" and no "Your own collection is kept apart" sentence. The note is read on mount: with '?'
  (the collection had not settled as the example opened) the button goes; with '1' (a grower's own collection) the
  button goes and the sentence comes. A probe of every frame in WebKit on the PC, note '?' at 390 px: the button left
  at 1,052 ms, the page drawn from 448 ms.
- Where the bar's two buttons share a row (390 px in the web face on the PC, 271 of 356 px), the bar keeps its height;
  where they take two rows (390 px in Linux's wider fallback face, 320 px anywhere), it loses a row, 44 px and its 8 px
  gap, and everything under it rises 52 px. A reader sees this, on every page they open in the example, in every engine.
- Why the filter let it through this time: each recorded move took its own clock, so the article's move and the trail's
  in one frame could differ by a millisecond and be read as two frames. The recorder (tests/e2e/helpers/positions.ts)
  now stamps the frame once.
  That reading is an inference from the code: the run's trace and its "article moved" annotation were not opened. If
  r269b 1 retries again with the bar held, that run's trace is read first.

The fix is a held box: app.html, which already reads the session's storage before the first paint, sets
`data-demo-own` by `hadOwn`'s own rule ('1', '0' or '?'), and the bar shows from it what mount will leave: the button
only for '0', the sentence (in the HTML until mount) only for '1'. With no attribute (a browser that ran no inline
script) the bar is drawn as the server draws it; the bar sets the attribute on mount as well. The CSP hash of app.html's
line changes with it (svelte.config.js; r61h).

r269b 3 holds it: inside the example at 320 px, with each note, the article does not move from the first frame, and the
bar says what the note says. On af48425b it FAILED for '?' (article 256 -> 204, the 52 px) and '1' (256 -> 227) in
Chromium and WebKit, and passed for '0'.

