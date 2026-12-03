# Round 168: Where it grows wild evened; the front page's photograph opens the species; tips over the cards

Built in the clone on 2 December 2026, from three things the owner pointed at that day, with screenshots.

## 1. A tip in the six answers stretched the row (HabitatLine.svelte)

"When I hover over DLI it produces this look": the meaning of "DLI" laid out inside its card, and every card of the row
grew to hold it. Round 156 made a dotted word inside a card relative and above the card, so it takes its own pointer;
the same rule also made the tip relative, which put it in the card's flow. The tip now keeps the position it has
everywhere (absolute, under the word) and only rises above the cards. Measured in the clone at 1280 px: the cards 140 px
and 160 px tall with the tip open and shut; the tip drawn over the next card.

## 2. Where it grows wild, "a little more symmetrical" (the species page)

Welwitschia mirabilis at 1440 px: the large records map at the left ended, and under it a screen of empty space while
the small world map, Kew's range in words, Kew's climate, the elevation strip, the densest part and the flowering ran on
at the right. Now, from 900 px:

- the two maps side by side, their cards ending level (the small map's card stretched to the row);
- the records' line ("152 open records shown of 623 in range ...") under both;
- the short list across the width under both, in two even columns (Range in Kew's words and Kew's climate; the
  elevation across the range and the densest part; introduced, where Kew records it);
- the flowering under the list, across the width;
- the evidence and the other folds as before.

Below 900 px everything stacks as before, in the same order. Nothing is removed: every line, source and day of the
section is in the same words; only where it sits changed. The smoke test that names "Densest part" still finds it.

## 3. The front page's photograph left Cultifolio (src/routes/+page.svelte)

"Clicking on the main image goes directly to iNaturalist, it kind of feels like it should take you to that species
page ... because clicking on it takes you immediately out of Cultifolio" ("which is ok when you're in a species page").
The day's photograph on the front page now opens the day's species page, as the catalogue's tiles do. The photograph's
source keeps its link: the credit under it names the photographer, the licence and "via iNaturalist", and "iNaturalist"
is now the link to the observation (rule 4: credited as the licence asks, with where it came from). A species page's
photographs keep linking to their sources, the owner's word.

## Tests

- `tests/e2e/r168a-tidy.spec.ts`: 1, a pointer on "DLI" opens its meaning, absolute and seen, and no card's height
  changes; 2, at 1280 px the maps' cards begin and end level, the list under both and as wide as both, in two columns, the
  flowering under it; 3, the front page's photograph links the same species page as "The whole page for", and the credit
  links its source. On dcee503: FAILED, every test.
- Moved: r87p 3 and r87rec 2 (/changes opening on round 168, whose three lines come first in "Changed lately").
- Found by the project's gate (2 December, 22:30 UTC) and fixed before commit: r87l look 8 read "the" link to the
  species in the front page's lead, and there are now two (the photograph's and "The whole page for"): it reads the
  latter, and checks the photograph's too. r168a 1 in WebKit: at 800 px the tip's middle fell 6 px below the screen and
  the point read was no element; the word is brought to the screen's middle first. r127b 2 in WebKit (not this round's;
  passed on its retry): the Windowsill click landed before the row took it and Nothing stayed pressed for the whole
  minute; the test clicks until the view reads pressed, then tests the view as before.
- In the clone, Chromium desktop and phone, no retries: r168a, r103d and smoke-2 (31 passed); every browser test that
  reads the section's or the front photograph's markup (188 passed); the unit tests that read the page sources (975
  passed).

The gate ran on rounds 167 and 168 together: the commit message says its result.
