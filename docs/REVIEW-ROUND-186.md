# Round 186: the species page on a phone

Built on track B on 4 December 2026, from the review hand-off's round 71 (batch 5): the year's charts on a phone, the
six cards, the top bar, the tablet, the reader's own plant, the photographs, print and the small faults. Where a finding
and REVIEW differ, REVIEW is followed.

## What was done

1. **The year's charts in boxes of their own under 500 px** (71.1, 71.2; `YearPanel.svelte`). The charts were 600 units
   scaled to the width, so a 358 px panel drew temperature 77 px tall with six ticks touching. Under 500 px each chart
   is drawn to its own height: temperature 150 px, rain and light 110, at most four ticks, the tick column 38 px, one
   row of single-letter months. The habitat's month is left to the read-out. Wider, nothing changes, except that the
   month row is one line high where there is no second row (an empty band of 14 px under it).
2. **The lowest nights' chart** (71.1; `YearLows.svelte`) under 500 px is 150 px tall with its two annotations as a key
   above the plot ("mean −3.2 °C, zone 9b", "1 night in 100 is colder", each with its line's dash), not squeezed beside it.
   Before it is measured (the server's HTML) a phone's chart is given that room, so it does not grow under the reader once
   the page runs: drawn wide and redrawn taller, it moved a page opened at #s-climate back to "How cold" (r82u 6).
3. **One line of controls on a phone** (REVIEW 71): My months or Its months, the units and Chart or Table. The units
   read °C and °F there (their names, "°C, Celsius and millimetres", unchanged). With the text at 200% the three groups
   wrap rather than overlap or widen the page (r62ba N10, r67h 3, r80u 2, r86m 3).
4. **Each small chart prints its scale's two ends** at its right edge (71.12); "wider scale" is gone. The ends are the
   figures the line is drawn on (`data-lo`, `data-hi`), to the measure's own decimals.
5. **The site's mark on detail pages** (71.6; `+layout.svelte`): beside Back at 390 px and on an upright tablet, the
   mark alone, the word read by a screen reader and not drawn. Under 360 px it is left out as before: at 320 px it pushed
   the top bar's + 20 px off the screen (r87s3 3).
6. **One line under the six cards** (71.6; `HabitatLine.svelte`), after the line of records and before the units:
   "Cultifolio is a free plant reference. Every figure names its source, and your own plants stay on your device unless
   you turn on sync." linking /about. REVIEW's line ends "stay on your device"; /about says "unless you turn on sync",
   so the line says it too (rule 5).
7. **The soil's "not read yet"** (71.16, REVIEW 71) leaves the first screen: off the Ground card and the line of
   sources, said in the Ground panel. 71.16 asks it off the first screen; REVIEW names the line of sources and the panel;
   both are met.
8. **A card's panel opens in view** (71.3): scrolled the least that shows it (`block: 'nearest'`, no motion where the
   reader asks for less); Escape closes it and puts the focus back on its card; each panel is named by its card.
9. **44 px targets** (71.10, 71.11): under a finger a chip and each of its halves are 44 px tall, the value at least 24
   px wide; a dotted word ("DLI") takes 44 by 44 px as an invisible margin; the trail's family and genus 44 px; on /region
   every region's link a 44 px row on any touch screen, the headings' links too. The six cards were already one button
   each, the whole card.
10. **An upright tablet** (71.9): from 701 px the top is two columns, the photograph 320 px wide beside the name to
    859 px and 500 px from 860 as before; the image's `sizes` says so ("(max-width: 700px) 100vw, (max-width: 859.98px)
    320px, 500px"), and the lead's preload the same. At 820 × 1180 the name and the six cards are on the first screen.
11. **A species you grow** (71.5): "You grow 1 · 2026-0001 ›" in the trail's line (three numbers at most and "+N", as
    before; each number 44 px under a finger), drawn on the device once the
    collection opens (a line every visitor has, so the first screen does not move for a stranger), and the black button
    reads "Add another".
12. **The similar-habitat tiles carry their figures** (71.4, 71.16): record low, rain a year and season, by the function
    the search rows use (`rowFigures`). The card files and the index's lookup carry the three figures from the index
    entry (`figuresOf`); a card file written before holds none, and a tile then shows none, never "none". The same tiles
    under "Other <genus>" show them too.
13. **The photographs without a hole** (71.8; `Photos.svelte`): four across on a wider screen, each kind's row a whole
    rectangle. The finding's fixes raise the count shown (six or nine a kind); four a kind is the owner's (round 136), so
    the count stays and the large first tile goes.
14. **Print** (71.15): the year's controls and "Tap a figure" are not printed, nor the line of what the site is; the
    photograph is 300 px wide beside the name, its credit under it.
15. **The small faults** (71.13, notes section 19): no Literature band on a page with nothing in it; a list of regions
    longer than ten shows ten and "N more" (the rest in the HTML, shown without scripts and on paper), and the Evidence
    fold says the count of introduced regions with a link where it repeated the whole list; the one-chart view in the
    panel's colours (days, nights, rain and light); a row's label in the Under lights table takes its row's thin rule,
    the head's ink rule staying the head's; the "On this page" strip back at its start when the page is back at the top.
