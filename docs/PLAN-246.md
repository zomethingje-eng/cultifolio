# Plan 246: a figure and its unit never split across a line (begun 9 December 2026)

The second review's WebKit and Firefox pass, 5: at 320 px, or with the text made larger, "−3.2" can end a line with "°C"
starting the next. The fix is a no-break space (U+00A0) between every figure and its unit.

## Where it stands (branch r246 in the cultifolio-r243 worktree, uncommitted)

- src/lib/core/units.ts: `UNIT_SPACE` ('\u00a0') joins `temp`, `deltaT`, `rain` and `length`; `rainSay` and `rainN`
  read it. src/lib/climate/climograph.ts's edge labels strip the unit by `\s` (which holds U+00A0), not by a plain space.
- The 30 unit test files that read these strings: their figure-unit joins written with `\u00a0` (286 places, by rule).
- 26 tests still fail. Nearly all read a sentence that joins a formatter's figure with units the code writes by hand
  ("Your rain a year: 840 mm", "(120 mm)" in `ruleRain`, "6.5 °C/km", "of 25 mm or more"), so one sentence holds both
  spaces. A few may be the bulk rewrite of the tests overreaching (a test's own input text, a regex).

## What is left

1. The hand-written joins in src: about 113 template joins (`${x} °C`, `${x} mm`) and some 80 more lines with a figure and
   a unit, many in prose where "in" is the word, not the unit ("in the table"). Each is read by hand, never by a blind
   pattern: a unit after a figure takes `UNIT_SPACE` (or `\u00a0` in markup); "in" the word stays.
2. The 26 failing tests: each set to what the code writes once step 1 is done, a test's own input text left as written.
3. The builder: sentences written into the dossiers at build time keep a plain space until a page is built again; read
   which (`scripts/build-dossiers.ts`, src/lib/dossier) and say so in the record, or make the page's reading tolerant.
4. A browser test: at 320 px, a sentence whose figure falls at a line's end keeps its unit with it (in each engine).
5. Then the gate, as every round.

## Done, 9 December 2026 (23:00 UTC), uncommitted on r246

- The code's hand-written joins read one by one (about 338 in 49 files; an agent's sweep, read back here): `\u00a0` in
  .ts and inside `{…}`, `&nbsp;` in markup. Left plain on purpose: operator logs, the CSV dictionary, demo seed text,
  counts that are not units ("12 cuttings", "1 in 100"), and the builder's sentences stored in the dossiers (provider.ts,
  coarse.ts, koppen.ts, build.ts, clean.ts), which src-words.ts now joins at render for m, km, mm and °C.
- Code that read a unit by its space now reads `\s`: the payoff's and species page's "the same as" (`split(' ')` gave
  NaN), YearPanel's six rain cells and Yours' (they showed "4 mm" where the table holds the figure alone), HabitatLine's
  figure split, src-words' two regexes, the climograph's edge labels.
- The six tiles' figure keeps a plain space before its unit's `<small>`: with the no-break space a phone's species page
  moved every heading from From growers on by 66 px when the collection opened (r241b 7, measured: alone, set back, it
  passed). A tile's figure is short and large; the review's case was running sentences.
- Tests: the whole unit suite (829 files, 7,964 passed); the 49 specs that read unit text, in Chromium and the phone,
  after their regexes read `\s` (Playwright's string matchers already take U+00A0 as a space): all passed.

Left: the browser test at 320 px (step 4), the record and /changes entry, then the gate in every engine after the daily
run of 10 December.
