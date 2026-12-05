# Round 209: My plants for a collection of hundreds

Built on track A on 4 December 2026, on track-a at d13bcc2 with rounds 201 to 207 beside it, from the review hand-off's
finding 85.1 (the fourth of round 85's five parts here; the split is in docs/REVIEW-ROUND-203.md). Read against the
code first: the table had four columns, the sort five orders, the filters the chips and a space, the search no family,
and Select five actions.

## What was done

1. **Filters** (`#plant-filters`, folded until one is on): genus, family, source, provenance, year acquired, each a
   choice of the values the listed plants state with their counts, and "Has a field number". Each is in the address
   (`?genus=`, `?family=`, `?source=`, `?prov=`, `?year=`, `?fn=1`), so Back and a bookmark keep them. Clear filters
   lists all again. A value no plant states is not offered.
2. **The table's columns** (`#table-cols`): Family, Genus, Field number, Provenance, Source, Acquired, Price, Last
   repotted, Last flowered, Photographs, and the grower's own fields (round 207), chosen on this device
   (`cultifolio.plantsCols`). Each heading sorts by its column: in order, numbers read as numbers, a count most first,
   a plant with none stated last. One module: `src/lib/ui/grow/plant-table.ts`.
3. **The search** reads the family and the common names from the reference entry for the plant's species, the entry
   the plant links to. The entries come by the same request the front page makes for a grower's own tiles: by hash
   group, so the server cannot tell which species (/about/formats, "Your own pages need the reference's figures"). The
   thumbnails now read the same answer, shown only with the reference's photographs switched on, as before. While the
   entries are not read, the filter says so and no plant is listed by family (rule 2).
4. **Select** gains "Record…" (fed, treated with its product, repotted, a note; a day; a note) on every ticked plant
   that is not dead, one commit, with an Undo removing exactly the lines it wrote; and "Set…" (the source, or the
   provenance) in one commit, written to the accession's other plants as Edit writes them, with an Undo that puts back
   each plant's own value where it is still the one set. Both as functions of the store in
   `src/lib/ui/grow/select-actions.ts`, as Archive is.
5. The phone's list is as it was: the filters are one folded line under the chips.

## Rule 5

No about page described My plants' search, sort or table, so none changed; the request the page now makes is the one
/about/formats and /about/how (#hash groups) already describe for a grower's own pages.

## Found by the first browser run (4 December, on 941092c)

- **Record… did nothing.** The check of the day had lost its backslashes (`/^d{4}-d{2}-d{2}$/`), so no date passed it
  and the button returned without a word. r209b 3 failed. It reads `\d` again; r209b 3 then passed 3 of 3 in Chromium
  with no retry.
- **The single-tap check's list** (r69p) did not name the two new folds, the filters and the table's columns; they are
  on it, with a setup of two plants in the table, pressed in Chromium, phone, WebKit and phone-WebKit, 4 of 4.

## Pushed back, or left

- **"Mark no longer held" in bulk.** Select already has Archive and Remove (to No longer held, Removed). A reason and a
  day for each, as the plant's own form asks, is a form per plant; left.
- **A cold night in bulk.** Its form asks the lowest, the roots and the outcome per plant; recorded one at a time.
- **The table as the desktop's default.** Round 121 left the views as the grower chooses; unchanged.

## Tests

- `tests/unit/r209a-plant-table.test.ts`: the columns' values and sorts, none stated last, numbers and counts; each
  filter alone and together, the choices counted; a line on each ticked plant in one commit, a product only on a
  treatment; a field set in one commit and its Undo only where unchanged since. On 8ad255b + d13bcc2: FAILED, each (no
  plant-table module, no recordOnPlants or setOnPlants). 6 of 6.
- `tests/e2e/r209b-plant-table.spec.ts`: "cactaceae" finds the two Copiapoa; the genus and field-number filters in the
  address and over a reload, Clear filters; the Field number column kept over a reload and sorting; Record and Set on two
  ticked plants, Set's Undo. On 8ad255b + d13bcc2: 1, 2 and 3 FAILED. Not yet run: runs with the gate.

## The format, sync and going back

See docs/REVIEW-ROUND-213.md, "The format, sync and going back": DB_V, FOLD_RULES and BACKUP_V did not move; a backup
written by 8ad255b restores into this build (r213c), and 8ad255b reads this build's backups and synced batches whole,
keeping the new fields unseen and carrying them on. The deploy prints no "not safe" line.
