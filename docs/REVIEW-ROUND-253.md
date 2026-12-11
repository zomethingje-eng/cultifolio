# Round 253: the change check, and r82u 14 settled

Two things, in the order the owner set on 11 December 2026: the check on figures that move between daily runs with no
step writing them (the owner's question 3 of that day, "yes, build the page-level check after 252"), and r82u 14, seen
in the gates of rounds 249 and 252, which the owner's rule settles before any other round ships ("a second sighting is
fixed before the next deploy").

## 1. The change check

A page's figures are its dossier's, and the index carries what the site's lists, filters, search and views read of each
page. A page no step wrote since the last index has the same dossier, so its own figures in the next index must be the
same. One that moved, moved for a reason no step records: the index's own rules, a file read at index time, or a write
that went round the builder.

- **The ledger.** Every write of a dossier goes through `writeAtomic` (scripts/write-atomic.ts). Once the builder names
  a ledger, each dossier written is added to `corpus-writes.txt` with the step that wrote it. The builder names it for
  every run but a dry run or the fixtures; the index's own restamping is held out of it (`ledgerHeld`) and passed to the
  comparison apart. The names step and every fill run inside the builder's process; the photograph steps write image
  files, not dossiers.
- **The comparison.** `--index` reads the figures the last index kept (`corpus-figures.json.gz`), compares each page's
  own figures with them, and prints two lines: how many pages' own figures moved with no step writing them, of how many
  compared, and how many pages' change stamps moved with no step writing them. The pages and the fields go to
  `index-moves.txt`. It then keeps this index's figures for the next and empties the ledger. An index skipped as up to
  date says 0 of each.
- **Fields decided elsewhere.** The nearest habitats, the names by another author, the slugs made unique, merged pages,
  the photographs judged against names held elsewhere and the cultivation count move with other pages or files, not with
  the page: counted apart, stopping nothing (`CROSS_FIELDS`, scripts/index-moves.ts).
- **The daily plan.** Its review reads both counts and stops unless both are 0 (`expect MV = 0`, `expect US = 0`). A
  round that changes what the index reads of a page moves figures by its own rule: the review stops, the moves are read
  against the round's change, and the run goes on with `--go-on`.
- **The first run.** The figures are kept from the index as it stands before the first daily run on this code, so the
  first comparison has something to compare with.

The four files are the builder's working state, not the record, and are not in git (.gitignore).

## 2. r82u 14: the cause, the fix and its guard

r82u 14 holds every request of compare's page on a route, waits for two drawn frames, then lets the requests fail and
checks that the columns say so. It passed only on its retry in desktop WebKit in rounds 249 and 252 (each then 20 of 20).

**Reproduced.** Run 200 times in WebKit and phone WebKit, four at once, with the test naming what it waited on: 2 failed,
both desktop WebKit. Both traces read the same: the page ready at 1.3 and 2.8 s, then the two-frame wait open 57 s
until the test's 60 s ran out; the moment the hold ended at teardown, the held requests failed and the page answered
again. Under load WebKit sometimes drew no frame while the page's photographs were held. The test waited for frames
before it let the photographs go, and the frames waited for the photographs. Round 252's gate stopped one step later
(the poll on the photographs, after the release), which its log alone did not show; the measure below covers both.

**Fixed.** The frame wait is bounded: two frames or 2 s, whichever comes first, then the release. The frames are
counted by `waitForFunction` with `polling: 'raf'` (its predicate read once at once, then once a frame: a third reading
is two frames) and its `timeout: 2_000`, Playwright's own limit, kept outside the page, so a page that draws nothing
cannot hold it. A fixed sleep would have stood for no state (r85q), and a predicate that returns a promise is barred
(r85m 6; on this Playwright all three engines in fact wait for such a promise, measured 11 December, but the guard
stays). What the test proves
is unchanged: the columns are drawn again at hydration, before the release.

**Measured.** With the fix, 400 runs (200 in each WebKit project, four at once, beside the backups' archive): 400
passed, and 400 of 400 in each of its two later forms. Before it, 2 of 200 failed in the same conditions.

**The guard.** r253b reads every spec: between a route whose handler waits on a promise the test holds and the line that
lets it go, no spec awaits a two-frame wait without a time limit. Its rule is proved on samples. On 932c88e5 it finds
r82u 14's wait (tests/e2e/r82u-pages.spec.ts:277). No other spec waits for frames while it holds requests: r86m 1 and
r208b read the page's state during their holds and wait for no frame.

## Tests

- tests/unit/r253a-change-check.test.ts: the comparison (a page no step wrote whose own figures moved is listed with its
  fields; one a step wrote is not; fields decided elsewhere counted apart; new and gone pages counted; a stamp moved with
  no write said); the ledger (a dossier written is named once the builder names a ledger; the index, other files and a
  run with no ledger add nothing); `--index` on the fixture's pages in a folder of its own (the first keeps the figures;
  a dossier changed round the builder is caught, its figure and its stamp; one a step wrote is not; an index of the same
  dossiers says 0); the daily plan's review checks the two counts. On 2fb0cffd: FAILED (no scripts/index-moves.ts, no
  ledger, --index printed no change check, the plan had no such check).
- tests/unit/r253b-frames-under-hold.test.ts: the guard above. On 932c88e5: FAILED (r82u 14).
- tests/e2e/r82u-pages.spec.ts: r82u 14's frame wait bounded; on a timeout it prints each photograph's state and each
  held request's fate.

## Gate

Gate a (11 December 2026) stopped in its unit tests, the browsers not run: r72d read the builder's restamp line,
now held out of the ledger (`ledgerHeld`), and r85q counted the first form of r82u 14's limit (`waitForTimeout` in a
race) as a ninth fixed sleep. r72d reads the new line; the limit is Playwright's `waitForFunction` timeout.

Gate b stopped in its unit tests too: r85m 6 bars `waitForFunction` given a predicate that returns a promise, which
the second form did. The frames are now counted by polling once a frame.

Gate c (11 December 2026, 19:08 to 21:06 UTC) ran to its end: 3,954 passed (the 11 changed and budget specs first,
293, then 3,661), 53 skipped, every test first time in every engine; r82u 14 among them in both WebKit projects.
