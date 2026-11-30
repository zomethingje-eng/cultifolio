# Round 138: the record gains the medium and a cold night (GROWERS round 32)

The growers' hand-off (third version, 29 November 2026), its round 32, built in the clone on 29 November 2026. A grower's
report (rounds 33 on) is built from the record, and the two things growers most want from each other were not in it: what
a plant grows in, and the cold it came through. With round 137's follow-up: a build keeps the papers OpenAlex's fill wrote.

## Done

- **The medium** (`src/lib/core/medium.ts`, `src/lib/ui/grow/MediumFields.svelte`): one group on a plant, a repot line and
  a batch, stored flat (`medStep`, `medPct`, `medParts`, `medOther`, `medPot`, `medWhy`): the mineral share in five steps
  by volume (all, most, half, some, none), an exact share optional which the step then follows (100 all, 60 to 99 most,
  40 to 59 half, 1 to 39 some, 0 none), the parts from the fixed list each known as mineral or organic, a part not on the
  list (40 characters), the pot (60) and why (140). A step is required once any part is set. A step that disagrees with
  a part ("All mineral" with bark) is asked, with the two answers as buttons, and nothing is changed until the grower
  presses one.
- **Where it is set:** on Add a plant, folded and optional, the last medium set offered as "Same as 2026-0011"
  (`cultifolio.lastMedium`, a setting of the collection, listed on /about/how and its sample copy on /about/formats); on a
  Repot line, "Same medium" ticked by default where the plant holds one, a change written on the line with the line's day
  and made the plant's own in the same commit, so a plant's medium has a history and its own is the latest; on the
  plant's page, "Correct it" for what it is in now; on a new batch and a batch's edit, beside its medium in words and its
  container, which is its pot; on a pot-up, the batch's by default, "A medium of their own" to set one.
- **A cold night** (`src/lib/core/cold.ts`): a line of type `cold` with `lowC` (entered in the reader's unit, stored in °C
  to two decimals, as a space's floor, so a figure typed in °F reads back as typed), `roots` (dry, damp, wet) and
  `outcome` (unharmed, marked, died back, died), each optional but the lowest; unset reads "not said". From the plant's
  Record grid, and "Record a cold night here" in a space's menu, which writes one line on each of its plants.
- **The plant's page:** two one-line folds as round 136's: "Medium" ("all mineral · pumice · pot 30 cm deep", or "not
  recorded"), opened to the mineral share's bar, the parts, the pot, the why and the repot lines it came from; "Cold
  nights" ("came through −3.0 °C", or "not recorded"), opened to two figures never merged: the coldest night it has come
  through (the lowest cold line whose outcome is not "died") and the space gets no colder than (the space's `floorC`, a
  setting, "not set" where none). The timeline says a cold line's figures and a repot's new medium.
- **The sheets:** `plants.csv` gains mineral share, medium parts, pot, why this medium and the coldest night come through
  (°C), before the id, which stays last; the old columns keep their order. `events.csv` gains the lowest, roots, outcome
  and "repotted into"; `batches.csv` the mineral share, parts and why. The import reads none of them back (`own`).
- **The record's format** (docs/PLAN-RECORD-FORMAT.md): every field is an addition and `cold` a new word of a known field,
  so no format version. An older copy of the app folds the fields as fields it does not know and keeps them, carrying them
  back to newer devices; it shows a cold line by its word, "cold", and a repot line without its medium. /about/formats
  lists every field and column. The fold rules' hash re-recorded under 8: no log written before held these fields.
- **Round 137's follow-up** (`carryTitleLiterature`, `src/lib/dossier/links-carry.ts`): any build, the offline walk
  included, keeps the papers the OpenAlex fill wrote, with their counts and the fill's own row, while the page's scientific
  name is the one the fill searched titles for. Without it the walk that reads every climate again from round 137's grid
  would have left the 26,405 pages with papers with none, and the next fill would have paid to ask again.

## Calls made, said so they can be reversed

- **A cold night recorded for a space is not the plant being seen.** The hand-off asks for it "as Water all is treated",
  and says it does not count as seen; Water all does count (round 58 made it so). The line is written with `auto`, which
  is what "not seen" means in the record, as the test in the hand-off asks.
- **"Same as" remembers the last medium set** on any form, by the plant's number, as the last space used is remembered.
- **A batch's pot is its container,** which it already held; the group on a batch has no pot of its own.
- **The cold night form refuses a figure outside −50 to 50 °C,** as a space's floor is refused.
- **Not built (optional in the hand-off):** Today asking "What did it get down to?" after a night the frost watch warned
  of. A grower records the night from the plant or the space.

## Tests

- r138a (unit, 11): the step at each edge (0, 1, 39, 40, 59, 60, 99, 100); a mismatch asked and nothing changed; a step
  required; the plant page's line; a record from before reads "not recorded"; a pot-up takes the batch's medium and its
  container, one that sets its own keeps it; every field typed; the coldest come through, "died" left out, a tie the
  earliest; none recorded; "not said"; plants.csv's old columns in their order, the new before the id. FAILED on ab59c84.
- r138b (browser, 3): Add a plant with its medium, the mismatch asked and the plant not added until answered, its page's
  line; a repot into a new medium on the line and the plant, a cold night, the floor apart; a space's cold night on each
  plant, written as the place-wide action's line. FAILED on ab59c84.
- r137b (unit, 3): the papers carried through a build while the name is the same; a "none" carried; not carried under
  another name, a refused asking or literature off. FAILED on ab59c84.
- Moved: backup's and r87t2's sheet headers and rows; the disclosure list (the medium's folds on Add a plant and a new
  batch, and the plant page's two); the fold rules' hash; the keep-draft lists (the medium goes with a kept draft);
  r87p and r87rec on /changes' new lines.

## Gate and deploy

- Rounds 138 to 140 gated together, with round 137's follow-up. The app gate (`--tier=app`, Chromium at two workers,
  WebKit and Firefox at one): 6,677 unit tests, 3,142 browser tests, every test first time in every engine, on the
  seventh run. The first six stopped on: round 138's medium fold taking the class `moredetails`, which thirteen specs
  press (renamed `medfold`); r85k 3, whose tap fell below a 720 px window once the fold moved Add down (it scrolls Add
  into view); r80u's install ceiling (212, the collection pages' new modules); a unit test's hook timing out while the
  clone's browser tests loaded the PC (nothing runs beside a gate since); r64f 7 in WebKit, the first worker still
  installing at 20 s (an install still running is let finish, up to 45 s more, before its WebKit rule); r87t3 2.4 in
  WebKit, a press on the plants menu's "Collection report" lost (pressed again until the report opens).
- Deployed with `node scripts/deploy.mjs` on 30 November 2026 (svelte-check and the unit tests ran again in it: the
  away record changed while the gate ran, so it wrote no stamp). Deployed 30 November 2026 02:05 UTC as version c99ae8af, live check 24 of 24; `/api/growers/open` answered `"open":false` and a post 503: posting closed until the secret is set.
