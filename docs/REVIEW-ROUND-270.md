# Round 270: the species page on a desktop (UX-5 4.3)

16 December 2026. UX-5's round 270, built in its own worktree on round 269 (f201097c) by the first of the two UX-5
sessions (reports\2026-12-16-ux5-plan.md, outside the repo, section 1). The choices below that are not the board's are
in reports\2026-12-16-270-desktop.md (outside the repo), reversible.

## Room

Round 269 left the species page's first download at 285,830 B of its 296,960 B ceiling. This round adds the index, the
rows, the month columns, the phone's tile and the name card's move from 900 px: 287,837 B, 9,123 B under the ceiling (the PC's measure; GitHub's build moves about 100 B
either way).

## What changed

1. **Two columns from 900 px** in the page's frame (the layout's 1,080 px; theme.css is not touched). The left, 400 px:
   the photograph and its credit, the trail, the name, its common names, the identity line, the marks, the six three by
   two, the trust line, the units, the compare row, then **an index of the sections**. The right, 632 px after a 48 px
   gap: "What it is" first (the quotation beside its short list; under 1,150 px the list goes under the quotation in two
   columns), then the brief and the verbs, the year, how cold it gets, where it grows wild, the rows, the record. CSS
   order on one list of sections, so the reading order under 900 px is the phone's and is unchanged.
   `src/routes/species/[slug]/+page.svelte` (`.spgrid`, `.rcol`, `nav.sindex`).
2. **The index**: each row a link with the section's one fact at its right ("record 4.0 °C", "4 registers", "110
   works"), from the closed lines' own input and fields (`indexFacts` in `src/lib/ui/ref/closed-lines.ts`; one input
   block, `lineIn`, for both). A link moves the keyboard to the section's heading and marks the section reached as the
   page scrolls, as the row of tabs did; that row is not drawn from 900 px.
3. **The left column scrolls with the page; its index stays in the window.** The column is 1,746 px tall at 1,280 px
   (Copiapoa cinerea), taller than a laptop's window, so 4.3's "fixed only when it fits" leaves it scrolling. The index
   (about 450 px) stays under the bar from a window 600 px tall. CSS alone: no observer (r214e).
4. **Rows that open in place**: Cultivation, From growers, Photographs, Related, Names & registers and Literature, from
   900 px, closed with their line and a chevron, opened by the heading or the index's link. They are closed before the
   first paint by app.html's line, which now closes a section marked `data-row` from 900 px as it closes every section
   under 700 px (the reader's own opening kept, and an address into the section opens it). The CSP's hash for that line
   is changed with it. `src/lib/ui/ref/fold-rule.ts` (`ROW_QUERY`, `foldsHere`), `Fold.svelte` (`row`).
5. **"How cold it gets" as four figures**: the lowest night, **the cold floor** ("1 night in 100 is colder"), the USDA
   zone and RHS band on one tile, frost. The board's fourth, the hottest day in 100, stays in the Heat panel (the owner's
   note of 15 December, round 280). `Hardiness.svelte`.
6. **The month figures under the chart's months** (UX-5 part 2): from 900 px, under the year's charts, each month's day,
   night, rain and light figures in their measure's colour, in twelve columns at the chart's own x. Hidden from
   assistive technology; the table stays the charts' text. `YearPanel.svelte` (`svg.mcols`).
7. From 701 to 899 px the brief and the verbs follow the compare row (they stood beside the photograph): the plan's
   section 4 foresaw it. Print is as before (one column, the photograph beside the name).
8. "Your plants", in the list beside the quotation from 1,150 px, holds two lines' room from the first paint: it is one
   line before the collection opens and two after, and the brief and the verbs now stand under it (r280a 2 at 1,280 px
   moved "Add one" 23 px).
9. **Cultivation with nothing to compare and Literature with no work are their quiet lines from 900 px, as on a
   phone**; the index links the quiet line, not the hidden section. From growers with a guide but no report shows the
   guide's card under its closed row, as on a phone; with neither, it is a row closed with "no guide or report yet"
   (it still holds the reader's own notes and the write button: GitHub's first gate, below). The first Chromium run
   found it: on Welwitschia mirabilis From growers was a closed row with no line.
