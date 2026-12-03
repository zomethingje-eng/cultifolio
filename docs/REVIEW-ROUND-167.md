# Round 167: tests wait for what they wait on, not for a fixed time

The owner's word of 2 December 2026, after round 166's first gate failed on a test unrelated to it: find what could be
done faster without losing any of what the tests prove. Gates run again for a test that passed only on a quiet machine
cost about 1.6 hours each; over the week before this round they cost roughly 15 to 18 hours (rounds 141 to 146 gated on
the seventh run, 147 to 153 on the second, 154 to 164 on the sixth, 165 and 166 on the second).

No app code changes in this round, and no /changes entry: it changes only how some tests wait.

## The audit

Every fixed wait in the tests (`setTimeout(r, n)` and `waitForTimeout`), 64 in 41 files, read in context, and sorted:

**Waits for work in flight, made waits on the work** (`tests/unit/helpers/until.ts`: asks every 5 ms, gives up after
5 s with the condition's name, so a real fault still fails and says what never happened):

| Test | Waited | Now waits until |
|---|---|---|
| r67r (two tests) | 20 ms | the collection's catch-up is done (the fold's frontier at the vault's last arrival). Round 166's first gate failed here: the snapshot taken three changes short |
| r70w-server W6 | 120 ms | the minute's calls are dropped once the minute ends |
| r71d | 20 ms | the example's hold is let go |
| r81b B6 | 50 ms | the first run holds the lock |
| r67s, r69w | 200 tries of 1 ms, then 20 ms | the upload wrote its generation, then its pointer write is held at the gate |
| server-r60 | 20 ms | the DELETE holds the name and has looked (a flag in the hook it waits in) |
| r71e | 50 tries of 10 ms | the settle is handed to waitUntil |
| r84u, r85q-reverts | their own polls, 1 s and 2 s | the same polls, 5 s |

**Kept, with the reason:**

- **Negatives** (a test that something does *not* happen within a window): r60-proposed, r60-review and server-r60's
  memory checks, r69r (nothing heard), r70x (not left while the page loads), r99b (not read while sealed), sync-engine
  1019 (no listing added), r61h (no stray rejection). A slow machine can only make these pass, never fail a correct
  build, and no condition can stand in for "not yet".
- **The app's own timers, waited past:** r64f, r69p, r73p, r80u, r82u, r86m (each names the app's rule it waits past).
- **The clock moved a millisecond** so two stamps differ: collection-store, r63l, r87s3. Time is the condition.
- **Already polls:** r70w-sync, r85q-picker, the browser helpers (inject, idb-count, settled) and smoke-1 and smoke-4's
  cache reads.
- **Yields of 0 ms** (`tick`) that let queued work run, and the fakes' random 0 to 3 ms jitter, which is deliberate.
- **A simulated slow network or a grower's timed taps** (r85k, r86f, r86n, r112b `later`): the time is the case tested.
- **sync-engine 951** (20 ms for a new vault's setup to refill its outbox before the old run is let go): a slow machine
  makes the case weaker, not the test fail. Left, said here.

**Found by the gate for rounds 167 and 168 (2 December 2026, 21:10 UTC):** every test passed, and two files failed in
their teardown: `afterAll(stopMounting)`, which closes the test Chromium and the Vite server the mounted components
are served from, ran past vitest's 10 s hook limit while a dev server was loading the PC. Closing is not a claim any
test makes; the eight files that mount components give that one hook 60 s. Every test keeps its own limit.

## Checked

The ten files changed: 103 tests pass alone and with four runs at once on the PC. Each change still fails on its fault:
a condition that never comes true throws after 5 s, with its name, where the fixed wait would have failed at its expect.

## Practice from this round

While the project is locked (a daily run, a rebuild), the clone runs the same gate from PowerShell (every test counts
there), so the project's gate, which runs in full before every commit as before, seldom fails first time. Nothing is
taken out of any check.
