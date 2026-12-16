# Round 274: My plants in the new order

UX-5 6.1 (board 29's first three frames) with amendments 3 and 14; UX-5 session 2, branch round-274 from main
da54ee79. The plan is docs/PLAN-274.md. A plant's record (6.2) and Today (6.3) are round 274b.

## What a reader sees

**First visit, nothing added.** The head says "A record of your own: plants, spaces, seed batches and a log. Kept on
this device unless you turn on sync. No account is needed." (kept on a phone too). One main button follows, "Add your
first plant", across the column, with "Type its name. Half a minute." under it; the head has no second "Add a plant".
Directly under it a card, "See it with plants in it": "An example collection of 12 plants in 4 spaces. It is kept
apart from your own, and leaving deletes it." and "Show the example collection". Then "Other ways to start" (Photo
walk, Import a list), "What you get" (the same three lines) and the sync line. The example's button was 713 px down;
it is now on a 390 by 844 phone's first screen.

**With plants, on a phone.** The count under the title: "12 growing · 4 spaces · 1 batch" (spaces and batches only
when there are any). When Today has something to look at, a line under the head, "**1 to look at today** · Kitchen
windowsill", on the warm ground, leads to Today; it counts as Today counts (each growing plant once, due by its rhythm
or not seen at a stock check) and names the one space, else how many. Then the tabs, the search with the filters'
funnel at the end of its row, the chips on one row that scrolls sideways, and one row of controls: sort, space and the
three views. The rows: a 52 px thumbnail (the plant's own newest photograph, or a quiet camera tile), the number in the
mono face, the name (wrapping to two lines if it must), and one line "{space} · {watered}", the watered words first and
in the warm ink for a plant past its rhythm; Water beside it. Under the list, "12 of 12 shown · Select several".

**On a desktop, from 1,100 px**, with two plants or more: a left column of 240 px holds the head, the counts, "Add a
plant", the line to Today, then "Spaces" (All spaces, each space in walking order with the growing plants in and under
it, inner spaces indented) and "Show" (the states the chips offer, then Wanted and No longer held as links). The chips
and the space select give way to it; the choices are the same and go in the address as before. From 900 px the rows
are columns under a heading row (Plant, Space, Watered): the space with its parent ("Greenhouse › Bench 1").

## Decisions

- **Round 274 is 6.1 only.** Amendment 14 numbers 274 My plants and 275 a plant's record and Today; the session's plan
  file had 274 as all of part 6, to split if it grew past one gate. It did (the list's tests alone are 35 files), so a
  plant's record and Today are round 274b, after this.
- **The filters.** The board's phone frame has no "Filter" line ("the stray Filter label goes") and draws sort, space
  and views on one row. Four controls do not fit 358 px with the space's name readable, so the filters' disclosure is a
  funnel at the end of the search's row (its name, "Filter", is in the summary for a screen reader, and in words from
  641 px); open, the filters take a row of their own under the chips, and the search row stops being sticky so they do
  not ride over the list. The `<details>` stays, so r69p's disclosure check and r209b's address rules hold.
- **"Select several" at the foot.** As the board draws it. Pressed, the selection's own head takes over above the list
  with "Done selecting" focused, as Select did. The head is scrolled into view before it is focused: WebKit does not
  scroll to an element focused from below it, and left the page at the foot, where the select bar, sticky within the
  list, stood 425 px above the window's foot (r62a P3 in WebKit).
- **The thumbnail.** The plant's own newest photograph or a camera tile. The species photograph is no longer in the
  rows, even with the reference's photographs switched on (the owner's approval: a list of third-party thumbnails
  would need a credit on each); the grid view keeps it, marked "ref", and the offer to switch them on is shown with
  the grid only.
- **The count.** Spaces and batches are left out at zero ("3 growing", not "3 growing · 0 spaces · 0 batches").
- **The line to Today** is the plants Today counts in `todo`, computed from the collection's own readings (`isDue`,
  `unseenWhy`), so the two cannot disagree; r274b 2 reads both pages. It is set in the system's face, as the backup
  line is, and kept to one line: it is drawn with the list.
