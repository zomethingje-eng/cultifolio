# Round 233: sync-engine's 501 batches under load; the browser suite's lock on Windows

Track A, 7 December 2026, on 6d66ec3 (round 231 on a7b0df7), at the coordinator's request. It covers the two things
round 231 left for others:
1. sync-engine's "501 batches that arrived in the same second all arrive", which timed out beside r69w W2 in the whole
   unit runs of rounds 180, 214 and 219: check whether it waits on a timed fake as W2 did, and fix or measure.
2. `tests/e2e/helpers/exclusive.ts`: r213g 1 failed in round 231's first whole unit run with EPERM on creating its lock.

## What it can move (the owner's rule (a))

- Budgets: none. The app is not changed.
- Flows: none of a grower's. In the tests: r141b, the one browser spec that takes the lock (`exclusive`), whose engines
  take turns on a shared species.
- Specs changed: `tests/e2e/helpers/exclusive.ts`, `tests/unit/sync-engine.test.ts` (one test's own time); new:
  `tests/unit/r233a-slow-501.test.ts`, `tests/unit/r233b-exclusive-busy.test.ts`.

## 1. sync-engine's 501 batches

It does not wait on a timer, so it is not W2's cause. Its fake bucket is the file's own, with no wait, and a spy on
`setTimeout` over the whole test counted none.

Measured with a probe (a copy of the file with the test timed by part, not kept): it seals 501 batches, posts each
through the server's route, then boots a second device that joins over two pages of the listing.

| | the test | sealing | posting | the join | the file |
|---|---|---|---|---|---|
| alone | 0.7 s | 0.06 s | 0.19 s | 0.40 s | 3.8 s |
| whole unit run, the probe's copy | 12.5 s | 2.0 s | 5.0 s | 5.3 s | 31.0 s |
| whole unit run, the file itself | 5.8 s | | | | 23.3 s |
| the round's last whole unit run (under 40 s) | 21.4 s | | | | 40.4 s |

The two whole runs of the morning (round 231's) gave the test 11.0 s and 12.6 s. Every part is slowed alike, about
sixteen times. That is the share of the CPU a worker gets while the suite's long tests run beside it (the fuzzers, the
builder's tests, r79z's 161 s), not a step of the pull that stalls. Rounds 180, 214 and 219 ran heavier: in 214's run the
file took 56.7 s, and the test passed 20 s.

Decided: honest work, so it gets its own time with the reason written beside it, as the coordinator's order allowed.
`SLOW_501`, 60 s, is about three times the worst measured (21.4 s, the round's last whole run, below; the first draft's
40 s, three times the morning's 12.6 s, was under twice that), so a real slowing of the pull still fails. Its 501 batches are
the point of the test (one more than a page of the listing), so the work is not cut.

The guard, `r233a`: the test runs under `SLOW_501`, and `SLOW_501` is two to four times the worst measured.

## 2. The lock on Windows

The sighting (round 231's first whole unit run, 7 December): r213g 1, "the second taker waits until the first releases",
failed with `EPERM: operation not permitted, open '…\r213g-9z5AQe\species-x.lock'`. It passed in the run after and passes
alone. Its first sighting, so no guard is due; the coordinator asked for the fix.

The cause: `exclusive` creates the lock with `open(path, 'wx')`, and treated any answer but EEXIST as fatal. On Windows,
a file whose delete has begun but whose last handle is still open (the releaser's unlink an instant before, a virus
scanner or the search indexer reading it) cannot be created again until it is gone, and the create answers EPERM (or
EBUSY), not EEXIST. The test's first taker released and the second tried at once, inside that instant, on a loaded PC.
The browser suite's takers (r141b's engines) meet the same instant whenever one engine releases and the next is polling.

The fix: EPERM and EBUSY on the create are read as "still being deleted". The taker looks again every `pollMs`, for at
most `busyMs` in a row (2 s by default, and never past its own `waitMs`). Then it fails with the code and the lock named:
"exclusive: <owner> could not create the lock <name>: EPERM for 2.0 s (the file still being deleted, or held open by
another program)". Any other error is thrown at once, as before. The open can be given (`openFile`), so a test can answer
as Windows does.

## Tests

- `tests/unit/r233b-exclusive-busy.test.ts` (4): EPERM once, then the create: the lock taken and released. EBUSY twice:
  the same. EPERM that never ends: fails within `busyMs`, naming the code and the lock, after looking again. EACCES:
  thrown at once. On a7b0df7's exclusive.ts: 4 of 4 FAILED (no stand-in open taken: "expected +0 to be 2", the lock taken
  instead of a failure). With r213g: 8 of 8.

## Runs

On 6d66ec3 with this round's changes, 7 December 2026, track B's runs over:
- The unit files it touches, with r213g and r231a: 73 of 73. r233a on 6d66ec3's sync-engine.test.ts: 2 of 2 FAILED.
- r141b in Chromium, phone, WebKit, phone-WebKit and Firefox, no retry, three times each: 36 of 36 (the phone projects
  run none of its tests).
- svelte-check: 0 errors in 3,092 files.
- The whole unit suite: 7,632 passed, 12 skipped. The 501 batches took 21.4 s there, past the old 20 s, inside the 40 s
  of the first draft. So its time became 60 s and r233a's worst 21.4 s (above).
- Then, with 60 s: svelte-check 0 errors; the whole unit suite 7,632 passed, 12 skipped; the 501 batches 8.7 s, its file 21.0 s.
- Not pushed.
