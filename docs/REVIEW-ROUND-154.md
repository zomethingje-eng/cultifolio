# Rounds 154 to 160: the look, for the species page (the look hand-off's rounds 48 to 54)

Built in the clone on 1 December 2026 from the owner's review of how the site looks and reads (the look hand-off, 1
December). The hand-off's rounds are numbered 48 to 58; here they are rounds 154 to 164. Rounds 154 to 160 are one page
and were shown to the owner before they were committed.

The one principle: nothing is removed. Every figure, source, day, chart, table and download the page served at d4e6736
is served afterwards; what changed is where each sits and how loud it is. `tests/e2e/r156a-figures-kept.spec.ts`, written
before round 156, holds every figure with its unit, every source's name and every day of the fixture pages as served at
d4e6736, and fails on any one gone.

## Round 154 (48): the tokens

- **Type:** eight sizes at each width, none under 12 px (`src/lib/ui/theme.css`): labels, source lines and chart words
  12; small text 13; secondary text and controls 15; running text 16; a sub-heading 18; a section title and a tile's
  value 26 (20 on a phone); a big figure 30 (20); the species' name 50 (30). The charts hold their words at 12 px as
  drawn: an SVG's text scales with its frame, so each chart sets its word size from its drawn width.
- **Bands:** plain, sunk, cool `#f1f5f8`, green `#f2f5f0`, warm `#faf6ee`; dark `#172027`, `#18201a`, `#221e17`. The sunk
  band is the theme's own `--sunk`. **A card:** `#ffffff` (dark `#1d201e`), a 10 px corner, a one-pixel soft shadow.
  Controls 8 px.
- **The six measures:** cold `#2f6690`, heat `#b04a22`, rain `#1d7375`, light `#806009`, air `#6b5f96`, ground `#6f5d3c`;
  dark `#8bb8d6`, `#eb9a76`, `#70c4c4`, `#dcbb5f`, `#b4a8de`, `#c9b48c`. Each is 4.5 to 1 or more as text on the card and
  on its band, in both themes. **The mock's rain `#1f7d80` (4.36 to 1) and light `#94700f` (4.09 to 1) did not pass;
  they are darkened**, as the hand-off asked.

## Round 155 (49): the top bar and the footer

- The desktop row is the wordmark, search, Reference, My plants, Today, More and Add; About, Labels and Settings are in
  More at every width (they were in the row from round 105 at 1200 px and over).
- The footer's first line is the site's: "An independent plant reference. Every figure names its source and the day it
  was read. No text about a species is generated." The links are one group. /about/how (#written) says the app is built
  with Claude, an AI coding agent, and that no text about a species is written by it. /about's own sentence is the
  owner's to reword and is unchanged.
- **The phone's empty band above the footer:** main and the footer each kept the tab bar's room, so 140 px of empty page
  lay between the last section and the footer on every page. Main now keeps one section's padding.
