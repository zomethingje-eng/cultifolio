# Round 316: a plant's page waits for its species sheet before drawing what lies under the verbs

17 December 2026. The coordinator's ruling D67 and its scope of the same evening.

## Why

Round 299's gate on GitHub (run 50143874565) passed smoke-1:649 only on its retry in Firefox: at line 702, device B's
Log stayed shut for 5 s after openRow clicked its line. The first reading (round 274b's first pass closing a Log opened
before the collection was ready) could not happen: the Log is not in the page until the collection is ready. Probes
with an observer from the page's first script found nothing either: 10 runs in Chromium and 12 in Firefox, the Log
added once, never replaced, a click opening it every time.

The gate's trace (failed-firefox-3, downloaded on the owner's yes, read locally) answered it. The click was aimed at
the summary's middle, and the summary holds no control. The snapshot 13 ms after the click holds a section in no
earlier snapshot: #compare-card, "On Kitchen sill, against its habitat", drawn above the Log as the species sheet
answered (/api/corpus at 20:13:55.232, /api/sheets at 55.386; the click at about 55.59). The Log's line moved down under
the pointer between the press and its release, the two fell on different elements, and no click was dispatched.

Six blocks on a plant's page are decided by the sheet and sit above the Log: the key and name-change notices, noGbif's
line, the compare card (round 130), the month card (round 274b) and the habitat fold's lines. None can be known before
the sheet answers on a first read (each depends on what the sheet says), so none can have its place held.

Round 280's audit missed them because it ranked only what moved a control near the top of a page (on this page, the
name notices, which it moved under the verbs); the rest went to a second pass that never ran. The Log became a row that
opens on a press in round 274b, the day after the audit read round 268's code. Round 318 runs that second pass as a
measurement.

## What changed

