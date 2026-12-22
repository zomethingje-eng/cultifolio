# Round 361: the position bars (stage 3 of the first-visit rework)

Under each of the six figures on a species page, a bar shows where the place sits among the species with a habitat climate
here. The figure's sheet, and a screen reader, say it in words: "Wetter than 82 in 100 species with a habitat climate here.
56,012 species counted." The line under the six says among how many species.

- **The count** is round 356's `positions.json`, 99 cut points a figure, written with the index. A page's place is the
  whole part of 100 × the species strictly below ÷ the species with the figure, so it stops at 99.
- **What is ranked** is named where a card shows more than one figure: light and humidity by the average of their twelve
  months, cold by the average coldest night of the year among the species with yearly lows.
- **Ground** ranks the median elevation, which is what the card shows. Round 356 had taken the typical spot's.
- **No table, no bars.** With an index made before round 356 the page draws none and says nothing of them. So an index made
  on this code goes up before the deploy, or the bars wait for the next one and /about/how is early.

Tests: r361a (unit), r361b (browser).
