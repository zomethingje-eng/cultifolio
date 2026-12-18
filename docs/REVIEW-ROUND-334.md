# Round 334: the month table's CSV holds rain in inches when the page shows inches

18 December 2026. This is the reviewer's finding on the live site, passed on by the coordinator with the owner's four asks. It is built on main 83146ecf, branch round-334, ahead of round 315.

## What was wrong

A species page's year panel offers its table as CSV (`<species>-months.csv`, made in the browser). With units set to °F and inches, the file wrote rain in millimetres under the heads "rain in", "rain p10" and "rain p90". For Astrophytum asterias in September the file said 143, 97 and 154, where the table said 5.6 in, 3.8 to 6.1.

With a comparison on, the reader's own rain column ("Yours, rain in") did the same: the table converted it, the file did not. The cause is in `csv()`: its head used `rainUnit(units)`, while its lines wrote `precipMm` as held. `yCols`' rain column did the same, with `csv: (k) => v[k]`.

Every other column was already as labelled:
- the habitat's and the reader's temperatures, and day to night, were converted;
- DLI, RH %, VPD kPa, wind m/s, day length h and cloud % are written in the unit their head names, the same in both settings.

## What changed

- **src/lib/ui/ref/YearPanel.svelte.** `rC` gives rain for the file as the table's cell prints it in inches: the site's `rain()`, less its unit. That is two places under an inch and one place from an inch up. In millimetres it gives the figure as held, as before; the table rounds that to a whole millimetre, or to one place under 10 mm. The three rain columns and the reader's rain column write through it. Where the table shows a dash (a month of the reader's with no figure), the file holds an empty field, as before.
- **src/routes/about/formats/+page.svelte.** The file's line now says its units (rule 5): °C and millimetres, or °F and inches, with rain in inches to the table's own decimals.
- **src/lib/changes/rounds.ts.** The round's line. It says the file gave rain in millimetres under an inches header until this fix.
- **tests/e2e/r334b-csv-units.spec.ts.** See "The test".

## The test

`r334b` runs on Copiapoa cinerea in the test corpus. It reads the file the page really downloads against the table, column by column, in four cases:
1. millimetres and °C, no comparison;
2. inches and °F, no comparison;
3. millimetres and °C, with "Outdoors at your location" on;
4. inches and °F, with "Outdoors at your location" on.

The location's rain is 8 mm in some months and 50 mm in others, so both of the table's inch rules are read: 0.31 and 2.0. The rule is the reviewer's, reply 43:

- **Rain in inches is held exactly.** For the three rain columns and the reader's rain column, the file writes what the cell prints, and the test compares the two as written, with no allowance.
- **Elsewhere, round and compare, no margin.** The file's figure is rounded the way the table rounds it, with the table's own functions: `fixed` and `trueMinus` from `$core/units` (as `tempN` does), `rain()` for millimetres, and `toFixed`. It must give the same cell. For example, September's day of 62.6 °F rounds to the table's 63.
- **The 10th and 90th percentiles** are checked against the cell's range where the table prints one, and against the cell where it does not.
- **A dash** in the table is an empty field in the file (rule 2).
- **Each head's unit** must be the table head's.

On 83146ecf, both inches tests FAILED ("Jan, Rain in: the file says 10, the table 0.39"), and both millimetre tests passed.

## The other exports that carry rain

Each was read in the code; the examples are from the test corpus.

- **`climate.csv`** (the dataset bundle). Heads `precip_mm`, `precip_p10_mm` and `precip_p90_mm`. It writes the dossier's millimetres, and the file has no unit setting.
- **`species.csv`** (the same bundle). Heads `annual_precip_mm` and `annual_precip_cells_{p10,median,p90}_mm`. It writes millimetres.
- **`/browse/csv`**. Head `rain_mm_year`. It writes whole millimetres whatever the reader's units; the route reads no units cookie.
- **Compare** has no export.
- **The plants sheet and the seed offer's CSV** carry no rain.

None of these has the fault. The table of heads and example rows is in the reviewer's report.

## One edge the test's fixture does not meet

The table rounds a temperature once, from the held °C figure. The file holds it converted and already rounded to one place, so rounding it again can reach the neighbouring cell: 62.45 °F prints 62 in the table, but the file holds 62.5, which rounds to 63.

The fixture's months do not meet this edge. It is not mended here; it is on round 332's list, with a count first: how many month figures in the real species files land on it in °F, by an offline read. The mend, if any, is to write the file from the held figure at two places, or to round once.

## Bytes

The species page's first download at the wire's compression, measured by scripts/check-bundle.mjs:
- this round's build: 268,145 B;
- round 329's build (main and one label): 268,096 B.

That is 49 B more, under the ceiling of 296,960 B.

## Offline install

No file added: the change is in a component already in the species page's chunk.

## Checks

All runs were on 18 December 2026 under the PC lease, at the gate's workers (PW_WORKERS=2, PW_WEBKIT_WORKERS=1, PW_FIREFOX_WORKERS=1).

- **On main (83146ecf), Chromium.** `r334b` 1 and 3 passed; 2 and 4 FAILED ("Jan, Rain in: the file says 10, the table 0.39").
- **On this round's build, with reply 43's rule.** `r334b` passed in every engine: Chromium and phone 4 of 4, Firefox 4 of 4, WebKit and phone-WebKit 8 of 8.
- **Firefox and WebKit holds.** These ran the year-panel specs r182b and r210b and the budget specs (BUDGET_SPECS) beside it: Firefox 41 passed; WebKit and phone-WebKit 56 passed.
- **Chromium and phone hold.** The year-panel specs (twelve files) and BUDGET_SPECS: 123 passed. This hold ran with the test's first rule (equal to the cell within half its last place); `r334b` alone was rerun with reply 43's rule, above.
- **The specs that open the species page, /changes and /about** (176 files, five groups), Chromium and phone: 131; 180 with 1 failed; 294; 255; 374 passed; 4 skipped (their own skips).
  - The one failure: `r208b 8` at 1,280 px, Chromium, both tries ("no JavaScript 99.03125, with it 121.421875").
  - It is GATE-FAILURES' LATE DRAW row (round 271): the same 22 px, on main 6 of 10 on the PC. With scripts off, the browser's own jump to a letter on /?by=genus lands lower when outside hosts' photographs fail at once, as the no-network proxy makes them.
  - This round does not touch the front page.
- **svelte-check and the unit suite** ran in the pre-push hook.