- `src/routes/plants/[acc]/+page.svelte`: the part from the name notices down (the notices, the plant's figures, the
  cards, the habitat fold, the Log and every row, the foot) is drawn once the sheet has answered (ok, none or not
  reached), or at a ceiling of 600 ms (`SHEET_CEILING_MS`), with "Reading the species sheet…" in its place until then
  (new words on the page: on /changes and in /about/how's "lens-plant" line, r316b). The top (name, photograph, verbs)
  is drawn as before. A sheet that answers after the ceiling (`sheetLate`) draws its notices and cards at the foot of
  the page, under every row, for that visit: above only when known as drawn, otherwise under (round 280's rule 5). A
  notice about the plant's name or key that comes late is still drawn that visit, at the foot; on a visit where the
  sheet comes inside the ceiling it is drawn in its place, above. The ceiling is timed per species asked.
- Nothing is held when there is nothing to wait for (the coordinator's D72): the sheet already in the page's memory
  (`sheetInMemory`, $lib/ui/index.svelte.ts: the corpus read and the sheet's bucket answered in this page's life); a
  device offline; a hybrid with no space to compare, which can draw neither card (its notices, if any, go to the foot).
  Between visits the service worker keeps the sheet's bucket, but /api/corpus is asked on every page load and never
  cached, so a fresh load waits for that one request (about 70 ms on a wired line) even for a species read before.
- The ceiling, measured on the live site on 17 December 2026 from a wired line, ten reads each: /api/corpus 54 to 79 ms
  (p90 77); a sheet bucket the edge had not kept 230 to 555 ms (p90 450); one it had 80 to 117 ms (p90 105). A first
  read is the two in turn: nine in ten inside about 530 ms, so 600 ms. A device whose worker holds the bucket waits for
  /api/corpus alone. A slow server sends more visits down the late path: in the run of every plant-page spec on this PC
  (two workers, wrangler dev under load) a sheet delayed 150 ms on each source came after the ceiling, which is the
  argument for drawing from the worker-held sheet (Not done, below). On these figures about one first read in ten of a species whose bucket the edge has not kept
  reaches the ceiling, and none where the edge or the worker holds it. A poor signal (a greenhouse) was not measured: it
  adds its round trip twice to a first read and once to a worker-held one, so at 300 ms a trip most first reads would
  reach 600 ms; the grower then waits 0.6 s for the rows, and the sheet's blocks come at the foot.
- The page's top (the coordinator's D75). The first run of r316a on the mend found the plant whose name the reference
  lacks still moved every row, and the verbs, up 41 px at 1280 and 29 px at 390: three rooms the top held while the sheet
  was asked were given back when it brought nothing (the photograph offer's line, round 78; the hero's room with
  reference photographs on, round 79; the "Species page" button's place at the end of the verbs row, round 274b, whose
  going slid "···" left). Live on every fresh load of such a plant. Each is now kept for the visit once held (`roomsHeld`,
  set as the sheet is asked; not where the sheet is in memory or the device offline): the offer's line and the button's
  place empty, unseen, out of the accessibility tree and taking no focus. The hero's room, with photographs on, says why
  it is empty in one muted line, beside the hero's own "add your own": "The reference has no photograph of this species",
  "No species page under this name, so no reference photograph", "The reference was not reached, so its photograph was
  not asked for" (rule 2: not reached is never said as none), and "The reference's photograph did not load" for a
  photograph that fails (that line stood under the name, and the hero closed). The sheet is asked by name, not by key, so a
  plant with no key can still have one; the case known at once to bring nothing is a hybrid that is not a named one, or a
  cultivar with no species stated, and there nothing is held (r316a 4).
- What a grower with reference photographs on sees on every fresh load of a plant the reference lacks (or one whose
  species has no photograph): the hero's room, 284 px, with one muted line in it and "add your own" as a link (at least
  the page's minimum target), Water near y 500 at 390 px. The species link's room is let go when the sheet comes
  inside the ceiling, since nothing under the verbs is drawn yet; it is kept only past the ceiling, where it can stand
  as an empty row under the verbs at 390 when Photo is in the row (48 px; the coordinator's question on the first
  screenshots).
- The kept hero room (reviewer reply 27): drawn as the "Add a photo" tile is with photographs off (the dashed edge, the
  sunk ground, the camera mark), the reason and "add your own" under the mark, and the whole room one button that adds
  a photograph (the same action as the photograph's credit), named "<the reason> · add your own"; 284 px as before. It
  stands empty, and so is drawn so, in four states: the sheet has no photograph of the species; no species page under
  the name; the reference not reached; the reference's photograph did not load.
- "Added · at Kitchen sill" (reviewer replies 27 and 28): the screenshots' fixture held no day of acquiring, and the
  page drew "Added" with nothing after it for any plant without one (`Added {fmtDate(a.acquired)}`, fmtDate giving ''
  for none; a date cleared in the add form, or an import with no Acquired column). Reply 28 ruled the word: the line
  read the grower's day of acquiring while the card under it counts "since it was added" from the record's making, so a
  plant acquired before it was entered contradicted itself. The line says "Acquired {day}", or "Acquired, day not
  recorded" (r316a 10, FAILED on 3f5bea0e); the card keeps "added". Every other place that prints the day already uses
  the field's word: the add and edit forms ("Acquired"), the log's first entry ("Acquired"), the plant table's column
  and the list's filter ("Acquired", "Year acquired"), the import ("Acquired", "Date acquired", "date acquired"), the
  export's heading (`acquired`), the report ("acquired {day}"), the first line for a stated provenance ("acquired" or
  the form, "from …", the day). Places that print "Added" and stay: the toast "Added as <number>", a photograph "Added",
  "Added on this walk", "Added to this view" (a pin), "Added <name> to your wanted list": each the act of adding here,
  none the day of acquiring. The fixture's plants now carry a day.
- Whether a plant's record says its name matched (reviewer reply 27): it does not, reliably. `taxonKey` holds the
  reference's key where the add form's check found a sheet, and the picker's GBIF key where it found none or was not
  reached; a typed name the form does not check holds none. So "checked, no match" and "matched" both hold a key, and
  no field says which. A field that did (set by the check's "none", with the corpus id it was read under, cleared when
  the name changes) would let such a plant hold no room from first paint; it goes stale when the reference gains the
  species, which is the remembered absence below in another form. Not built.
- The name's words (D77): the sheet's words about the plant's name (no species page under it with "Is it an older
  name?", the older-name result, the page found under another name with "File it under…", the not-reached line with
  "Try again") stood in the line under the name; at 390 px their arrival wrapped that line and moved the verbs 23 px
  down (the failure of r316a 1 and 5 on the D75 build). They stand now first among the held notices (`#name-ref`), with
  the key and name-change notices round 280 moved there; their ids and behaviour are as before (the 11 specs that find
  them find them by id), and the line takes its own class so that the specs reading `.vern` still find one line.
- The species link's held room carried "Species page" where the link reads "Compare: <name>" (the name compared is
  the plant's own, known at first paint): its arrival slid "···". The room carries the link's own words.
- The payoff of a plant just added (D78), drawn above the verbs from "Reading the species page…" to a card of several
  lines, moved Water on the visit a new grower presses it most. It is drawn with the held part, first under the verbs,
  its own "Reading…" line dropped. On the usual path it is drawn in place at once: the add form (`checkedKey`, a
  species-rank name with a key, as from a species page) reads the sheet's bucket before it saves and opens the plant's
  page without a load, so the bucket is in memory and nothing is held (read from the code; r316a 7 adds from Copiapoa
  cinerea's page and finds no held line was ever drawn). Where the sheet comes after the ceiling on that visit, a
  one-line room of fixed height stands in its place, "Reading the species sheet…", then "Against its habitat: at the
  foot of this page", a link to the payoff, drawn at the foot with the other blocks (r316a 8, 390 and 1280).
- Every read of the sheet's state from the page's top to the Log, closed (the coordinator's list of 17 December):
  the hero photograph and its credit (held, a fixed room), the hero's room and a failed photograph (kept, D75), the
  photograph offer (kept), the name's words (moved, D77), a hybrid's parent links (the index's, same words, no move),
  the payoff (moved, D78), the Photo verb (follows the hero's room), the species link (kept, its own words); under the
  verbs, the notices, the compare card, the month card and the habitat fold (held).
- The page-ready rule: no helper or spec wait was changed. A row is attached only once the part under the verbs is drawn,
  so openRow's wait for the row (tests/e2e/helpers/record.ts) waits for the sheet, or the ceiling, as it stands; the
  specs that go to a plant's page are run, not reasoned about (the 123 files, Chromium and phone).

## Not done (a proposal for the owner)

A fresh load waits for /api/corpus even when the service worker already holds the sheet's bucket, since the bucket is
asked for under the corpus id that answer gives. Drawing at once from the worker-held bucket under the corpus id the
device last saw (`cultifolio.corpus`), and keeping that sheet for the visit even if the id has since turned, would take
the wait away for every species read before on the device. Its costs: a sheet up to a day old for one visit (it still
says its own day), and a second rule beside the corpus id's turn-over of the caches. Not built; the coordinator puts it
to the owner with the figures above.

A plant the reference lacks, or whose species has no photograph, holds the hero's room (284 px, its line) on every
fresh load with reference photographs on. The device could remember, on the plant, that the reference had no
photograph when last asked, and hold no room on the next visit: a stored field (synced with the plant), and a line on
/about/how. Its costs: a field the sync carries for one picture's absence; a photograph the reference gains later is
then drawn late, moving the verbs once on that visit (the room is held again after it); and the field must be cleared
when the plant's name changes. Not built.

## Tests

- r316a (new): /api/sheets and /api/corpus held until the test lets them go.
  1. Water, "···" and every row's line (Log, notes, Photos, medium, cold nights, provenance) and the foot's link, measured with the sheet
     unanswered and again after it: none moved, at 1280 and 390 px, for a plant whose page draws the card and the month
     card and for one whose species has no sheet.
  2. A press on the Log's line, down before the sheet's blocks arrive and up after: the Log opens.
  4. A hybrid's top holds no room: Water stands where it ends from the first paint (390).
  5. A name the reference lacks, photographs off and on: Water, "···" and the Log's line do not move as the sheet comes;
     with photographs on, the kept room says its line (390). It takes the two screenshots for the owner.
  6. A reference photograph that fails to load keeps its room with its line, and nothing moves (390).
  7. A plant added from its species page: nothing held, the payoff in place under the verbs and above the Log (390).
  8. The added visit's sheet after the ceiling: the room one line before and after, Water still, the payoff at the
     foot, the room's link to it (390 and 1280).
  3. A sheet inside the ceiling draws its blocks in their place, above the Log, and nothing moves after.
- On 3f5bea0e (main), 17 December 21:25 UTC: r316a 1 (both plants, 1280 and 390) and 2 FAILED, 7 of 8 (tests 1 to 3).
  On the first mend: the card's plant passed; the plant the reference lacks failed on the top's rooms (above).
- docs/GATE-FAILURES.md: a LATE DRAW guard line. The sighting's row is round 299's (1ba35f1e on round-299), which names
  this round as the mend.

## The checks before the push (18 December, 00:21 to 00:43 UTC)

- One build. r316a and smoke-2 in Chromium and phone: 36 passed; in Firefox: 34 passed (no retries). The four
  screenshots for the reviewer are from this run (r316a 9 and 11).
- The 52 specs that read the name note, the kept rooms, the first line or a plant page's layout and budgets, Chromium
  and phone, 2 workers, no retries: 490 passed, 1 skipped, 1 failed: r67v V10 (CLS 0.0145, round 309's own and failing
  on its build too; not this round's).
- svelte-check: 0 errors, 3 warnings (the two old ones, and `.hero.kept .spcred`, a selector left from the room's first
  shape; 316b removes it).
- The whole unit suite: 1 failure, r73h's harness rule reading smoke-2 for the failed photograph's old words; pointed at
  the line's words (the rule unchanged: the line is read after the species link); then 891 files passed.
- Reviewer reply 30's four points (one slot under the steps, the footer during the wait, "Species page" arriving, the
  number's gap under the tile) go to round 316b, from this push, by the coordinator's ruling.
