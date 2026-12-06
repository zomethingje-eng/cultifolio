# Round 229: Add's wait, measured, and one guard for it

Track A, 6 December 2026, on 580e750 (merge7), at the coordinator's request: "Adding… held past 5 s" was seen a second
time, and the owner's rule (docs/GATE-FAILURES.md) asks a guard of the round that sees a cause twice. The coordinator's
order: measure first, find where the time goes, fix the page if a step is slow for a real visitor, and only if every step
is honest, one helper for every test that waits on the plant's address after Add.

## What it can move (the owner's rule (a))

- Budgets: none. The app is not changed. The tests' waits after Add are 10 s where most were 5 (and eight were 20, two
  15), so a failing Add costs a test 10 s before it fails.
- Flows: none of a grower's. In the tests: every flow that adds a plant and goes on from its page (40 files).
- Specs changed: the 40 files whose waits moved (below), `helpers/smoke.ts` (`addPlant`), the new `helpers/added.ts`;
  new: `r229a-add-wait` (unit), `r229m-add-time` (a measurement, skipped unless `R229_PROBE` is set).

## The two sightings

1. Merge6's whole gate (rounds 217 and 219 with track B's 206 and 208): four Chromium tests found the form still on
   "Adding…" after 5 s, the plant written. Round 223 found the next page's code fetched only after the press, on a
   server busy with the suite, and fixed the page: the form fetches it while it is open (`fetchNextPages`).
2. Round 225's run in five engines on bfd9a88 (track A, 6 December): smoke-2's "an unreachable reference is 'not
   reached'" held on "Adding…" past 5 s in Firefox, 2 of 12 runs on round 225 and 0 of 6 without it; round 225 touched
   neither the Add nor the plant page's loading.

## Measured

`tests/e2e/r229m-add-time.spec.ts` times one Add in the page's own clock and splits it:
- each read-write transaction on IndexedDB;
- the router's push of the plant's address;
- every fetch made after the press, or still arriving after it.

`scripts/dev/r229-add-time.mjs` sums its lines. It ran twice per engine and case: as a grower adds (from a species page's
link, with its key), and with the reference cut as smoke-2 cuts it. Each run was 20 Adds an engine, beside smoke-1 and
smoke-3 at the gate's two workers (WebKit and Firefox one each), on main (6b516c2, in a worktree made for it) and on
merge7. From the press to the plant's address, in ms:

| | Chromium | Chromium, cut | Firefox | Firefox, cut | WebKit | WebKit, cut |
|---|---|---|---|---|---|---|
| main, median / worst | 1214 / 2269 | 1064 / 1587 | 1081 / 1731 | 711 / 1731 | 1586 / 1672 | 1601 / 1645 |
| merge7, median / worst | 1651 / 3108 | 1749 / 2123 | 449 / 2869 | 1057 / 2019 | 1680 / 1975 | 1679 / 3419 |

None of the 240 Adds came near 5 s. The two trees differ by round 225 and the coordinator's 227t, neither on Add's path.
The medians differ by what else the two workers were running at the time.

