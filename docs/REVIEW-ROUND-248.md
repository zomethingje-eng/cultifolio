# Round 248: a guard for the rate window, a cause seen three times (10 December 2026)

Round 247's deploy (node scripts/deploy.mjs, after round 247's gate a passed and bad8c303 was pushed) runs svelte-check
and the unit tests again, as it does when the code differs from what the gate stamped. Its unit run failed one test:
r87u's "every browse page's render is counted under `render`", where /region/namibia answered instead of refusing. The
test walks the `render` bucket's 1,200 calls on the real clock for each browse page; the server's buckets count in
ten-minute windows of the clock, and the walk crossed a boundary, so the count began again. Nothing was deployed; round
247's code stays on main, waiting.

The same cause was seen in round 243's gate b (r60-review-server's "/48", which made `atWindowStart`,
tests/unit/helpers/window-start.ts, and gave it to five files) and round 246's gate a (products' search rate, then held
by hand). Seen a third time, it gets a guard that fails before a gate (the owner's rule of 6 December).

## What changed (tests only; the site's code is round 247's)

- `atWindowStart()` at the start of the five tests that walked a limiter to its ceiling with no hold: hooks-r60's render
  count, r82o's /compare, r87u's render count and its CSV, search-api's rate. products' hand-held clock (round 246) is
  the helper now too.
- tests/unit/r248a-rate-window-guard.test.ts: a test that loops to `RATE.<bucket>.limit`, or loops a fixed count and
  waits for a 429 from the server's code, must start at a window's start or hold the clock itself (fake timers, a mocked
  `Date.now`, its own time passed to each call). It proves the rule on samples, then reads every unit test file. On
  bad8c303: FAILED (the five above).

## Checks

The site's code is unchanged since round 247's gate a (3,930 passed first time in every engine, r219b 10 20 of 20), so
no browser run is owed; the deploy runs svelte-check and the whole unit suite on this tree before it uploads anything.
