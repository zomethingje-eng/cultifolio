# Round 181: welcome the spreadsheet

Built on track A on 3 December 2026, from the review hand-off's round 75 (batch 7; findings 75.1 to 75.15). Each
finding was read against the code first. Where the finding and the hand-off's round differ, the round is followed.

## What was done

### The import

1. **A sheet's location column makes its spaces by default (75.1).** The review lists each space to be made, each with
   its own tick, under the one box that was unticked before and is now ticked. The button counts them: "Add 2 plants
   and 2 spaces". A space unticked is not made, nor any inside it. A plant whose space is not made gets no space, and
   its notes keep "Space in the sheet: Greenhouse › Bench 1", so nothing in the sheet is lost (rule 2).
2. **A second run of the same sheet fills what the first left empty (75.1).** A line whose every plant is here by its
   import key is still not added again. Where the sheet gives a field those plants hold empty, the field is filled:
   space, cultivar, field number, date acquired, source, lot, form, price (on a line's first plant only, as the first
   run did), notes, parentage, provenance ("not stated" counts as empty) and pot (`src/lib/import/fill.ts`). Nothing a
   plant holds is changed: the grower may have changed it since, and the record is theirs. The review says what will
   be filled ("the space on 6 plants and the cultivar on 2"), and a sheet with only fills reads "Fill 6 plants imported
   before". The fills are one commit; the done page says what was filled.
3. **An import can be undone (75.6).** The done page has "Undo this import", and My plants offers it for a day:
   "Imported 2 plants and 2 spaces today. Undo", with "Yes, undo it" and "Keep them", and "Keep, and stop offering".
   Undo removes exactly the plants that import made, as Remove does (each is under No longer held, Removed, with
   Restore), and clears their import keys, so the same sheet imports them again. Each space it made goes, inside first,
   unless something else is in it now (a plant of yours, a batch, a space inside); the page names the spaces that stay.
   Numbers given are not given again. One commit (`collection.undoImport`). The mark is this device's,
   `cultifolio.lastImport`: the moment, the plants' and spaces' record ids, nothing else (`src/lib/import/undo.ts`).
4. **Remove in select mode (75.6).** "Remove N", then "Yes, remove N" or "Keep". The toast's Undo restores them
   (`collection.removeMany`).
5. **Back up first (75.6).** Before an import of 50 plants or more onto a device that holds plants, has no sync and no
   backup from the last week, the review says so and links /backup. It also says the import can be undone.
6. **Three new targets (75.9):** "Last watered (a dated line)", "Last repotted (a dated line)" and "Pot". Each date is
   read as the sheet's other dates are, and only a whole day not in the future makes a line: a watering, or a repot
   ("into 10 cm square" where the line gives a pot), each noted "as given in the imported sheet" (rule 1: whose figure
   it is). A date not read is said on its line and kept in the notes. A pot is the plant's pot. The sheet-wide "last
   watered" no longer writes a second watering on a plant whose own line gave one. The import key is unchanged: these
   three columns are not in it, so a sheet saved again with them added still finds its plants. The backup's own `pot`
   column is now read back.

### The lists

7. **A plant's cultivar and cross wherever it is listed (75.4).** The space page (its list, the move list, the audit),
   a batch's page, the front page's plant hits, the flowering calendar, the photo walk, "Flowered before", a linked
   plant's name and select mode now show `PlantName`, the one function for a plant's name; the plant pickers read
   `plantLabel`. "Crassula ovata ‘Gollum’" and "Aloe vera × ferox" no longer read as their species alone. The plant's
   own heading is left as it was: it names a hybrid by its genus, with the cross on the line under it.
8. **More than 200 plants (75.8)**: shipped in 18d6742 with round 179, which touched the same file; its test is here
   (r181b 3).

### The forms

9. **The space form in groups (75.2, 75.7).** Coldest it gets ("Coldest it gets °C", "That is"), Light, Watering (the
   rhythm and the dry months), then Where it is (Indoors, latitude, longitude, altitude), each a heading with one line
   of help. Light's: "At the plant: a phone's light-meter app reads lux at the leaf at midday; a grow light's sheet
   gives µmol/m²/s at a stated distance. A daylight reading is one moment's light, and the comparison reads it as held
   for the hours given." No figure is given for a kind of window (rule 3). Where it is: "Indoors leaves the space out
   of the frost watch. A position is sent with the frost watch's forecast, and with no site set Today offers it as
   your site."
10. **A windowsill with nothing set is asked for the coldest it gets first (75.3)**, then its light, on the plant's
    comparison card.
