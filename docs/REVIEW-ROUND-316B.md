# Round 316b: the plant page's follow-up to round 316 (reviewer replies 30 and 34)

## For the reviewer first: a push-back on reply 34's words, to overrule if you will

Reply 34 asked that a grower's photograph that never comes say so "with the words the empty reference room already
uses for a failed photograph" ("The reference's photograph did not load", so "Your photograph did not load"). Read from
the code, every way a photograph's record can stand on this device with no pixels:

1. Sync brought the record before its pixels: the server answered 404 ("not uploaded from its device yet"), 503 or
   another 5xx (asked again next run), or the run stopped or has not reached it (sync/engine.svelte.ts, the photographs
   it lacks). It may come at a later run.
2. Sync fetched the pixels and they would not open, or did not hash to the record's sha: set aside, never written.
3. A restore or merge from a backup whose file holds the record and not its pixels (backup.ts: "their records are in
   the file, their pixels are not"; io.ts skips a photograph the file cannot supply).
4. Storage cleared: records and pixels are in the one vault, so a whole clearing leaves no record; only a partial loss
   leaves one.
5. Adding and removing cannot leave one: the pixels go in first and come out again if the record fails; a removal puts
   them back if it fails.
6. The vault holds a copy it cannot open (a sealed photograph its read fails on): the read throws.

In 1 to 4 nothing failed to load: this device holds no copy. In 6 a copy is here and could not be read. So the room
says "Your photograph is not on this device" (1 to 4, the vault's answer that it holds none) and "Your photograph could
not be read on this device" (6, the read that throws; on a116bdb2 that promise was left unhandled and the room waited
for good too). The alternative, your words: "Your photograph did not load" for both.

## The reviewer's ruling (reply 35)

Both drafts stand: "Your photograph is not on this device" (the store holds no picture) and "Your photograph could not
be read on this device" (a copy it cannot open), held in one place on the plant page (`OWN_GONE`); the reference room
keeps "did not load" for its own failure. The button's name "<words> · open its record" is accepted.

His two questions of fact, from the code (read only):

1. Does a sync run's report say a picture was fetched and set aside, and why? Counted, misnamed, the why unsaid. The
   engine notes it in its set-aside list with the reason ("photo: pixels do not match the record", or the opening's
   error) and kind 'photo' (sync/engine.svelte.ts, `note`). The sync page's "Could not be read here" card counts that
   list, but its sentence calls every entry "sync bundles on the server" (routes/sync/+page.svelte): a set-aside
   photograph is counted as a bundle, and the reason is kept but not shown. For the next round that touches sync: a
   line of its own, such as "1 photograph was fetched and set aside: it did not match its record".
2. Is a set-aside picture asked for again? Not by the version of the app that set it aside: the run skips it ("set
   aside by this build: not asked for again"). After an update, the new version takes it off the list and fetches it
   once more, and sets it aside afresh if it still fails.

## What changed

- One slot under the steps row (reply 30, 1): the wait line, the name's note and the late payoff's link share one
  class, the 14 px gap and one size and line height; the words no longer drop 14 px when the sheet answers.
- The footer during the wait (reply 30, 2): the wait line stands at least a first screen tall, so the footer is not on
  the first screen to be pushed off it. Round 316's measure did not count the footer: its set of boxes stopped above it,
  a gap in the test, not a property of the page. r316b 13 reads the footer's top and one layout-shift reading across the
  answer.
- "Species page" arriving (reply 30, 3): r316b 14 measures the verbs row and the steps row's top before and after the
  answer at 390, 360 and 320 px, photographs on, a matched and an unmatched name. Round 316's ground for letting the
  link's room go inside the ceiling ("nothing under the verbs is drawn yet") was wrong: the steps row is.
- The number under the tile (reply 30, 4): the tile 270 px and 14 px under it, the room 284 px as before.
- The grower's photograph (reply 34): the words above, in PhotoImg's own room (`missing`, `unreadable`); every other use
  of PhotoImg is unchanged. The cover's button is named "<words> · open its record".
- The photograph sync brings while the page says it is not here: the cached answer stood until a reload (collection.urls
  kept it; PhotoImg asked again only for a new id), so the page would have gone on saying something false. Sync now
  tells the collection when it writes a photograph's pixels (`photoArrived`: the cache entry goes and a per-photograph
  count rises); PhotoImg reads its own id's count and asks again. Nothing changes in what sync fetches or when.
- Storage versions unchanged: DB_V, FOLD_RULES and BACKUP_V are as they were; the count is held in memory only.
- `.hero.kept .spcred`, a selector left from the kept room's first shape, removed (svelte-check's third warning).

## Tests (r316a-sheet-held.spec.ts)

