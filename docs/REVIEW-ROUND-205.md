# Round 205: where a plant or its seed was collected

Built on track A on 4 December 2026, on track-a at d13bcc2 with rounds 201 and 203 beside it, from the review hand-off's
finding 85.3 (the second of round 85's five parts here; the split is in docs/REVIEW-ROUND-203.md). Read against the code
first: a plant held a collector, a collection day and a field number, but not the place; a sheet's Locality column went
to the notes as a column no field takes.

## What was done

1. **Four fields on the plant.** `locality` (the place as the grower or the collector wrote it, 200 characters at
   most), `collLat` and `collLon` (the point in decimal degrees, north and east positive, kept only as a pair) and
   `collAltM` (metres, -450 to 6,500: below the Dead Sea's shore or above the highest plants recorded is a slip). They are
   the grower's statement about their own plant, read and checked, never looked up or filled from the species (rule 3).
   One module reads and words them: `src/lib/core/collected-at.ts`.
2. **Read as typed, refused when not read.** A latitude or longitude is read as decimal degrees with a sign or a
   hemisphere letter either side, or as degrees and minutes with or without seconds; the other axis's letter, a sign with
   a letter, minutes or seconds of 60 and a value out of range are refused. An altitude is read in metres or feet and kept
   in metres. Add and Edit refuse what they cannot read with its words and focus the field; half a point is refused.
3. **On the pages.** Add has the four under More; Edit has them in the Collector's record. The plant's page says
   "Collected at" with the place, the point to two decimals (about a kilometre) and the altitude in the reader's units.
   Labels gain a "Locality" choice, off by default, kept with the sheet's other choices.
4. **The sheet and the import.** plants.csv writes `locality`, `latitude`, `longitude` and `altitude m` before the id;
   the import reads them back, and reads a grower's own sheet's Locality, Latitude, Longitude, Altitude and Elevation
   columns into the fields. A cell it cannot read is said on its row and kept in the notes, as every identity cell is;
   when the point is not kept, both its halves go to the notes, so the notes hold what the sheet said.

## The format, and rule 5

- **BACKUP_V stays 3.** The backup holds the change log itself; a field is a change like any other, and a backup written
  before this round has none of these, which is read as not stated. `FIELD_TYPES` types them (a string and three numbers),
  so a change of the wrong type is refused as for every field. No fold or snapshot changed: the fold rules' hash is
  re-recorded under 8 (`tests/unit/fold-rules.test.ts`).
- **/about/formats**, before: the identity fields ran from the collector and the collection day to the identification;
  plants.csv's columns ended with round 138's five, then the id. After: an item `#f-locality` names the four fields, their
  units, their ranges and what the forms read; the plants.csv sentence ends "Then locality, latitude, longitude and
  altitude m (where it was collected, read back by the import). The id is last."
- An old sheet with a Locality column imported before this round finds its plants again (r69r's Paposo case still
  passes): the import key is made from the line's cells, not from which field took them.

## Found by the Chromium suite (4 December, on 941092c)

- r67h budget 4 imports 100 plants from a sheet with a Locality column and counts the device's storage requests. The
  column now lands in the plant's own field, not in the notes: one change a plant more, three requests each. The import
  took 7,251 against a budget of 70 a plant. The budget is 75 a plant, with the reason in the test; four requests a
  change, or the import read again, still fails it.

## Left, with reasons

- **Sowings.** A seed batch's collection place is the parent's or the seed lot's; carrying it to the batch and on to its
  plants is its own change, with the batch's sheet. Not here.
- **ITF2's own codes for the columns.** plants.csv writes ITF2's names where it has a field; the codes for the locality
  and the point were not checked against the standard's text this round, so the columns carry plain names. The import
  reads `locl` as well as `locality`.
- **The climate at the point.** A habitat climate for the plant's own point would be a figure the page shows, so it needs
  its source and day (rule 1) and its own round; nothing is drawn from the point now.

## Tests

- `tests/unit/r205a-collected-at.test.ts`: the coordinate and altitude readers, accepted and refused forms; the record
  read checked and worded in both units; a sheet's four columns into their fields, and what cannot be read said and kept
  in the notes; plants.csv's four columns before the id and read back; the change log's types and a fold. On 8ad255b +
  d13bcc2: FAILED, each (no $core/collected-at). 8 of 8.
- `tests/e2e/r205b-collected-at.spec.ts`: Add with a longitude refused then read, "Collected at" on the page; Edit with
  an altitude out of range refused, the point emptied, the new place over a reload; the locality on a label, off by
  default. On 8ad255b + d13bcc2: 1, 2 and 3 FAILED (no such fields or choice). Not yet run: runs with the gate.
- Moved, each with its reason in the file: `r87t1-sheet` (the locality is a field, as the collector became one in round
  87), `r61g-import` and `r69r-import-key` (their column no field takes is now "Habitat"; the e2e `r61g-import-labels`
  and `r62g-import` too, moved in round 207), `r138a-medium-cold` and
  `backup` (the four columns before the id), `fold-rules` (re-recorded under 8).

Found in round 207: this round's Edit read the four fields but did not write them (the save writes only the fields a
form changed, from a list that did not name them). Fixed there; r205b 2 is the test.

## The format, sync and going back

See docs/REVIEW-ROUND-213.md, "The format, sync and going back": DB_V, FOLD_RULES and BACKUP_V did not move; a backup
written by 8ad255b restores into this build (r213c), and 8ad255b reads this build's backups and synced batches whole,
keeping the new fields unseen and carrying them on. The deploy prints no "not safe" line.