10. **All six on the first screen at 1,280 × 900** (the reviewer's reply 6, choice 2, which did not accept the first row
    alone). In the 400 px column the six take the phone's tile: the label, the figure, the short line, the source by
    name; the long line and the notes stay where the phone has them (the panels, the line under the tiles). HabitatLine's
    phone rules, applied from the species page's CSS inside `.top`, so the front page's six keep theirs. A tile is 141 px
    and two rows 290 px (about 470 with the desktop's tile). With it the six ended at 938 px on Copiapoa cinerea, 38 short;
    within the reviewer's 40, so the photograph is 260 px tall from 900 px, not 300, and no lower. The map in the
    photograph's place (Copiapoa humilis) takes the phone's one-line caption, which a phone already shows; its two lines
    left the six 16 px short. The six now end at 898 px (cinerea) and 899 (humilis) in all three engines. The margin rests
    on a name card of 211 px: a longer one puts the second row that much lower (reports\2026-12-16-270-first-screen.md).
    Measured at the coordinator's request on five real pages with the tallest name cards (their dossiers copied into the
    fixtures for one build, then removed), Chromium, 1,280 × 900: the six end over the screen by 69 px (Chrysosplenium
    alternifolium, 34 regions), 84 (Aristolochia australopithecurus), 102 (Mesembryanthemum pseudoschlichtianum), 133
    (Arctostaphylos × coloradensis) and 174 (Conophytum calculus subsp. vanzylii, whose tiles are 157 px). The photograph
    stays at 260; the numbers went to the reviewer.
11. From 900 px the photograph's block no longer hides its overflow (theme.css's `.hero` does; the photograph's and the
    map's own boxes clip them): at the column's half-pixel edge it shaved the first letter of each line of the credit.

12. **The name card heads the right column from 900 px** (the reviewer's reply 7, which turned down both shipping
    reply 6's layout and trimming it: board 27 put the block whose height varies most above the one that must stay on
    the first screen). CSS placement only, no markup moved: `.top` gives way (`display: contents`); the photograph or
    map, the six, the compare row and the index float left in a 400 px column, each under the last; the name card and
    `.rcol` stand 448 px in. A float never starts above a box earlier in the source, so the six start under the
    photograph whatever the name's height, and the source's order (the name before the six) is unchanged. The six end
    at 686 px (Copiapoa cinerea) and 704 (five real pages with a two-line credit), 720 on Conophytum calculus subsp.
    vanzylii (taller tiles), at 1,280 px; on a 720 px window as on a 900. With the photograph at 300 they end 40 px lower;
    260 stays built until the reviewer chooses (reports\2026-12-16-270-trial.md, with the six pages' figures and shots).
    The reviewer's reply 8 accepted the layout and the 260 px photograph; the owner approved the shots. Its three checks:
    `.top`, the block given `display: contents`, is a plain `div` with no role, label or landmark; every first-screen
    test reads "at or above" (≤ 720, ≤ 900), none "above", and the fixtures end at 686 and 704; r103d 1 and r156b 1 say
    what this layout gives, and r156b 1 holds the name beside the photograph and the six under it.
13. With it: the map's long caption is back (it alone says what the dots are); the name's own words are one box in the
    heading, so the author drops to its own line first (`.bin` in `SpeciesName.svelte`); "What it is" has its short list
    under the quotation in two columns from 900 px, each item whole (a real five-line quotation left 190 px empty beside
    the list); "Your plants" keeps two lines' room from 900 px.
14. A layout fixture: `fixtures/dossiers/layout/k2647165.json`, the real page of Arctostaphylos coloradensis (a hybrid
    with a photograph; its name card 93 px taller than Copiapoa cinerea's), served by its slug alone and in no index, so
    the test corpus still counts five species (`src/lib/server/dossiers.ts` reads the second folder).
15. The six's panel links (each panel's summary, for a reader with no script) show until the page is ready, then go,
    and everything under the six rose 216 px with them. With the name card at the right the compare row came onto the
    first screen, and r270b 4 caught it (1,093 -> 877 px, all three engines). From 900 px they are hidden from the first
    frame where script runs (`@media (scripting: enabled)`); a reader without script keeps them (r270b 9).

## Tests

- New: `tests/unit/r270a-desktop-rows.test.ts` (the row rule before the first paint at 390, 701, 899, 900 and 1,280 px;
  the six rows and no other; the index's facts and the fields they read) and `tests/e2e/r270b-desktop.spec.ts` (the two
  columns and the index; the rows closed, opened in place and from the index; four cold figures; the month columns at
  the chart's x; nothing moves from the first frame; the index in the window far down the page; at 800 px one column;
  every index link goes to something shown). r270b starts with nothing kept on the device, as r265b does: the suite's
  contexts start with every section recorded as opened.
- r270b 8 (new, reply 7): on the tall-name fixture the six start the same distance under the photograph as on Copiapoa
  cinerea and end on a 1,280 × 720 screen; r270b 1 and 5 rewritten for the name card at the right.
- Changed for the layout: r103d 1 (all six on every first screen it tries, 1,024 × 768 to 1,440 × 900, and "What it
  is" in the upper half; the brief under them), r87l 9 (the name beside the photograph), r156b 1 and 1b (all six, the photograph, the name and "What it is" at 1,280 × 900), r84e 2 (three by two), r265b (the rows on a desktop; 800 px all
  open), r219b 3 (the index's link), r82u 2 and 6, r87s2 2, r241b 6 and 8 (the row of tabs, read at 800 px), r208b 4
  and 5 (Copiapoa cinerea, whose close-up is still more than two screens down), r265c (the shared input), and the
  verbs' selector (`.lead .acts`, outside `.top` now) in r186b, r269b, r67v, r84e, r85e and smoke-3.

## GitHub's first gate (456ae364): failed

The PC ran round 270's own 26 spec files in five projects, not the whole suite; the gate found what the layout reached
beyond them, each failing on its retry too:
- **From growers under its quiet line from 900 px** (r141b 1, r161a 3 and r172b 4 in Chromium, r141b 1 in WebKit and
  Firefox, r257d in Chromium and WebKit). This round had made a From growers with no guide or report its quiet line on a
  desktop too, as round 265 made it on a phone. The section is not empty then: it holds the reader's own notes, their
  waiting report ("Only you can see this."), the genus's reports and "Write a report on your plant", all hidden under
  "no guide or report yet". From 900 px From growers is a row again whatever it holds, closed with "no guide or report
  yet" when it has neither; the index goes to it. Cultivation's and Literature's quiet lines stay: their rules already
  count what they hold.
- **r194b 2** compared the front page's six with the species page's by their whole text; the species page now draws
  the phone's tile from 900 px, with the short words under each figure. It compares each card's label and figure.
- **r270b 4 in WebKit on Linux**: the same 35 px (912 -> 877) as on the PC's WebKit. A fallback face 2 to 8% wider
  than Source Sans broke "2–35 DLI" before its unit until the web font came. The PC's first reading (a gap of WebKit on
  Windows alone, worked round in the test) was wrong, and is withdrawn: from 900 px each figure keeps to one line, and
  the tile's sides are 8 px, not 10. The widest a habitat gives, "57–100 %", is 108 px in Source Sans and 117 in the
  widest fallback, inside the card's 126. The test is strict in every engine again.
- **The phone's quiet line hid the same, since round 265** (the coordinator's ruling: a live fault, fixed here). From
  growers is its quiet line only when it holds nothing for this reader: no guide, no report read, the reports read at
  all ("could not be loaded" is not "none"), none on the genus, and nothing of the reader's own. FromGrowers says the
  last (`holds`, bound): their waiting report, or a plant of it in their record, growing or lost, for which "Write a
  report on your plant" is theirs. r270c 1 (a reader with a plant of Welwitschia mirabilis has the section and its
  button) FAILED with the old rule put back in this worktree's build; r270c 2 holds the quiet line for a reader with
  nothing. A reader whose device finds a plant or a waiting report after the first paint sees the line give way to the
  row, below the first screen.
