# Round 231: r69w W2's timeout, measured, and one guard for it

Track A, 7 December 2026, on a7b0df7 (merge7 as deployed), at the coordinator's request: r69w W2's third test, "what a
walk did not use is given back: a small vault is pulled a thousand times in an hour, one after another", timed out at
20 s in a whole unit run a second time, and the owner's rule (docs/GATE-FAILURES.md) asks a guard of the round that sees
a cause twice. The coordinator's order: time it alone and under the whole suite, then either give it its own measured
timeout with the reason beside it, or fix the vault's pull if the pull is what is slow.

## What it can move (the owner's rule (a))

- Budgets: none. The app is not changed; no browser test is changed.
- Flows: none of a grower's. In the tests: the unit tests that use the shared fake bucket (`tests/unit/helpers/fake-sync.ts`,
  35 files), whose default is unchanged.
- Specs changed: `tests/unit/helpers/fake-sync.ts` (`fakeR2` takes an optional wait; `nextTurn`), `tests/unit/r69w-server.test.ts`
  (W2's third test waits `nextTurn`); new: `tests/unit/r231a-timer-loops.test.ts`.

## The sightings

All in whole unit runs, each passing alone, "Test timed out in 20000ms":
1. Round 180's first unit run under load (28 node processes beside it): r69w with sync-engine, r85u and r79z.
2. Round 219's run: r69w with sync-engine and r82f.
3. Round 214's run (6 December): W2's third test. Its record measured it at 15.3 s alone, three quarters of its 20 s.
Round 229's whole run (6 December) passed it, and the coordinator gave it this round.

## Measured

A probe (a unit test, not kept) timed the thousand pulls twice: as the test makes them, and with the fake bucket's list
answering at once. It timed the counter's ask and settle (`listAsk`, `listed`) inside each pull, and the first and last
hundred pulls apart.

| | the thousand pulls | first 100, each | last 100, each | the counter's ask and settle, a pull |
|---|---|---|---|---|
| alone, as the test | 15.49 s | 15.22 ms | 15.65 ms | 0.062 ms |
| alone, list at once | 0.02 s | 0.02 ms | 0.02 ms | 0.010 ms |
| whole suite, as the test | 15.76 s | 14.70 ms | 16.35 ms | 0.171 ms |
| whole suite, list at once | 0.12 s | 0.05 ms | 0.21 ms | 0.083 ms |

In the same whole-suite run (817 files, 248 s), W2's third test itself took 15.8 s and its file 19.1 s.

Where the time goes: each pull makes one list call on the fake bucket, and the fake waits `setTimeout(r, Math.random() * 3)`
before it answers. On Windows a timer waits for the system clock's tick: on this PC 15.5 ms for a delay of 0, 1 or up to
3 ms alike (200 each), against 0.005 ms for `setImmediate`. A thousand pulls in a row is a thousand ticks: 15.5 s of
waiting, nothing else. Under load the tick runs late and the test passes 20 s.

The vault's pull is not slow: the counter's ask and settle take under 0.2 ms a pull, and the last hundred cost what the
first hundred did, so the count does not grow with the pulls it has settled (the reservations given back are taken out of
it, as the test proves).

## What was decided

Neither of the two the order offered. The test's work is honest, but a longer timeout would keep 15.5 s of waiting on
a timer that does nothing here: the fake's random wait is there to shuffle calls in flight together, and this test makes
its pulls one after another, so it shuffles nothing. Nor is the pull slow. So the test's bucket answers on the next turn
of the event loop, no timer: `fakeR2({ wait: nextTurn })`. It still makes the thousand pulls, each a real `listBatches`
over the real `Counters` with its ask and settle; it takes 43 ms. The reason is written beside the test. The fake's
default is unchanged, so every test that relies on its order is as it was.

The guard, `r231a`: a loop of 200 or more awaits in a row over a bucket the shared `fakeR2()` made with its timer fails
the unit suite. The only one on a7b0df7 is this test's (r69w-server.test.ts:149). The two other long loops over a bucket
(sync-server's 501 puts, r67s's 102) use their file's own fake with no timer.

## Not in this round

- sync-engine's "the pull cursor > 501 batches that arrived in the same second" timed out with r69w in rounds 180, 214 and
  219. Alone it takes 1.8 s; its file took 56.7 s in round 214's run. It uses its own fake, with a timer of 1 ms in one
  place (sync-engine.test.ts:234), so the cause may be the same tick or the file's length under load. Not measured here.
- r213g "the second taker waits until the first releases" failed once in this round's first whole-suite run:
  `EPERM: operation not permitted, open '…\species-x.lock'` in `tests/e2e/helpers/exclusive.ts`. On Windows, opening a
  file with `wx` while a deleted copy of it is still held open (by the releaser's unlink, or a scanner) can answer EPERM,
  not EEXIST, and `exclusive` throws on anything but EEXIST. First sighting; it passed in the run after. For round 213's
  owner.

## Tests

- `tests/unit/r231a-timer-loops.test.ts` (3):
  - 1. The rule finds a long loop over the timed bucket, and passes `nextTurn`, a short loop and a file's own fake.
  - 2. No unit test loops so. On a7b0df7 its r69w-server.test.ts placed beside it: FAILED, "r69w-server.test.ts:149".
  - 3. A thousand pulls through `nextTurn` start no timer and all thousand pages are counted; through the default wait,
    each pull starts one. On a7b0df7: FAILED, no `nextTurn`.
- `tests/unit/r69w-server.test.ts`: 17 of 17; W2's third test 43 ms (15.5 s on a7b0df7).

## Runs

On a7b0df7 with this round's changes, 7 December 2026, nothing else running:
- r231a 3 of 3; r69w-server 17 of 17.
- svelte-check: 0 errors in 3,090 files (2 warnings, as before).
- The whole unit suite (from PowerShell): 7,626 passed, 12 skipped, in 233 s. W2's third test took 57 ms, and r69w-server's
  file took 3.2 s; in the run before the change they took 15.8 s and 19.1 s.

No browser spec is changed, so rule (c) has nothing to run in the five engines.
