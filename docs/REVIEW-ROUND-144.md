# Round 144: how much stands behind each figure (GROWERS round 42, a to c)

The growers' hand-off, its round 42's first three parts, built in the clone on 30 November 2026 on rounds 138 to 143.
Part d (the lens saying where the reader's figure sits) moves the site's "no verdict" line and waits for the owner's word.

## Done

- **Each answer's count** (42 a, `src/lib/ui/ref/HabitatLine.svelte`): each of the six answers' source lines says how much
  stands behind it: "CHELSA · 40 cells" for a figure read across the range (areas, where the records are placed only to
  within some km), "NASA POWER · 1 typical spot, 40 years" for one from the daily extremes, Heat both, Ground its own
  count of cells, or "1 typical cell" where only the typical cell's elevation is held. A page whose record has no
  elevation keeps "ETOPO 2022" with its dash and no count. The header's "from N records in M grid cells" stays.
- **How often a year fell below the line** (42 b, `belowZone` in `src/lib/ui/ref/year-lows.ts`): under the yearly lows,
  "In 39 years, the lowest night fell below 4.4 °C, the lower edge of zone 11a, in 1." The line is the lower edge of the
  habitat's own USDA half zone (1a from −60 °F, each half zone 5 °F), in the reader's unit (°F exact, °C to a tenth); the
  years are those with a low. A count of the bars drawn: no curve, no return period. No line where there is no zone (a
  series too short for one) or the zone has no lower edge of its own (below 1a, above 13b).
- **Day to night** (42 c, `src/lib/ui/ref/day-night.ts`): the year panel's table column "Apart", in whole degrees, is now
  "Day to night", to a tenth (Welwitschia mirabilis' January: 29.0 less 16.4, 12.6), and the CSV has it as a column
  (`day to night °C`), with cloud cover too where every month holds it (round 137 drew it in the table and left it out of
  the CSV). The note under the table and the CSV's first line say it is the difference of the two medians, not a median
  of each cell's difference.
- **The chart's labels:** where the mean and the cold floor are close, their labels at the right were drawn over each
  other (Copiapoa cinerea's 6.2 °C and 6.5 °C); they are now spaced a line apart, the lines left where they are. The
  coldest year's figure, drawn over the bars beside it, has a halo in the page's colour.
- /about/how (the six answers' sources, `#below-zone`, `#day-to-night`) and /changes.

## Calls made, said so they can be reversed

- **No thin row for day to night in the panel** (optional in the hand-off): the Air answer gives its range already, and
  the panel's thin rows are each a measure of its own; the table and the CSV hold it.
- **One decimal for day to night,** where the day and the night are shown in whole degrees: rounding each first would
  print 29 less 16 as 13 where the medians give 12.6.
- **The count of years is of the years with a low,** the bars drawn, as the caption counts them.

## Not built (the owner's call)

- **42 d, the lens saying where a figure sits.** It changes /about/how's "gives no verdict" to "says where your figure
  sits in the recorded range"; the hand-off asks for the owner's word first.
- **A middle-half band** (25th to 75th percentile): not asked for; it needs every climate read again. If round 43's trial
  leads to a pass over every climate, the reader could take the two percentiles in the same pass: to be asked then.

## Tests

- r144a (unit, 3): the count below 10b's 35 °F (1.6 is below 1.667 °C, 1.7 is not), a gap no year, 1a's and 13b's
  edges; none with no zone, below 1a, above 13b or 14a; day to night 12.6 (22.7 °F). FAILED on 5dd35f4.
- r144b (browser, 2): Copiapoa cinerea's six sources against its dossier's cells and years; the line under the lows
  against the bars and the zone worked from the dossier; the table's column and the CSV's against the dossier's months,
  the note. FAILED on 5dd35f4.
- Moved: r103d 1 and r87 look 9 (the sources with their counts), r85e 4 (the column's name).

## Gate and deploy

With round 141's: see docs/REVIEW-ROUND-141.md, "Gate and deploy".
