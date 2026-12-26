# Round 410: records and imports, from the third outside reviews (26 December 2026)

The outside reviews' third look, checked against the code. Rounds 411 (growers' reports) and 412 (reference pages) go with this one.

- **An untouched figure stays as it was.** The log line's editor filled its boxes with the size in the reader's unit, rounded, and saved what stood there: in inches, 4 mm was shown as 0.2 and stored back as 5.1 mm, by a Save that only added a note. The same for the pot's size and a cold night's low in °F. Where a box holds what was shown for it, the stored figure is kept (`keepStored` in `src/lib/core/units.ts`). Inches read to two decimals, the last left out where it is nought, so a typed 0.25 is read back as 0.25. A space's own form kept its figures already, but for its coldest where only its kind was changed.
  - Sizes already rounded by an edit cannot be told from sizes typed, so nothing is put back.
- **An import whose page was closed.** What is in was a count written after each group of 50 plants: a page closed before it was written said "stopped at 0 of 29" with 29 in, and the Undo beside it was the import before.
  - The note now holds each line's import key and the spaces made. The next visit counts what is in from the collection, says all, some or none, and gives Undo exactly those plants.
  - Undo names its import: "Undo the import of 29 plants". The note stands on its own line, with or without an earlier import.
  - The rest of the sheet, imported later, joins it under one Undo.
  - Where all are in, it says so, and that a watering, a repotting or a mother plant the sheet gives may not have been written: those come after the plants.
- **The update box.** What the sheet changes and its button come first, then the choices. The same change on many plants is one line and one tick, with the plants one by one under it. The headings follow the ticks. A line the box covers is "a plant you have", not "already imported: skipped".
- **The restore preview** counted a plant's papers as photographs, or not at all: they are counted apart. On a device with no plants, the first card links to Restore, in the line that was there: the cards keep their order, so nothing moves as the collection opens.
- **Sold or given away.** One stored reason holds both; what the sheet said is kept as the note.
- **Labels** says how many picked are outside the filter, and clears them.
- **Today**, the morning after a frost, set the plants beside the night just gone. It now reads the nights to come, as the bar does.
- **The small chart on a plant's page** gives each line's lowest and highest in its key: the light curve had no figure.
- **The example collection at 1024 px.** A plant's page was 35 px too wide with a scroll bar on screen: the Example chip and the plant's trail pushed Add off the top bar. There the trail is shorter, and Sync and Add are their signs.
- After an import is undone, a link goes to what was removed.

Left as it is: where the species sheet is slow, the comparison goes to the foot of a plant's page. It is there so that nothing arrives above a row being pressed (D78), and the page says where it went.

## Tests

`tests/unit/r410a-records-imports.test.ts`, `tests/e2e/r410b-records-imports.spec.ts`; `r183a` follows the chart's key.

## For /changes

The entry of round 410 in `src/lib/changes/rounds.ts`.

Live since 08:17 UTC on 26 December 2026 (3:17 am Eastern), rounds 410 to 412 together: main 786dfb04, version 917c23a0-a006-4e4e-8f06-07efe1baf96a, live check 27 of 27, corpus unchanged.