- **The two columns are no boxes below 1,100 px** (`display: contents`). As boxes, the list's column moved whole when
  the head's count line arrived with the list: r85u read 0.025 where main's tabs moving the same 22 px read 0.003. That
  22 px move is main's own and is left as it is.
- **Sync clause** (amendment 3): the first lead says "Kept on this device unless you turn on sync", as the live wording
  does.

## Rule 5

- /about/how #one-home: the line to Today, and the left column on a wide screen.
- /about/how #plant-views: the rows' thumbnail (own photograph or a camera tile, never the species one), the space and
  the watering, "Select several" at the foot.
- /about/how #first-ways: one button, Add your first plant, the example under it, then Photo walk and Import a list; the
  top bar's + named in full.
- /about/how, the example's line: the "ref" mark is on the grid's photographs; the rows show a plant's own only.

## Tests

- r274a (unit): the count's words; the line to Today counts what Today counts, each growing plant once, and names the
  space or how many; the example card's counts are demo-seed's (12 plants, 4 spaces); the first lead's sync clause and
  the other ways. FAILED on da54ee79 (no my-plants-head.ts, no OTHER_WAYS).
- r274b (e2e): the first visit's order, with the example's button on the first screen and no second Add in the head;
  with plants on a phone, the count, the line to Today and Today agreeing, the rows (camera tiles, no species
  photograph with the reference's photographs on, the watered words first when past the rhythm), one row of controls,
  the funnel on the search's row and named "Filter", "Select several" at the foot; on a desktop the left column (spaces
  indented, states, a space chosen there holds the list and the address) and the rows' columns; no line with nothing to
  look at. FAILED on da54ee79.
- Moved with the page: r119b 1, r63v V2 (the first way is the page's own button), r121b 2 and 4 (the space select is a
  phone's: set to 390 px), r183b 1 (the sort, not Select, on the row) and 5 (#first-add is the ink-filled action), r206b
  2 (the rows' camera tile; the grid's small size), r60 1, 5 and r61a G8, r66y (the count's spaces), smoke-3 round fifty
  (the search with the funnel, the sort with the views); unit r183a 6 (Select at the foot), r221a (OTHER_WAYS), r87p (the
  changelog by day, as round 272).
- Not this round's: on main's own build (da54ee79, a worktree beside this one) r78m desktop, r208b 8, r61a a11y-perf 7
  ("Wanted form 422>320" at 200% text) and smoke-2's "own pages and outside hosts" fail on a first try and pass on retry
  here too; they are recorded for the coordinator, not changed.

## Checks on the PC (16 December, under the ecoregions fill's load)

- Unit suite: 8,328 passed, 12 skipped, after r109a's count (the rows' square call left; the photographs wanted are the
  same, the front page and catalogue still ask the square). svelte-check: 0 errors (main's 2 warnings, plants/[acc]).
- The 35-file e2e list: chromium and phone 390 passed, then the five it failed 93/93 after their fixes; WebKit,
  phone-WebKit and Firefox 659 passed, the 12 failed re-run at 2 workers (1 per WebKit and Firefox) all passing but
  r62a P3, which the scroll-before-focus fix answers (the select checks 50/50 in all five projects); r274b, r183b, r206b
  and r60 99/99 in all five after the desktop rows' last fixes. The heading row's own rule was dropped after that run (CSS
  only).
- Species page 296,760 B (main 296,755): this round adds nothing to it; it pushes after round 269 is on main for the
  room GitHub's build needs (300 B or more on the PC's measure).
- Shots: ux-handoff\shots\ux5\274-{first,plants}-{390,1280}-{light,dark}.png; heights in 274-heights.md (390 px: first
  visit 1,656 px, two plants 1,181 px; 1,280 px: 1,351 and 1,002 px).

## The gate's finding (16 December)

GitHub's gate on 82aa40e7 failed one test in chromium, webkit and firefox: r241b 4, the space picker's contrast in the
dark theme, waited for `#plants-space`, which from 1,100 px this round no longer draws (the spaces are the left
column). The test now sets 1,000 px, where the picker is the one it measures; r241b and r122b (the other reader of the
picker not run before the push) pass in all five projects. The checks run passed.

# Part two, round 274b: a plant's record and Today (UX-5 6.2 and 6.3)

Branch round-274b on round-274, so the two go to main together; one changelog entry (274) holds both, as the changelog
keeps one entry per numbered record. The plan is docs/PLAN-274b.md.

## What a reader sees

**A plant's record.** The species photograph (when the reference's photographs are on and the plant has none of its
own) has "Species photograph · add your own" over its foot, and its credit on a line under it. The number is its own
line above the name, in the mono face, still in the heading. Water, Photo, Record… and the species page share one row
(the species link left the card's corner; "···" stays beside the name). The first steps, Since watered and Size, and
"On {space}, against its habitat" are as they were. "This month at the habitat" is a card: the month there and its
turn, then three tiles, Days, Nights and Rain, each edged in its measure's colour, then the source and "Its year at the
habitat". Below, each section is one line that opens in place: the Log (its count and latest entry), the Photographs
(how many, or "none of your own yet"), the grower's report, Medium and pot, Notes, Cold nights and the rest, Where it
came from, No longer held…

**Today.** The same order and words. A due plant's days are in the heat colour. "This month at your plants'
habitats" draws days, nights and rain in their colours. With no location set, Frost watch is a card: "The nights ahead
at your location: the coldest forecast, and any weather alert in force.", "Use my location" as its button, "Or find a
town", then the reason and Settings.

## Decisions

- **The Log opens itself on a line written from the page**, and the Photographs on a photograph added: a grower who
  presses Water or Record… sees the line. A count taken once the page is drawn is the baseline, per plant, so the page's
  own first load (and another plant's) opens nothing.
- **Notes after Medium and pot**, always: they came before the photographs when there were any (round sixty); with
  the rows closed a place costs one line, and the board puts them there.
- **"Medium" is "Medium and pot"**, as the board names it; the row holds the pot.
- **Identity and Where it came from stay two**: the board's "Identity and source" merges them, but Identity is its own
  record with its own form (round 124), and no sentence changes in this round.
- **The frost card keeps the site's own privacy sentence** (the position rounded to about a kilometre, to MET Norway
  through this site). The board's "only the one-degree square around it is asked of this site" is the species page's
  comparison's, not the forecast's.
- **"Or find a town"**, round 272's words: "place" is never a grower's space (r74), so a town is a town.
- **No layout shift**: the credit's line has a fixed height that the hold has too (284 px on a phone, 344 px beside
  the card on a desktop); the tiles wrap at 200% text rather than push the page sideways (r67h engines 3, smoke-4).