Where the time goes (merge7, median and worst):
- **The name check, before the first write** (the medians as a grower adds; the worst of either case): Chromium
  1497 / 2962, Firefox 8 / 2604, WebKit 12 / 1662. Add awaits
  `checkedKey`: the link's key is checked against the reference's own for the name (round eleven, 2). That reads the
  corpus (`/api/corpus`, still arriving from the form's load when a test presses at once) and then the species' sheet
  (`/api/sheets`). In every slow run the first write began within 4 ms of the sheet's answer. The form says "Checking the
  name against the reference…" while it waits.
- **The writes:** two transactions, the taxon and then the plant with its outbox. Chromium 56 / 93, Firefox 41 / 83.
  WebKit 1294 / 1407: one plant is about 20 changes, written as 80 requests (20 `get` awaited one by one, then 20 adds
  each to `order`, `changes` and `outbox`), each about 15 ms in Playwright's WebKit on Windows, about 1 ms in Chromium's.
- **From the writes to the address pushed:** under 70.
- **From the push to Playwright seeing it:** under 0.7 s.
- **The next page's code:** never fetched after the press. Round 223's early fetch holds.

## What was decided

Every step is honest, and a visitor sees which one it is in. The name check waits on the reference, which is its point,
and says so. A grower presses Add after typing, not the instant the form appears, by when the check has answered. The
writes are milliseconds outside this WebKit. So nothing in the page is changed. What passed 5 s in the gates was the sum
under load, which Playwright's default of 5 s for an expect does not allow for.

The guard is one helper, `tests/e2e/helpers/added.ts`:
- `waitAdded(page)` waits for the plant's address for `ADD_WAIT`, 10 s: about three times the worst measured, so a real
  slowing of Add still fails (the coordinator's limit; the first draft had 20 s, what eight specs allowed one by one,
  which would hide one). An Add over 5 s that arrives is logged ("r229 slow Add: … s … in <test> [<engine>]"), so a slowing
  shows in a gate's log before it fails. When the wait runs out, it fails with what the form was doing: its status line
  ("Checking the name against the reference…" or "Adding…"), the button's words, any write error and the picker's line.
  A next sighting names its step, not a pattern that did not match.
- `addAndWait(page, press?)` presses (by default the form's own Add) and waits.

Every test that waited on the address after Add now waits through it: 90 waits in 40 files, `addPlant` included. Five are
left as they were, each for its reason:
- r85k's limit of 4 s is that test's point (the press does not wait on GBIF);
- r87t2, smoke-1 and smoke-3 (twice) follow a link to a plant, not Add.

`r229a` fails on any wait on the address after a press of Add that does not go through the helper. On 580e750 it finds
87 in 38 files; on this round, none.

No spec needs more than 10 s: each does one Add, and the two that hold the reference's answers (r70p, r84k-picker)
release them before the wait begins. r86n 1 holds the search 1.5 s by design, inside the limit.

## Not in this round: the next round's candidate

WebKit's plant write. In every WebKit run, the second transaction (one plant, about 20 changes) took 1.29 s at the median
and 1.41 s at the worst. It makes 80 requests: `storeIn` in `vault.ts` asks 20 `get`s on `changes` one at a time, each
awaited before the next (about 15 ms each, 0.3 s), then 20 adds each to `order`, `changes` and `outbox`, all issued at
once and answered one by one, about 15 ms each. The same transaction takes 56 ms in Chromium and 41 in Firefox. Whatever
the cause in Playwright's WebKit on Windows, asking the gets together, and making fewer requests per change, would help a
real iPhone too (the coordinator's call: not in this round).

## Tests

- `tests/unit/r229a-add-wait.test.ts` (3): the rule finds each shape of a bare wait after Add and passes the helper and a
  wait after no Add; no browser test waits bare after Add; `ADD_WAIT` is at least five times the worst measured. On
  580e750: 2 FAILED (87 in 38 files), 3 FAILED (no helper).
- `tests/e2e/r229m-add-time.spec.ts`: the measurement above, skipped in every gate.

## Runs

On bf6b5a8d (merge7 with the coordinator's svelte-check fix), at the gate's pace (two workers, WebKit and Firefox one
each), no retry: the 39 spec files whose waits moved, in Chromium, phone, WebKit, phone-WebKit and Firefox: 1,009 passed,
2 skipped, 2 failed, neither at an Add:
- smoke-3:1328 in Chromium: the letter W 240 px down against under 200. The same test failed in this round's load run on
  main, before any of its changes.
- r64f 7 in WebKit: the first service worker still installing after 20 s.

Each alone, three times: 3 of 3. One Add was logged over 5 s: "r229 slow Add: 5.0 s … r80u offline 3 [phone-webkit]".
It passed inside the 10 s (WebKit's projects already allowed 10 s for an expect; Chromium's and Firefox's 5 s would not
have held it).
- Then: svelte-check 0 errors; the whole unit suite 7,356 passed, 12 skipped (r69w W2 passed this time; its own round is 231).
