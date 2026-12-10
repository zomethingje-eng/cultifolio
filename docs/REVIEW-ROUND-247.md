# Round 247: the stored source lines' units, and tap targets of 44 px on a phone (10 December 2026)

Two items left by round 246.

## 1. The stored source lines

Round 246 joined a figure to its unit with a no-break space everywhere the code writes one, and joined the builder's
stored sentences at render in the range's sentence. The live copiapoa-cinerea still held 8 plain joins after it: the
source lines under the habitat's tiles (HabitatLine's `src.extremes`, `src.normals`, `src.elevation`), the hardiness
panel's "Lows from" and the species page's "Normals:", printed as stored ("lapse-corrected -109 m at 6.5 °C/km", "the 17
cells within 0.5 °C"). They pass through `srcWords` now. `srcWords` also skipped a unit followed by "/" or "²", so
"6.5 °C/km" stayed plain; a compound unit is joined now ("5 months" is still not a unit: a letter after it).

## 2. Tap targets

Measured first, on a phone (Chromium's phone project, a touch screen, `--tap` 44 px): every link, button and field, at
its own box or the invisible box its `::after` lays over it, leaving out a link inside a sentence (WCAG 2.5.5's inline
exception). Under 44 px each way: 24 on the species page, 8 on the front page, 6 on /?by=genus, 4 on a genus page, 1 on
/about: the "… ›" links at 21 px tall (the habitat's six, Your spaces, From growers, the reports and guides pages), the
register links at 36, the Family, Group, "Add one", "related species" and region links, "11a" at 28 px wide, "Names"
at 43, "Copy" at 36, the front page's browse links and "All N species", the photograph's credit, the crumbs, "A–Z" at
23 and the about pages' "About" at 39.

The fix moves nothing: theme.css's `.hit`, beside `.linkish`, lays an invisible box at least `--tap` each way, centred
on the link, on a touch screen only (the term tips and the species page's crumbs have done so since rounds 84 and 186).
It is given to every "… ›" link set alone (36, one pass over the markup), and by hand to the others. `.linkish` and the
chips' box are as wide as a finger now too (they were only tall), and the species page's section tabs have a min-width.

Left by decision: the search field, 40 px tall in its box at a phone's width. It sits in the top bar's row, and 44 would
move the bar on every page for 4 px; it is well over WCAG 2.5.8's 24 px.

## Tests

- tests/unit/r247a-stored-units.test.ts: HabitatLine and Hardiness rendered with the live page's stored lines print
  "6.5\u00a0°C", "0.5\u00a0°C" and "-109\u00a0m", and no figure, plain space and unit outside the tiles' large figures.
  On 27ab0b7e: FAILED (both).
- tests/e2e/r247b-tap-targets.spec.ts (the phone): five pages, no tap target under 44 px each way but a link in a
  sentence and the search field. On 27ab0b7e: FAILED (all five).
- Runs, 10 December 2026: the whole unit suite, 830 files, 7,976 passed; svelte-check 0 errors; the whole phone project,
  326 passed (the boxes catch no tap meant for a neighbour in any phone test).

## Gate

- a (10 December, 09:00 UTC): ran to its end, 3,930 passed first time in every engine (r247b in every engine among the
  first files); r219b 10 in WebKit passed only on its retry (the photo viewer not open after a click, in desktop WebKit,
  where the touch-screen hit areas are not drawn). By the owner's rule of 9 December it ran 20 times in WebKit, two at
  once: 20 of 20, logged in docs/GATE-FAILURES.md (a first sighting). The deploy goes ahead.
