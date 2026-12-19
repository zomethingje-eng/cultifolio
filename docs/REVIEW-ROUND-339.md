# Round 339: a letter followed with no script stays at its heading when the fonts come late

19 December 2026. The coordinator's round of 19 December, built on main 7af9da76, branch round-339. r208b 8 at 1,280 px in Chromium failed about one run in five on main: the letter W's heading at 99.3 px with scripts off, against 120.7 px with them on. This is GATE-FAILURES' LATE DRAW row of round 271, seen again in rounds 333 and 324 to 326. The coordinator asked for three things: find what draws late, hold its room from the first paint, and write a test that fails on main every time, with the late part held by a route as round 318 did.

## What was wrong

r208b 8 compares two loads of the W heading's top:
- with scripts on, a click on the letter index's W;
- with scripts off, `/?by=genus&from=W#l-W`, where the browser's own jump does the work.

The browser re-aims a jump to its fragment only until the load event, or until the reader scrolls. The decision of 16 December took the cause to be the photographs' boxes on the catalogue address. A probe on main's build (1,280 px, Chromium) found otherwise.

1. **The photographs' boxes were already held.** Each tile, square and lead photograph has its width and height. With the photographs refused or served, scripts off or on, W stands at the same height once the page is still (1,819.1 px and 1,830.7 px from the top, the same either way).
2. **What moves is the lead's link line.** "The whole page for Copiapoa cinerea (a different species each day, …)" is 740 px wide at 1,280 px. It runs to two lines in the stand-in face (the metric-matched fallback for Source Sans 3) and one in Source Sans 3 itself, 21.7 px shorter. At other widths the two faces break it alike (390 to 1,100 px read).
3. **Why the change is not absorbed.** With the fonts held by a route, scripts off and the photographs refused:
   - the load event comes first, with the heading at 121.1 px;
   - the fonts land after it, and the heading moves to 99.3 px, with scrollY unchanged at 1,428.

   The rows (`.rows`) had scroll anchoring off from the first paint, set in round forty-eight so the page's script keeps the scroll itself as a letter's window fills in upward. So nothing held the heading once the browser stopped re-aiming. When the photographs load, the load event waits for them and the fonts come first, so the jump lands right. That is why the failure needs the runner's proxy, which refuses outside hosts at once, and a slow font: about one run in five.

A reader on a slow connection with scripts off, or one following a letter before the page has started, saw the same 22 px.

## What changed

- **src/routes/+page.svelte.** The rows' `overflow-anchor: none` now applies only once the page has started. It is keyed on `.rows.own`, set from `live`, round 214's start flag: true in the page's mount, and already true on an in-app visit. Before the start, and with no script, the browser's own anchoring keeps the heading where the jump put it, whatever changes height above it. That holds whatever the lead's species is that day, and for any other late line.
  - The page's own jump and its upward fill each wait at least a tick before they scroll, so the class is on before either one runs.
  - Keying on `html[data-ready]` was tried first and set aside. The layout sets it only after the late parts arrive, so an upward fill could run before it, with the browser's anchoring and the script's own scrollBy both correcting.
- **Why the rows had anchoring off, and why that holds before `live`.** The rule came in with round forty-eight
  (28a3118d, 2 October 2026), the commit that made a letter's window fill in upward. Its record says the list "prepends
  it, and corrects the scroll by the height added (by hand; Safari does not anchor)". The code's own comment is that the
  scroll is "corrected by hand, since Safari does not anchor it". With the browser's anchoring on as well, Chromium and
  Firefox would correct the same prepend twice and move the row the reader is looking at. That fill (`growBefore`) runs
  only from the page's script: its observer and scroll listener are set by an effect as the page mounts, the rows are prepended only after a fetch answers (by then `live` is drawn), and with no script
  the "Earlier" link loads the earlier rows as a new page. So nothing prepends rows before `live`, and with scripts off
  anchoring stays on for good with nothing to correct twice.
  - **Its test:** smoke-3's "round forty-eight: a window opened partway (a letter, ?at=) fills in the rows before it as
    the reader scrolls up, and the list is whole (2)". The row the reader was looking at must stay within 4 px.
  - **Whether that test catches the fault.** A scratch copy (never committed) adds `.rows { overflow-anchor: auto
    !important }` after the start, on main's build, and checks that the rows' computed `overflow-anchor` is `auto`.
    It passed 3 of 3 in Chromium and in Firefox, and once more with the check and a log of every scroll step. The log
    reads 2,625 px (the test's own scroll), then one correction of 226 px in Chromium and 225.6 px in Firefox: one
    correction, not two. Since round forty-nine, `growBefore` measures the row the reader is looking at after the rows
    go in (`anchor.getBoundingClientRect().top - wasAt`) and scrolls only by what is left. So the browser's own
    anchoring, where it acts, leaves nothing for the script to correct twice.
    - So the double correction round forty-eight named cannot come back before `live`: nothing prepends rows then. With
      today's fill it does not arise at all.
    - The rule stays once the page has started, as round forty-eight left it.
    - No test can be written that fails with anchoring on in the rows, so none is added for it.
  - **The test as it is, on the round:** passed in Chromium, Firefox and phone (see "Checks").
  - **A letter tapped before the start** (r214b 11, the rows filled in once the page starts): passed (see "Checks").
- **src/lib/changes/rounds.ts.** The round's line.
- **docs/GATE-FAILURES.md.** Row 101 says what round 339 found and did.

## The test

**tests/e2e/r339a-letter-anchor.spec.ts**
1. **r339a 1 (every engine with scroll anchoring).** Scripts off at 1,280 px, with the photographs refused. Once the page has loaded (the browser no longer re-aims its jump) and W's heading is still for two reads in a row, the lead's link line above the rows is made 22 px taller, the change the font swap made. The heading must stay within 1 px.
   - This is its third form (after the second gate, below). The first two held the fonts by a route and ended the re-aiming with a wheel notch; on GitHub's runner the notch's scroll landed after the test's read. The fault is the line growing above the rows, so the test grows it directly: no fonts held, no wheel, and it runs in Firefox too.
   - It does not wait on `document.fonts.ready`: in Firefox with scripts off that never settles, and the test timed out on it 10 of 10.
   - An engine with no scroll anchoring skips it (the test asks `CSS.supports('overflow-anchor', 'none')`). Playwright's WebKit has it, and the test runs there.
2. **r339a 2 (@phone).** Once started, the rows have anchoring off, for the script's own fill. Skipped where the engine has no scroll anchoring.

## Checks

On round-339's tree (7af9da76 plus this round's change, uncommitted while running), each run under the PC lease at 2
workers (WebKit and Firefox 1):

