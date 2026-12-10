# Round 246: a figure and its unit never split across a line (9 December 2026)

The second review's WebKit and Firefox pass, 5: at 320 px, or with the text made larger, a figure could end a line with
its unit starting the next ("20–24" and then "°C"). Every figure a reader sees is now joined to its unit by a no-break
space (U+00A0). docs/PLAN-246.md is the working plan.

## What changed

- src/lib/core/units.ts: `UNIT_SPACE` joins `temp`, `deltaT`, `rain` and `length`, and the rule figures (`ruleRain`,
  `ruleDeltaT`), the dry-month label and bottom heat's messages; `rainSay` and `rainN` read it.
- The code's own figure-unit joins, read one by one (about 338 in 49 files): the escape in TypeScript and inside `{…}`,
  `&nbsp;` in markup; °C, °F, mm, the inch, km, m, ft, kPa, m/s, mol/m²/day, µmol/m²/s, h and min. The word "in" ("in the
  table", "1 in 100") and counts that are not units ("12 cuttings") keep their space.
- Left with a plain space on purpose: operator logs, the CSV data dictionary (a downloaded file), the example collection's
  seed text, and the sentences the builder stores in the dossiers (src/lib/climate/provider.ts, coarse.ts, koppen.ts,
  build.ts, clean.ts). src/lib/dossier/src-words.ts joins the stored sentences' m, km, mm and °C as the page prints
  them, so pages built before this round wrap right too.
- The hardiness tile "Hottest day in 100" likewise: joined, its "29.0 °C" ran 12 px past a 320 px screen at 200% text (gate b; r62ba N10 and r67h 3).
- The six tiles' figure keeps a plain space before its unit's smaller type: with the no-break space there, a phone's
  species page moved every heading from From growers on by 66 px when the collection opened (r241b 7 failed; with that
  one join set back it passed). A tile's figure is short and large; the review's case was running sentences.
- Code that read a unit by its space reads either space now (`\s` holds U+00A0): the comparison's "the same as" on the
  species page and the tracker's payoff (`split(' ')` gave NaN, so "the same as" could never be said), the year table's
  rain cells (they would have shown "4 mm" where the table holds the figure alone), the tiles' figure split, src-words'
  two patterns and the climograph's edge labels.
- Not changed: core/text.ts `clip()` folds any run of white space into one plain space, so a link preview's description
  keeps plain spaces, which no line breaks.

## Tests

- tests/e2e/r246a-figure-unit.spec.ts (new, the phone): at 320 px no figure in a species page's running text sits on a
  line apart from its unit. On 69db56a3 it FAILED ("20–24" and "°C", "15" and "°C", "27" and "mm" each split).
- The unit tests that read these strings say the no-break space where the code writes it (about 30 files); the browser
  specs whose patterns read units take `\s` (Playwright's string matchers already take U+00A0 as a space).
- Runs, 9 December 2026: the whole unit suite, 829 files, 7,964 passed; the 49 specs that read unit text in Chromium and
  the phone, all passed; r246a passed.

## Gates

- a (9 December, 22:28 UTC): stopped in the unit tests on products.test.ts's rate test, which round 246 does not touch:
  under the whole run's load its 70 searches crossed a ten-minute window of the limiter's clock and the count began
  again. The test holds the clock at a window's start now. Logged in docs/GATE-FAILURES.md.
- b (22:40): stopped at ten real failures in Chromium and the phone. Six specs' patterns read a plain space before a unit
  (two of them not-checks that would have passed unseen); r196b 4 compared a source sentence holding the no-break space
  with the page's folded text; and the hardiness tile above. A script then read every spec's regexes and every plain
  string compare for a figure, a space and a unit: none left. The failed specs, 95 in Chromium and the phone, passed;
  the changed specs ran in WebKit, its phone and Firefox. A change to the site's code, so the whole gate again (the
  owner's rule of 9 December), after the daily run of 10 December.
- c (10 December, 05:30 UTC, after the daily run): ran to its end, 3,920 passed first time in every engine; r67h places 1
  in WebKit passed only on its retry ("Add space" not stable within 60 s). By the owner's rule of 9 December it ran 20
  times in WebKit, two at once: 20 of 20, logged in docs/GATE-FAILURES.md (a first sighting). The deploy goes ahead.
