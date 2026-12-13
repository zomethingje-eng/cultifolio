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