- **r339a 1 on main's build:** the first form failed 3 of 3 (twice the move, 121.1 px to 99.3 px, once a timeout on the
  load event that a held font never lets fire). The second form failed 5 of 5, all the move (81.1 px to 59.3 px).
- **r339a 1 on the round, keyed on `data-ready`:** 5 of 5 in Chromium. In Firefox it timed out 5 of 5 on
  `document.fonts.ready`, so the test is now Chromium-only. With r208b 8, 18 of 18 in Chromium, phone and phone-webkit.
- **On the round, keyed on `live`, with a build:** the 45 specs that open the catalogue address by grouping or letter,
  or read its fill, in Chromium and phone: 598 passed, 2 skipped, none failed or retried. r339a, r208b, r73p, r194b,
  r271b and r102a in Firefox, WebKit and phone-webkit: 67 passed, 2 skipped.
- **Round forty-eight's guard and the catalogue address's no-script tests,** in Chromium, Firefox and phone, no
  retries: 88 passed. That is:
  - smoke-3's three round forty-eight tests;
  - r214b, both describes, at each width, with 11 (a letter tapped before the start);
  - r339a;
  - r208b 8 at each width;
  - r104b 5, r75g grown 2, r87 look 4 and r318b 1;
  - smoke-1's server-side front page.
- **The proof copy with anchoring forced on,** on main's build: 12 passed (3 runs each of the copy and the original,
  Chromium and Firefox), and 2 more with the computed-style check and the scroll log.

## The first gate (c42e9334, 19 December)

The GitHub gate was not a pass. In the chromium shard 2 of 4:

- **r339a 1 failed on both tries.** "Before the fonts" read 120.9 px, and "with them" 80.7 px. The 40.3 px between them
  is one wheel notch: the runner delivered the wheel's scroll after the test's read of the heading had settled, so the
  test took the notch for the fonts' move. On the PC the wheel landed first (81.1 px before the fonts, on main). The
  test now waits until the wheel has scrolled before it reads. On the PC, main failed 5 of 5 (81.1 px, then 59.3) and
  the round passed 10 of 10.
- **r318a cold, / at 390 px, passed on its retry.** Its first try waited the whole 180 s for `html[data-ready]`, under
  the test's own 4x CPU throttling and a 1.6 Mbit/s, 150 ms network. The cause is not found; it is the first sighting.
  - Round 339 does not reach it. Its change in src/routes/+page.svelte is on `.rows` alone, drawn only off the front
    page (`!front`), and it changes nothing in the layout. A probe of / on main and on the round (390 and 1,280 px,
    scripts on and off) found no `.rows` on either. The one difference on / is the round's line, first in the latest
    changes.
  - Twenty runs under load passed on each side: main 20 of 20, the round 20 of 20.
  - It is a GATE-FAILURES row (LOAD?, one sighting).

## The second gate (990a979d, 19 December)

- **r339a 1 failed on its first try and passed on its retry,** with the same figures as the first gate (120.9 px, then 80.7):
  the wheel's scroll again landed after the test's read. Waiting for the scroll was not enough on the runner.
- **The test's third form** (above, under The test) grows the lead's line directly, which is the fault itself without the
  timing: no fonts held and no wheel, so it runs in every engine with scroll anchoring. The coordinator agreed to it.
- **Firefox holds the heading.** The rewrite's first run on the round timed out in Firefox 10 of 10, on a wait for
  `document.fonts.ready`, which never settles there with scripts off. A probe with no such wait read W at 121.2 px before
  the line grew and 121.2 px after it; the wait is gone from the test.
- **On main's build** (7af9da76), the third form failed 15 of 15, every run the 22 px move:
  - Chromium 5 of 5, 121.05 px before the change and 143.05 px after it;
  - WebKit 5 of 5, 121.12 px, then 143.12;
  - Firefox 5 of 5, once 121.34 px, then 143.34, and four times 99.34 px, then 121.34.
- **On the round:** r339a in Chromium, Firefox, WebKit, phone and phone-webkit, 10 runs each, no retries: 80 passed,
  none skipped.
- **Under load:** r339a 1 twenty times in Chromium beside r208b's eight tests at 2 workers, no retries: 200 passed.
- **The reader line** is now the reviewer's (reply 51, entry 13), 24 words by its count: before the page's scripts start, or with
  scripts off, the rows keep the browser's scroll anchoring (`.rows.own` turns it off only once the page has started),
  which is what holds the heading. The /changes lines under it stand.
- A second GATE-FAILURES sighting of r339a 1 (TEST) is in its row.
