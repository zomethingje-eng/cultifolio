# Round 207: fields of the grower's own

Built on track A on 4 December 2026, on track-a at d13bcc2 with rounds 201 to 205 beside it, from the review hand-off's
finding 85.2 (the third of round 85's five parts here; the split is in docs/REVIEW-ROUND-203.md). Read against the code
first: the import listed a column no field takes and offered only the notes; the plant had no field the grower could
name.

## What was done

1. **Up to five fields, named in Settings** (`#own-fields`). Each name is a synced setting record, `own-field-1` to
   `own-field-5`, with `name`; each plant's value is its text field `own1` to `own5`, at most 200 characters. A name is
   refused when empty, over 40 characters, already one of the grower's (case and spacing aside), or a column the import or
   plants.csv already reads as one of the app's fields ("Notes", "Locality", "Bench", "id"), which would be read twice.
   One module: `src/lib/core/own-fields.ts`.
2. **On the plant.** Each named field is filled on Edit, labelled "your own field", and shown on the plant under its
   name, its value a link to My plants searched for it. A blank one is not stated, so not shown (rule 2).
3. **My plants.** The search reads the values; the sort gains "By <name>" for each field: as text, numbers read as
   numbers, a plant with none stated last.
4. **plants.csv and the import.** plants.csv writes each named field under its name, after round 205's columns and
   before the id. The import reads a column whose header is a field's name into that field, never the notes, and says so
   ("Read into your own fields: …"). An unmatched column can be made a field by its button, "Make "tray" a field", when
   a slot is free. A value over 200 characters is said on its row and kept in the notes. The line's import key is the
   one it had as a column no field takes, so a sheet imported before the field was named finds its plants again.
5. **Renamed, removed, named again.** A rename keeps the values (they belong to the slot). A removal deletes the name's
   record and leaves the values on the plants, unshown. A new field takes a slot no plant holds a value in, so it never
   shows a removed field's values under its own name. The removed name given again takes its slot back, values and all.
   Found while building: the first draft gave a new field the lowest free slot, which would have shown "Grade" values
   as "Tag" ones.

## The format, and rule 5

- **BACKUP_V stays 3.** The backup holds the change log; the names are setting records and the values plant fields,
  each a change like any other, typed in `FIELD_TYPES` (own1 to own5 as text). Sync carries them as it carries every
  change. No fold or snapshot changed: the fold rules' hash is re-recorded under 8.
- **/about/formats**, before: the plant's fields ended with the identity fields; the setting records listed numbering,
  kept numbers, pins, the grower, the reader, reports and kept names; plants.csv ended with round 205's four columns.
  After: `#f-own-values` names own1 to own5 among the plant's fields; `#f-own-fields` names the five setting records and
  says what a rename, a removal and the same name again do; plants.csv's sentence adds "Then each of your own fields,
  under the name you gave it, which the import reads back into the field of that name."

## Also fixed here: round 205's Edit

Round 205's Edit form read the locality, the point and the altitude but did not write them: the save writes only the
fields a form changed, from a list that did not name them. Now the locality, the point as a pair and the altitude are
written when changed. r205b 2 proves it (not yet run; it would have failed).

## Found by the first browser run (4 December, on 941092c)

- **A plant whose only stated facts are its own fields showed "none yet".** "Where it came from" was counted empty
  without them, so the fields were drawn under a fold that said nothing was stated, and were hidden. r207b 2 failed on
  an imported plant. `provEmpty` now counts a named field's value.
- **"Make a field" offered columns with no header.** The test for a "Column N" name had lost its backslash
  (`/^Column d+$/`), so a sheet's unnamed column was offered as a field to make. It reads `\d+` again.
- r207b 2 then passed 3 of 3 in Chromium with no retry.

## Left, with reasons

- **A field's type.** Every value is text, sorted with numbers read as numbers. A typed field (a date, a number with a
  unit) is a larger change to the forms and the import's readers; three to five free-text fields is what the finding
  asks.
- **Batches.** The fields are the plant's; a batch's sheet does not carry them.
- **A filter by value** beyond the search: the desktop table and its filters are round 209 (85.1).

## Tests

- `tests/unit/r207a-own-fields.test.ts`: the names read in slot order and refused where they cannot be (empty, too
  long, the grower's own twice, the app's own columns); a sheet's column read into its field and not the notes, too long
  said and kept in the notes, the import key the same as before; plants.csv's column under its name and read back, a
  removed field no column; the change log's types. On 8ad255b + d13bcc2: FAILED, each (no $core/own-fields). 5 of 5.
- `tests/e2e/r207b-own-fields.spec.ts`: named in Settings with "Notes" refused; filled, shown, sorted with none last;
  renamed with its value; removed, a new field showing nothing of it, the name again bringing it back; the import reading
  "grade" into Grade and making "tray" a field. On 8ad255b + d13bcc2: 1 and 2 FAILED (no such section or reading). Not
  yet run: runs with the gate.
- Moved, each with its reason in the file: `formats-doc` (its field readers now take names with digits), `fold-rules`
  (re-recorded under 8). And for round 205: `tests/e2e/r61g-import-labels.spec.ts` and `r62g-import.spec.ts` use
  "Habitat" as their column no field takes, Locality being a field.

## The format, sync and going back

See docs/REVIEW-ROUND-213.md, "The format, sync and going back": DB_V, FOLD_RULES and BACKUP_V did not move; a backup
written by 8ad255b restores into this build (r213c), and 8ad255b reads this build's backups and synced batches whole,
keeping the new fields unseen and carrying them on. The deploy prints no "not safe" line.