11. **Database words leave the everyday forms (75.12).** The picker's chip reads "matched to the reference" (the key in
    its title and `data-key`), "filed as written, with no reference key", and "not a name the reference holds; kept as
    you typed it". The Edit form's ITF2 fields fold under "Collector's record (ITF2)", closed unless one is filled.
12. **One way to end a record (75.13).** "No longer held…" opens on Died, which shows "Cause, if known" and writes the
    Died line with its cause and the deaccession in one commit, as the Record form's Died does; before, Died there
    wrote a note "No longer held: died" with no Died line and no cause. The menu's own "Died…" is gone (the Record
    form still offers Died). "Remove…" reads "Delete: added by mistake…". Archive's question now says what it is for:
    "Still yours, not growing (resting, or lent out): it comes off the growing list and can be marked growing again."
    (The finding's "a resting bulb" names a kind of plant, which r74 keeps off the site.)
13. **The plant's header and its provenance (75.15).** The first line names the provenance class only when one is
    stated; "not stated" stays in the section's own Provenance field (rule 2). The section is headed "Where it came
    from"; the price reads "paid 15". The Provenance field, on Edit and on Add, says "wild-collected, raised from wild
    seed (F1), or from cultivated plants".
14. **Rest months beside dry months (75.5).** Where a plant has rest months and its space keeps months dry, its page
    says "Greenhouse is kept dry December to February, so Today counts it as due by its rhythm only in Mar, Apr and
    Nov." The suggestion says the same before Confirm ("so confirmed, Today would count it…"). The space's page lists
    the growing plants whose season set on their page falls in months it keeps dry, with those months. Months only, no
    advice (rule 3).
15. **The add form says where the plant is kept (75.10):** "Your plants are kept on this device; no account is needed
    (what the site knows)", linked to /about/how#privacy, above the form's buttons. Under the heading, as the finding
    asks, it moved the name field down a line, and on a phone 500 px high with the keyboard up the list of names then ran
    8 px under the pinned bar (r85k 6). "Your plants", not "nothing you type", as /about/how's
    privacy section says a typed name may be looked up.
16. **The example collection opens on My plants (75.11)** from the front page; Today is one tap away. The other ways in
    (an empty Today, Spaces or Batches) still open it on the page they are on, as /about/formats says.
17. **The small faults (75.14).** (1) The flowering calendar: "Record a flowering on a plant's page: Record…, then
    Flowered." (2) An empty space: "or bring plants in with Move plants here, in the ··· menu." (3) Today: "5 plants
    held six months or more without a photograph in the last twelve months" in place of "5 of 6 plants…", which counted
    plants the rule leaves out. (5) Import's "Use it" a finger's height. (8) The measurement fields say "Lengths in
    millimetres (or inches), as Settings, Lengths sets them", linked.

### Found while proving it

- `collection.exists` is true of a removed record too, so `removeMany` and `undoImport` would have counted plants
  already removed, and the undo's "is this space busy" check would have kept a space for a removed plant. Both read
  `isRemoved` now; My plants' offer reads live plants only.
- After an undo, the done page no longer offers "Labels for these".
- My plants' "The import was undone" sat inside the block drawn only while the list has plants, so an undo that emptied
  the list said nothing: it is drawn above that block now.
- The Edit form's Collector's record fold closed again after a refused save, hiding the field the refusal named: its
  open state is bound, so it stays as the grower left it.


- A Fill button with nothing to fill: a sheet whose every line was imported before, with nothing empty to fill, read
  "Fill 0 plants imported before"; it reads "Add 0 plants" again, as before.
- Three tests of batch 6 (rounds 175 to 179) outside the smoke tier, found by running the whole browser suite in
  Chromium (desktop, phone and the files server) before this round's gate, and moved here:
  - r69p's Today setup had a plant with no rhythm; since round 175 the calendar (one of the disclosures it presses) is
    offered only for a rhythm set. Its plant has 7 days now.
  - r84u A14 read Today's line by "Kept on this device: backup today"; since round 177 the line reads "Last backup
    29 October: …" once the changes since are counted. It now reads the reader's day in either form, the test's point
    (the UTC day is the 30th).
  - r62a A40 measured the gap above "By place" to the heading; since round 179 the month at the plants' habitats is the
    section's first content. It measures to that now.
- r84k 3 (Add holds still under a press while the name service's refusal arrives) failed twice under the whole suite's
  load and passed 6 of 6 alone; the pill and the room it measures are not changed by this round. Left as a flake under
  load, said here so the nightly run's result is read with it.

## Rule 5: the about pages' sentences this round made untrue

Changed in the same commit (the coordinator's ruling of 3 December 2026).

`/about/formats`:

- The import's summary: "Running the same sheet again adds only the plants still missing." became "Running the same
  sheet again adds only the plants still missing, and fills a field still empty on the plants it added before."
- "A space path is split on " › ", after a space whose whole name is the cell." gained "A space the sheet names and this
  device lacks is made unless you untick it in the review, which lists each; a plant whose space is not made keeps its
  name in the notes."
- "…It offers only the missing plants of a line partly added, numbered on in the sheet's pattern." gained "On the
  plants already here from such a line it fills a field still empty (space, cultivar, field number, date acquired,
  source, price, notes, parentage, provenance, pot), never one already set."
- "…so the stop names its line." gained "The done page, and My plants for a day, offer to undo the import: its plants
  are removed, listed under No longer held with Restore, and each space it made goes unless something else is in it."
- "A last watering given for the whole list is one watering line per plant." gained "A Last watered or Last repotted
  column gives its plant its own dated line instead, "as given in the imported sheet", and a Pot column the plant's
  pot."

`/about/how`:

- The key list gained `cultifolio.lastImport`: "the plants and spaces the last import made, and when, so My plants can
  offer to undo it for a day; removed by the undo or by Keep, and not read once the day has passed."

Read and left, still true: "Recording a death records the plant as no longer held, died, on the death's day. Remove is
for a record made by mistake…"; Today's photograph rule ("without a photograph in the last twelve months", which the
new line keeps word for word); the example collection's sentences (they describe the empty pages' own button, which
still opens it where it is).

## Pushed back, or left

- **"Drop 'no key filed'" (75.12)** on the picker's suggestions: kept. A suggestion's "; no key filed" says what that
  pick files (a name the reference cannot key, such as "Conophytum sp. nov."), which the grower needs before picking
  it; the chip after the pick now says it in plain words.
- **The import map's 34 selects (75.12)** are not folded: REVIEW.md's round folds the collection-standard fields of the
  forms. The import map lists one select a column of the grower's sheet, and a fold there would hide a column's
  target. Left for a later round if the owner wants it.
- **"Fold Archive into the same sheet" (75.13)**: not done; the round asks for one way to end a record, which Archive is
  not (the plant is still held). Archive's question says what it is for instead, the finding's other choice.
- **75.14 (4), (6) and (7)** (the offset form's line, placeholders cut at 390 px, a tile reading "Windo") were the first
  reviewer's alone and not re-checked by the second; not checked in this round either, so not changed. Left for a
  round that can look at them on a phone.
- **75.14 (8)'s question before a size ten times the last**: not built; the unit line is. A question on save is a new
  rule about which sizes are likely, a judgment the round does not ask for.
- **75.10's storage toast losing its "Back up" action** when the page is left early: not looked into in this round;
  the finding names no cause. Left open.
- **"For the comparison" first and the rest behind "More" (75.7)**: the round asks for three short groups, which is
  what was built (four, with Where it is, kept open: Indoors decides the frost watch, and the tests that fill it would
  otherwise open a fold first).

## Waiting on the owner or track B

- Nothing in the layout.

## Tests

- `tests/unit/r181a-import-undo.test.ts`: a location column's plants in their spaces, made by the import; spaces not
  made kept in the notes, then the same sheet run again adds nothing and fills the space; undo removes exactly the
  plants and spaces and the sheet imports again; undo keeps a space now holding a plant of yours; a line's Last
  watered, Last repotted and Pot as dated lines; what a fill writes and never overwrites; rest months beside dry
  months; the undo mark's day.
- `tests/e2e/r181b-tracker-forms.spec.ts`: an import through the page, its spaces made by default and the button's
  count, undone from My plants; a cultivar and a cross in full on a space page, in its audit and in a picker; 250
  plants in one space and its heading; No longer held… opening on Died and the menu's words; rest months beside dry
  months on both pages.
- Moved: r67r R7, r87t1 2 and smoke-4's death test (a death recorded from No longer held…), r131b 1 (the menu's
  Delete), r63v (the example opening on My plants), r87t1's ITF2 fold, the picker's chip in r60, r61q, r62bq, r62q,
  r64f, r66y, r67h, r70p, r78i, r80u, r82s, r84k, r85k, r112b, smoke-2 and smoke-3, r70p 1's price ("paid 12"), r85q
  1 and 4 (the chip's key), r69p (the Collector's record fold pressed, on the plant's Edit), r62bg 3 (two spaces made),
  r61a G11 (Today's photograph line).

On ac7a199: r181a and r181b FAILED (no fill, no undo, no dated lines, the species alone on a space page, the heading at
200, Died opened from the menu, no months named).
