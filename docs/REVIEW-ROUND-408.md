# Round 408: a check before a push ends at a time limit

25 December 2026. Nothing a reader sees changes.

On 25 December the push of rounds 406 and 407 waited 46 minutes. A builder started by `tests/unit/r84g-walk-check.test.ts` (`--check-ranges`) had done its work and hung as it closed: four threads left, all waiting, no processor time. The test waits on its builder with no limit, the suite waits on the test, and the hook waited on the suite. It was stopped by its id; the same suite passed on the next run.

- `scripts/run-limited.mjs` runs a command to its end or to a limit. Past the limit it names every program still running under the command, stops these alone, and gives no status, so a run cut short is never a pass.
- `scripts/pre-push.mjs` runs svelte-kit sync, svelte-check and the unit suite with it, 15 minutes each (`PRE_PUSH_MAX_MIN`). The unit suite takes four to five.
- Why Node hung as it closed is not known. It has been seen once.

## Tests

`tests/unit/r408a-time-limit.test.ts`, three.
