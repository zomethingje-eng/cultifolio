# Round 373: how many other places are as typical as the one read (23 December 2026)

From the reviewer's read of round 372 live. The cold sheet's step on the typical spot now says how many other places are as close to
the middle, and that their coldest nights can differ by several degrees. No figure moves and nothing is fetched.

- The count is the climate grid's cells within 0.5 °C of the nearest, less the one shown: an older page's own sentence holds it, and
  a page built from now on writes it (`climate.chosen.alike`), kept spots included.
- `scripts/dev/r373-tied-count.mjs`, over the corpus of 23 December: 48,947 of 51,058 pages with yearly lows have two or more such
  cells. On 3,700 of them all of those on mostly land stand in one NASA POWER cell, so the line says "unless they share its weather cell".
- What the places read is not said yet: 9,476 of the 22,727 POWER cells they stand in are not on the PC (`scripts/dev/r373-fair-squares.ts`).
- "The first known to read it" could be untrue of a page that read the same spot earlier: it now says "since <day> or earlier".
- /about/how names the photographs' rows as the pages head them, and gives the measured spread (59% over 3 °C, 38% over 5 °C, at least,
  since some places' series were not on the PC).

Tests: r373a (unit); r372a 5, r372d and r301c read the new words and field.