## Tests

- r274c (e2e, new): the record on a phone (the number's line, the actions row with the species page last, the month's
  tiles in their colours, the Log and Photographs closed with their lines, the rows in order, Water opening the Log on
  its line); Today's frost card with no location ("Or find a town" opens the search focused); a due plant's days in the
  heat colour. FAILED on round-274 (a011aed4).
- tests/e2e/helpers/record.ts, new: `openRow(page, 'log' | 'photos')`, for a test that reads a row on a page it has just
  opened.
- Moved: r125b 2, r203b 1, r87s3 2, r87t2 (the photo walk; `#photos .phgrid`), smoke-1 (benches, photos, backup, the
  two syncs), smoke-3 (twenty-three, twenty-nine, forty-nine) open the row first; r62a grower and smoke-2's forecast
  read the frost card's words; r107b opens the town search from "Or find a town"; r179b 3 reads the month's card; r183b
  4 the photograph's label and its credit line; r62ba the frost card's markup (unit, a source test kept as it was, its
  pattern moved).
- Moved after the rebase on 7023ec5f (Chromium, desktop and phone, D26): r64w 2 opens the Photographs after its reload;
  r78m and r79f read the species link's hold in the row of actions (`.quickbar .skelbtn`), and r78m reads the page once
  it has started, as r79f does; r80u 2b's box holds the photograph and its credit's line under it.
- GitHub's gate on 648f8cd9 (the train, 274 with 274b): r274c 1 passed only on its retry, in chromium and phone: its
  `top()` measured a row below the card before the collection had drawn it (a null box). It now waits for the row to be
  visible first (D15); 25 of 25 runs in Chromium desktop and phone (`--repeat-each 5`, no retries).
