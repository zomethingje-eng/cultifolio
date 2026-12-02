# Round 165: no figure held at a chart's edge (the charts hand-off's 59)

Built in the clone on 2 December 2026, with round 166 (the same five charts' scale), from the owner's question about why
the small charts under "The year at the habitat" look flat. The hand-off was written from the live site (the project was
locked by a corpus step); where it guessed at the code, the code was read.

## The fault

Each of the small charts under "The year at the habitat" (day length, humidity, the dryness of the air, wind and, where
the page holds it, cloud cover) was drawn on one fixed span for every species: 0 to 24 h, 40 to 75%, 0 to 2 kPa, 0 to
6 m/s, 0 to 100%. The panel clamped every figure to that span (`clamp(v, r.span)` in `YearPanel.svelte`), so a month
beyond it was drawn at the edge, at a height that is not its figure. /about/how said so ("A month outside a scale is drawn
at its edge"); it was still a point on a chart that showed a figure the page does not hold (rule 1).

Seen on, as the hand-off measured on the live site and the corpus confirms:

- *Ceropegia sahyadrica*, humidity: 46 to 82% over the year; its months of 76, 82 and 82% drawn flat at 75%.
- *Drosera stenopetala*, wind: 5.2 to 6.3 m/s; its months of 6.1 and 6.3 drawn at 6.0.

**How many pages, from the corpus** (every page with a climate, 45,156 of 58,367 read on 2 December 2026;
`scripts/dev/r165-scales.ts`, bulk-free, read-only):

| Measure | Line past the fixed span | Shaded spread past it | Pages drawing the chart |
|---|---|---|---|
| Humidity | 1,392 | 5,787 | 45,156 |
| Dryness of the air | 1,172 | 3,737 | 45,156 |
| Wind | 874 | 5,958 | 44,914 |
| Cloud cover | 0 | 0 | 39,686 |
| Day length | 0 (0 to 24 h holds every day) | no spread drawn | 45,156 |

**12,725 pages** held at least one figure at an edge (28% of the pages with a climate; the hand-off's sample of 400 had
put it at 2 to 16% a measure, the spread counted apart).

A second fault of the same kind, found reading the code: under "Compare with", a month the reader's figures do not hold
was drawn at the foot of the chart (`clamp(v ?? r.span[0], …)`), a figure of the scale's low end that nobody holds. And
every line in the panel drew straight through a missing month to the next one held. Now a month with no figure is a gap,
the pen lifted (`spath` and `path`).

## The fix

No figure is clamped. Each small chart's scale is made from everything it draws: its twelve months, its 10th to 90th
percentile where the spread is drawn, and the reader's figures under "Compare with" (round 166's rule, which does this by
its first step). The scale widens to hold them, and every point is drawn at its own height.

## Every other chart on the species page, checked

Read in the code, each against what it draws:

- **Temperature** (the year panel): its scale is made from the days' 90th percentile, the nights' 10th, the cold floor,
  the reader's figures and a held greenhouse temperature. It does not take the days' 10th or the nights' 90th, so the
  corpus was read for a band past it: **none** (0 of 45,156 pages). No clamp; nothing changed.
- **Rain** (the year panel): from zero to the 90th percentile and the reader's rain; the whiskers end at the 10th and
  90th. **None.**
- **Light** (the year panel): the 10th and 90th percentiles, the reader's space's mol a day and the other species'.
  **None.**
- **The yearly lows** (How cold it gets): the scale holds every year's low, the mean, the cold floor and the reader's zero
  where the bars start from it. **None.**
- **The small chart inside each of the six answers:** each fitted to its own figures (lowest to highest; the bars from
  zero, or from the lowest where it is below zero). **None.**
- **"Compare with" overlays:** on the three large charts, taken into each scale (above); on the small charts, the fault
  above, now fixed.
- **The year as one chart** (the climograph, folded under the panel) and **the Walter–Lieth diagram**: the climograph's
  scales hold the 10th and 90th percentiles and the extremes; the Walter–Lieth diagram's scale is Walter and Lieth's own
  (10 °C to 20 mm, rain over 100 mm at a tenth), its top set from the highest of both curves. **None.**

The three large charts' scales are not changed (the hand-off: not unless this check found a held edge there; it found
none).

## Tests

- r165a (unit, with round 166's): the rule (a range inside the minimum, one wider, the slide at 0 and at 100%, day length
  0 to 24 h, the reader's figures inside, a missing month not a figure); the panel holds no `clamp(` and no `SPANS`.
  FAILED on 1fe2aa8 (`$climate/small-scale` does not exist).
- r165c (unit, the panel drawn by the server from the four pages' climates as built on 2 December,
  tests/unit/fixtures/r165c-climates.json): Ceropegia's humidity drawn to 82%, its three months above 75% at two heights
  (76 and 82); Drosera's wind above where 6.0 sits, at 6.3; on each page every point of a line and a spread inside its
  chart and at its own figure. FAILED on 1fe2aa8.
- r165b (browser, Chromium and the phone): on Copiapoa cinerea, the test corpus's page with a climate, every point inside
  its chart; compared with Fenestraria rhopalophylla, the other's figures inside the humidity chart. FAILED on 1fe2aa8.
  The browser suite serves a fixture corpus with one climate, so the hand-off's three species are drawn by r165c from
  their own figures rather than in the browser.

## Not done, said

- The hand-off's "axe" check: the repo has no axe (adding it is a package.json change, the owner's). The mark is checked
  through the text a screen reader is given (round 166).