- r316b 12: the slot's top, gap, size and line in the three states.
- r316b 13: the footer under the first screen during the wait; the layout shift across the answer under 0.01.
- r316b 14: the verbs row and the steps row, before and after the answer, at three widths.
- r316b 15: a record with no pixels: the words, the button's name, the room 260 and 430 px, Water unmoved.
- r316b 16: a copy that cannot be read: its words and the room.
- r316b 17: two devices; the second joins while the server hands over no photograph, opens the plant (the words), then
  the server answers and the page's own pull writes the pixels: the photograph in the same room, nothing under it moved.
- r316a 9: the tile 270 px with the gap, the room 284 px.

## The first run's findings (18 December, 03:52 to 04:15 UTC)

The first run on the PC, on 716eed64 with round 316b over it, found three things, each mended before the second run:

1. **Reply 30's point 3 was real.** For a name the reference lacks (2026-0002), with photographs on, the verbs row stood on two lines during the wait (the species link's held place took the second) and on one once the sheet answered "none", at 390, 360 and 320 px. The steps row under it rose 48 px (Chromium 580 to 532 px, the phone project 592 to 540). The matched name did not move. Round 316 let that place go inside the ceiling on the ground that nothing under the verbs is drawn yet; the steps row is. The mend keeps a held room for the visit, inside the ceiling too, as the photograph's room already is: the skeleton's condition is `ref === 'loading' || roomsHeld` (it was `... || (roomsHeld && sheetLate)`). The cost is an empty place at the row's end, on its own line at 390 px with Photo in the row, for a name the reference lacks; r316a 9 now expects it, and its photographs-on screenshot shows it for the reviewer's ruling.
2. **A grower's photograph brought by sync was drawn, but the room kept the words of its absence as its name** ("Your photograph is not on this device · open its record"). PhotoImg now tells `onmissing(null)` when the pixels are there, and the page lets `coverGone` go. Found by r316b 17.
3. **Tests 15 and 16 planted photograph records with no `bytes`,** a field a photograph's record must hold, so the page saw no photograph and drew the "Add a photo" tile. The tests' fault; their records now hold it.

The offline install is unchanged: 259 files on main's build and on 316b's. The budget step of that run ran at two workers in every engine; its one failure, r85u A16f in the phone project, is round 322's, and the second run takes the gate's counts (2, WebKit 1, Firefox 1).

## The second and third runs (18 December)

The second run ran at the gate's worker counts (2, WebKit 1, Firefox 1), on the tree with the first run's mends. Its results:
- The offline install: 259 files, as on main.
- The round's own specs (r316a and smoke-2): Chromium with the phone project 49 passed; Firefox 42; WebKit 41 passed and 1 skipped.
- The budget specs, in four engines: 140 passed, r85u A16f among them.
- The 52 plant-page specs, in Chromium and the phone project: 490 passed and 1 skipped. The one failure is r67v V10, round 309's own.

The pictures of that run showed the words of a photograph that is not here at the room's top, partly under its date. The cause: the page's rule for the waiting tone (`.heroimg :global(.ph-wait) { display: block }`) outranked PhotoImg's `.ph-gone { display: flex }`. One rule, `.heroimg :global(.ph-gone) { display: flex; }`, sets them in the middle, and r316b 15 now holds the words' middle within 2 px of the room's.

The third run repeated only the tests that read the photograph's room: r316a 9, r316b 15 to 17, and smoke-2's failed-photograph test. It ran in Chromium, Firefox and WebKit at the gate's counts: 18 passed. So the centring check ran in three engines. The phone projects (phone, phone-webkit) run only tests tagged @phone, and r316b 15 to 17 carry no tag, so no run of this round has run them there: not the second run, not GitHub's gate. Only the tagged r316b 12 to 14 run in the phone projects.

The round is pushed stacked on round 321 (39b12440): its new ceiling for r80u offline 2 keeps GitHub's gate from failing on a cold front page's count alone. Round 321 changes one test file and two docs, none of this round's, so the specs were not run again for that rebase.

## The first push's refusals (18 December, 07:10 UTC)

The pre-push hook refused the first push on three unit tests, each mended:

- **fold-rules.** The fold's hashed source covers `pull()`, and the one line telling the collection a photograph's pixels were written is in its photograph loop. No fold or snapshot changes, so the hash is re-recorded under FOLD_RULES 8. DB_V, FOLD_RULES and BACKUP_V are unchanged.
- **r63h-engines.** r316b 13 reads layout-shift entries, which only Chromium gives. In Firefox and WebKit it would pass on nothing. It is now marked `chromiumOnly` with that reason, and it runs in Chromium and the phone project.
- **r67h-harness.** r316b 16 writes a sealed copy into the photographs' pixel store by hand. That is no change and no arrival row, so the line is marked `raw-ok:` with why.

## Not done

- A restore or merge writes pixels without telling an open page (io.ts); a restore reloads the collection, and a page
  open beside it is out of this round's scope.