- The footer's links, now three lines on a phone, are each a 44 px line high: a link's padding lay over the line above it
  (the keyboard check, WCAG 2.4.11, found About under Formats').

## Round 156 (50): the first screen

- **Desktop:** the photograph at the left, 4 to 3 and covering its box, a 10 px corner, "N photographs ›" on it, its
  credit on one line beneath; at the right the trail, the name, up to three common names, "Also called", the chips, then
  "Habitat in brief" and the actions (the add button filled ("Add one to my plants", as before), Sow seed, Follow, Compare and Share card as quiet links,
  "You grow N ›" where the reader does). The six answers across the width under both, on the sunk band.
- **A phone:** the photograph edge to edge, a third of the window's height (200 to 300 px; 260 at 390 × 844), its credit,
  the trail, the name and the chips (no Köppen), the six as tiles three across and two down, then the brief and actions.
- **A card's face:** its measure and colour, the figure with its unit smaller, one line saying what it is, the page's
  "not measured" or "not read" line, and its source in short. **The rest is in a panel under the row**, closed, in the
  HTML the server sends: the second and third lines, the chart, the source in full with its period and the day read
  (the record's own day for that source), and a link to the section with the working. A tap on a card opens it, one at a
  time; the card is a button that says whether its panel is open.
- **The line under the cards:** "The wild habitat's figures, from N records in M grid cells. How" (with the few-records or
  30 km mark where it applies), and "Tap a figure for its range, its working and its day read." with the units switch,
  whose two sides now read "°C · mm" and "°F · in" (in the year panel too; nothing about how units are seeded changed).
- **Left the first screen:** the facts table (to "What it is"), the records chip (the line under the cards), the strip of
  five small photographs and its pills (the pill on the photograph, and Photographs), "More from here" (Related), and
  "Figures ›" (each panel's link).

## Round 157 (51): three acts, and each thing said once

- The order: What it is; then **Its habitat** (How cold it gets, The year at the habitat, Where it grows wild); then
  **Growing it** (Cultivation, From growers); then **More on this species** (Photographs, Related, Names and registers,
  Literature, The record). Each act's label is small capitals above its first title and is not a heading; every section
  title is an h2 at the section size, each section on its band. "On this page" is grouped the same way, From growers
  with its count of live reports, and stays at the top of the window on a desktop as before.
- **What it is:** the quotation and its credit at the left (the source's name, the licence's name and its link outside the
  fold; the revision, the day and any redirect one tap away), and at the right Family, Described by, Native to with Kew's
  file, the life form in Kew's words and the group.
- **Said once:** Family, Described by and Native to leave The record.

## Round 158 (52): how cold it gets, and the year at the habitat

- **How cold it gets** on the cool band: the subtitle, the four tiles and "Both are the habitat's, worked out from where
  it grows wild: neither is a tested hardiness of the plant." at the left; the chart in a card at the right with its two
  sentences and a short source line; at the foot three folds, "How the USDA zone is worked out", "How the RHS band is
  worked out" and "The grid cell and the correction". Round 148's line on a correction over 800 m stays outside them.
- **The chart's axis (a call, said so it can be reversed):** the bars start at the reader's zero (0 °C, or 0 °F) where
  zero is near the lows: inside their range, or no further from the nearest low than the lows' own spread. Otherwise
  each year is a point. Bars that start at 2 °C overstated the difference between years; bars from zero on a habitat
  whose lows run from −35 to −28 °C would crush them.
- **The year at the habitat:** one toolbar (Compare with, as one control on a phone; My months or Its months; the units;
  Chart or Table), one read-out for one month ("December for you · June at the habitat ● days ● nights ● rain ●
  light"), starting on the current month and moved by a pointer, a tap or the arrow keys, one shaded column through every
  chart; the three charts in the measures' colours; the thin rows as small charts in a row, each with the read-out
  month's figure and its 10th to 90th percentile. Under them one line on whose months are shown, and four folds: the two
  halves in words, the year as one chart, how the rain and temperature rules read it, the climate class and the
  Walter–Lieth diagram, and "How this section is made" as before.

## Round 159 (53): where it grows, photographs, and the rest

- **Where it grows wild** on the green band: the records' map larger at the left with "N open records shown of M in range
  · the climate rests on the P placed to within 10 km"; at the right the world map, the range in Kew's words, Kew's
  climate, **the elevation across the cells as a strip** (10th percentile, median and 90th, from zero to a round number
  above the 90th, ETOPO 2022 and its cells), the densest part, the introduced regions and the flowering. The evidence
  and how regions are named are folds.
- **Found and fixed:** the Ground row said "the range across the cells … not read yet" on pages that hold that range
  (round 137 reads it). Rule 2 the other way: a thing read was said as not read. It now says where the range is.
- **Photographs** on the sunk band: each photograph carries its tag (wild or cultivated) and its credit on the photograph
  itself, always showing; the first of each row large. The credits' line, its day read and "What each licence allows"
  stay under the grid.

## Round 160 (54): no photograph, no climate

- **No photograph:** the native range's close-up, with its open records, takes the photograph's place, 3 to 2, captioned
  "No openly licensed photograph on file · the native range as Kew records it, with its N open records" (on a phone
  "… · Kew's native range"). No letter in a box on a species page.
- **No climate:** no cards and no dashes. One band: its title, the reason in the page's own words for that state (none
  can be derived, pending, a source refused, records not asked), "The six habitat figures are not shown for this
  species.", "How the rule reads it", and where other species of the genus hold a climate, "N other *Genus* have one ›"
  to Related, where those come first. Nothing of theirs is shown on the page (rule 3).
- **"Where it is from"** takes the brief's place on such a page: "Native to **L**. In Kew's words: "…", a "…" of "…"."
  with Kew's file. Fixed words filled by rule; Kew's words quoted and not reworded; each part only where Kew gives it.
  This departs from round 18 d, which gave such a page no block; its title and description are as round 18 d left them.

## Also done, and found while checking

- **The photographs' pills** (All, In the wild, In cultivation) are the Photographs section's and choose what its grid
  shows; they no longer change the lead photograph. The section's subtitle gives the two counts.
- **A page with no climate:** "How cold it gets" and "The year at the habitat" are not drawn; what the climate section said
  is a fold, "Why there is no habitat climate", which the band's "How the rule reads it" opens. Where a source refused,
  the fold is open (no band says that state). "The year" leaves the section row on such a page.
- **The evidence** under Where it grows wild is a fold, drawn open where it says a source was not asked or did not answer,
  or that no record counts (rule 2's statements are not folded away). Its open state is fixed when the page is drawn: as
  a live attribute it shut again after a reader opened it.
- **Related, on a page with no climate:** each tile says "habitat climate" or "no habitat climate"; the ones with come
  first. No figure of theirs is shown.
- **The add button keeps its words,** "Add one to my plants", as the hand-off asks ("today's words").
- **A lead photograph that fails** keeps its "N photographs" pill: the count was the strip's until round 156.
- **The charts' words** (the year panel, the yearly lows, the Walter–Lieth diagram) are held at 12 px as drawn, set from
  each chart's drawn width.
- **At 320 px with 200% text** the phone's "Compare with" select and the six tiles' labels had made the page wider than
  the screen, and so had the front page's Browse table under the larger type; each now wraps.
- The lead photograph's preload and the photograph itself both say 500 px, so a browser never fetches it twice.
- The record's Family, Described by and Native to are said once, in "What it is"; the record keeps Wild records.

## Calls made, said so they can be reversed

1. **Each tile keeps its source on a phone,** by name alone ("CHELSA", "NASA POWER"). The mock's phone tiles had none;
   rule 1 asks each figure's source beside it.
2. **The yearly lows' axis**, above.
3. **The two colours darkened**, above.
4. **The subtitles are Cowork's wording,** used as the hand-off lists them, the owner's to accept or change.
5. **A card is a button over a closed panel** (a `details` in the served HTML whose own summary shows only without
   script): the hand-off asked for both a panel under the row and a closed `details`.
6. **The common names:** up to three with a middle dot, the rest behind "N more". A name that is itself a comma list stays
   whole, as round sixty-two's semicolons kept it.
7. **Moving the source of truth for Family, Described by and Native to** into "What it is" only.
8. **The rule's reading of the year and the months of rain** went into a fold ("How the rain and temperature rules read
   it"); the hand-off named the fold, not what it holds.

## The owner accepted, and can reverse

The first screen says each figure's source by name; its period, the day read and the working are inside the opened card
(accepted 1 December).

## Tests

- r156a (written before round 156): every figure, source and day of the fixture pages as served at d4e6736 is served.
- r154a: no text on a species page under 12 px at 1280 and at 390, every fold open, a chart's words at their drawn size;
  the bands, card and measure colours are tokens with dark values.
- r155a: the row is the three places and Add, About, Labels and Settings in More at every width; the footer's first line
  on every kind of page; /about/how's sentence on the tool; one section's padding above the footer on a phone.
- r156b: the first screen at both widths; the panels in the HTML without script, closed; the not-measured lines outside
  any fold at both widths; a card's panel by pointer and keyboard, one at a time; °F from the first screen; no dash on a
  page without a climate; the native range in the photograph's place.
- Moved (unit): r103c, r108a, r84e, r85e (the cards' words and marks), r62w (the names' separator), r69p (the folds, the six
  panels opened by their cards, and the evidence fold drawn open), r70p and /about/how (the strip of small photographs is gone), r109a (two fewer calls for
  a photograph size), r84u (the panel's day read, a UTC day), r85q (the print fold order and the maps' order),
  r87l, r105b, r63v, smoke-3 (the bar and the footer), smoke-3's strip height (212 px, the scale's 12 px captions).

## Gate and deploy

Rounds 154 to 162 and 164 gated together in the project, from PowerShell, Chromium at two workers, WebKit and Firefox at
one. Five gates failed before the sixth passed, each on a test and not on the site save one:

- gate 1: r82d in WebKit (the field lay under the pinned bar; it is scrolled to the centre first) and r62w in Firefox (the
  licence's cut read by bounding boxes);
- gate 2: a unit test of the search's rate limit, once (passed on the rerun);
- gate 3: r80u offline 3 in WebKit, **a fault in the site**: round 162's offer asked whether posting is open on an offline
  page and its request rejected unhandled. It now asks only where there is a moment to offer and treats no answer as no
  offer;
- a check of its own in WebKit and Firefox in the clone (asked by the owner): r161a's counts read from the server, r87s3's
  day counted in the browser's own day, r161a run in Chromium alone (every engine shares the one server);
- gate 4: r81h, the hybrid table behind the day's index (made again: 649);
- gate 5: r76p strip 2 (the strip's top moves with the words above it; it is held by its gaps, height and tiles), r106b and
  r87s2 2 in Firefox and WebKit (the From growers tab carries the live count once other tests post).

Gate 6, 2 December 2026: 6,759 unit tests, 3,236 browser tests, every test first time in every engine. svelte-check 0
errors in 2,067 files. Committed as 1065f02 and pushed; `node scripts/deploy.mjs` deployed version 8ef60d81 at 09:10 UTC,
live check 24 of 24. IndexNow's key file served; its first announce of 2 December was refused (403), left for the owner
(Cloudflare's bot settings). Round 163 waits for the owner's word.