16. **Spacing** (71.14): 12 px under "Write a report on your plant"; with no summary, "What it is" sets its facts in two
    columns across the width.
17. **A browse tile's refusal on hover** (the coordinator's note on 1ed3c7c; rule 2): a tile's and a table cell's
    "climate not checked" or "climate not asked" says why on hover, "a source refused or did not answer", as the old
    catalogue's tile did; smoke-2 reads the title again on Refusia's family page (it stopped in the gate's fix).

## Rule 5

/about/how: the figures at the top (#site-line: the line, the panel scrolled into view, Escape), the Ground card's soil
said in its panel, the small charts' printed ends (it said "wider scale"). The species page's own "How this section is
made" says the ends too. All inside folds: visible words 7,245, under r85a's 7,250.

## Pushed back, or left

- **"Where this page came from" on a page of its own** (71.7): the table is one closed fold, a line before it is opened,
  so moving it saves no length in the default state the finding measured; its summary lines (`RecordParts`) are over it.
  37 tests read it on the species page. Left.
- **The second map on a page with no photograph** (71.13, "not rechecked" by the second reader): the lead map and the
  records' map are the same drawing, but the section's caption, the evidence and the offline tests (r77c, r83w) read the
  lower one. Left for a round that redraws the section.
- **"Other <genus>" arrows on a desktop, and the share card's preview** (71.13): a scroller's controls and a preview
  step are their own change. Left.
- **The world map's empty card** (71.14 b): the cards end level at the owner's word (round 168); filling the second one
  needs the map drawn to the card's height. Left.
- **Today's empty band** (71.14 d): Today is the tracker's page (track A's). Passed on.
- **A strip of thumbnails and an on-site viewer** (71.7): the owner decided against both (REVIEW).
- **The soil, rain days and IUCN's category** (71.16): the owner's decisions, as REVIEW lists them.

## Pages

Everything is read at serve: no rebuild. The tiles' figures need the card files written by the next `--index` (the
index held whole carries them now); until then a tile shows its name and photograph as before. Batch 4's plan
(`scripts/corpus-plan-r180.txt`) runs `--index`, so it writes them.

## Tests

- `tests/unit/r186a-phone-species.test.ts`: the card files and the lookup carry low, rain and season, and the row's words
  are made from them; on Ceropegia sahyadrica each small chart's printed ends are its scale's, "wider scale" nowhere;
  the site line, its link and /about's sentences, its place between the records and the units; the soil in the Ground
  panel alone; each panel named by its card's button; a browse tile's "climate not checked" and "not asked" say why on
  hover.
- `tests/e2e/r186b-phone-species.spec.ts`: at 390 px each year chart at least 100 px tall (temperature 140 or more),
  four ticks or fewer, no two words overlapping, one row of letters, the lowest nights' key; the controls on one line;
  a tapped card's panel inside the screen, Escape closing it with the focus on the card; the mark and Back, the site
  line; at 820 × 1180 the name and the six on the first screen, the photograph 320 px; a plant added, "You grow 1 ·
  2026-…" on the first screen and "Add another".
- Moved: r156b 4 (the soil in the Ground panel), r165a 6 and 7, r165b 2 and r165c 1 (the printed ends, no "wider
  scale"), r103c (the site line between the records and the units), smoke-3 (the lead's `sizes`), r67v V1 (the example
  grows Copiapoa cinerea, so its button reads "Add another").
- Moved in the whole Chromium run: smoke-1, smoke-3 (six plants, no sideways scroll), r61w, r73p and r81u 5 read "You
  grow" in the trail's line (`#you-grow`); r75g 1 and 2 read the Native cell's count of introduced regions and the
  folded list, every region one press away; r186b 5 measures the photograph's column whether or not its file loaded.

On ac7a199: r186a FAILED (no figures on a card; no printed ends, "wider scale" on four of Ceropegia's charts; no site
line, the soil on the Ground card and the line of sources); r186b FAILED (the temperature chart 77 px tall with six
ticks at 390; the controls on two lines; the panel below the screen; no mark at 390; the name at y 706 at 820; "Add one
to my plants" and "You grow" below the first screen).

## The gate

Not yet run: held for the coordinator's app gate on main.

## Escape in Safari's engine (after the merge gate on ef719d8)

The coordinator's merge gate on main at ef719d8 failed r186b 3 in WebKit and phone-WebKit, every run (6 of 6), and
Chromium passed it. Escape did not close the Ground panel: the handler sat on the six cards' section, and Safari does not
focus a button that is pressed, so after a tap the focus was on the page's body and the keydown never reached the
section. A real fault for iPhone and iPad readers with a keyboard, not only the test's. The fix (HabitatLine.svelte):
Escape is heard on the document while a panel is open, and an Escape another part of the page took (a term's tip
stops it) is left to it. r186b in Chromium, WebKit and phone-WebKit, five runs each with no retry: see the commit.