- The six's 2 px narrower sides and one-line figures are for the reviewer's next bundle; the coordinator ruled no look
  before the merge.
- Before the second push: every spec that loads a species page or the front page (174 files) in Chromium on a desktop
  and a phone (1,183 passed; r208b 8, the front page's known fault on main, and r85k 3, the add form's picker under
  load on /plants, 10 of 10 alone), then the 26 changed ones in WebKit and Firefox (477 passed); svelte-check 0 errors;
  the unit suite 8,347 passed.

## Found on the way

- The cold section's zone tile read "USDA zone ·RHS band" and "9b ·H2": Svelte drops a space at the end of an `{#if}`
  block, and r241a 1 caught it in the unit suite. Now `·{' '}`, as r241a asks.
- Unit tests this round's layout moved: r86w (the name's words now in `.bin`, closed before the author's space), r87s2 1
  (Names and registers is a closed row on a desktop, opened before the parents are read), r270a 2 (that the other
  sections stay open is held on the page by r270b 2, the record added; a source-text check would raise r85q's ceiling),
  and r270b 4 waits for the fonts and photographs rather than 1.5 s.

- Under 900 px the same panel links show until the page is ready and then go, moving what is under the six by about
  216 px. Nothing on the first screen moves there today (it is below it), so this round leaves it; a follow-up for the
  layout audit.

- Round 269's gate on GitHub failed on r106c and r156a ("352 wild records") and r269b 1 in WebKit on Linux; fixed on
  round-269 (abf70463), its record says how.
