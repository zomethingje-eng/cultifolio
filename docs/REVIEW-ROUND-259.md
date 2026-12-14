# Round 259: WebKit's own test server (a trial)

The owner, 11 December 2026: a test server per engine, WebKit's first, as a trial beside the gate of record. Measured
then: a gate about 2 h 5 min, the browser suite 1.9 h; WebKit and the WebKit phone 54% of test time; one workerd at about
one core, its ceiling; the PC about half busy.

## What changed

- `playwright.config.ts`: with `PW_WEBKIT_SERVER=1`, and WebKit named, a fourth server starts after the first, on the
  first's port plus 6 (4179), with its own state folder (`.wrangler/state-webkit`) and the same variables; it serves the
  build the first made. The `webkit` and `phone-webkit` projects take its address. Without the setting nothing changes.
- `scripts/dev/fresh-state.mjs` clears the folder it is named (`.wrangler/state` by default) and refuses any folder that
  is not a test server's state.

## The trial

1. The gate of record runs as before (one server) on this round's commit; every deploy rests on it.
2. Then the same commit's gate with `PW_WEBKIT_SERVER=1`, alone, never beside another run.
3. Three or four such pairs, reported: wall time, retry-passes, and any test that fails only in the new layout.

## What a server per engine would make unnecessary (removed only after the trial)

- The turn-taking lock of `tests/e2e/helpers/exclusive.ts` (round 213): serial files walking a shared species through
  exact states take turns across engines because every engine talks to one server.
- The eight posting specs held to Chromium (r161a, r163a, r172b, r173b, r191b, r193b, r197b, r244b): once WebKit's own
  server is shown stable they run in WebKit too, and a first-run failure there is a finding (the iPhone engine never ran
  them).

## Tests

- r259a (unit): the fourth server only with the setting, on its own port and state, after the first; both WebKit
  projects take its address and no other; fresh-state's folder and its refusal. On a6b60db2 there was no such setting
  (2, FAILED: fresh-state cleared only .wrangler/state and took no folder).
- A run of r105b and r257d with the setting, WebKit desktop and phone with Chromium: 8 passed, WebKit's state written to
  `.wrangler/state-webkit`.

## The gates

- Gate a, the gate of record (one server), on 899260bd: 4,011 passed, every test first time in every engine; the unit
  tests then 153 browser tests first in 5.5 min, the rest in 2.1 h. Deployed as version 510f6bec, live check 26 of 26.
- Gate b, the same commit with `PW_WEBKIT_SERVER=1`: 4,010 passed first time; r67v V1 (the three adds that lead out of
  the example) passed only on its retry in WebKit, its second sighting (the first in round 252's one-server gate a), so
  not a fault of the layout. 153 first in 6.0 min, the rest in 2.1 h: no time saved.

## The first pair, read

WebKit's own server did not shorten the gate. The time is WebKit's own: its two projects run at one worker each
(`PW_WEBKIT_WORKERS=1`), and with the load of the other engines off its server they took as long. A server of its own is
what would let WebKit take a second worker without sharing one workerd with Chromium and Firefox; that is the next
pair's question (the same commit, `PW_WEBKIT_SERVER=1 PW_WEBKIT_WORKERS=2`), and the one-server gate stays the gate of
record meanwhile.

## r67v V1, fixed (the rule: a second sighting is fixed before the next deploy)

The click on "Add another" was taken: leaveExample counts the visitor's changes in the example's log before it leaves
(sampleEdits), and no request for the add form began within the 10 s the address was waited for. The page had arrived
1.5 s before, and in WebKit on the PC each IndexedDB request waits its turn at about 16 ms behind the page's own reads of
that log. The app does what it should; the wait was a Chromium-sized one. Each of the three leaves is now waited for with
a read of the seed's size in WebKit (seedWait, tests/e2e/helpers/pace.ts, 46 s; 20 s elsewhere), the test's time grown
to match. 20 of 20 in WebKit, two at once (about 50 s each). It rides with the next round's gate.

## The second pair, read (13 December, round 260's commit 1bd09829)

- One server (round 260's gate d, the gate of record): 4,086 passed first time; about 1 h 50 min from svelte-check to the end.
- WebKit's own server (`PW_WEBKIT_SERVER=1 PW_WEBKIT_WORKERS=2`, alone): 4,086 passed first time (153 first, 3,933 after),
  2 h 20 min wall. No retry-pass and no test failing only in the new layout.
- Read: the layout held (two pairs, no new failure), but it was 30 minutes slower, not faster: two WebKit workers on
  their own server took more of the processor than they saved on the shared one. A third pair tries one WebKit
  worker on its own server, on round 261's commit; if it is not faster either, the trial ends and the one-server gate
  stays, with exclusive.ts's lock and the Chromium-only posting specs kept.

