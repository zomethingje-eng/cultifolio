# Round 330: a failed shard keeps its test server's log and a heartbeat (tooling)

18 December 2026. Asked by the coordinator after GitHub's gate on round 327 (a5168708) had one retry-pass: r207b 1 in chromium 1/4 (run 50261191934) lost over 20 s before its first Add, on steps that take a few seconds, in a shard that was not slow overall. It looks like the second sighting of GATE-FAILURES' row of 17 December (6ace40c2, webkit 3/4: the runner's test server answered nothing for about 10 s). That row says a second sighting is mended by keeping the server's own log with a failed shard. Until now a failed shard kept only its traces and screenshots, so the cause could not be read.

## What changed (`.github/workflows/gate.yml` only)

1. **The servers' own log.**
   - The shard's environment sets `WRANGLER_LOG_PATH` to `server-logs/` in the workspace. Each wrangler test server (the main one, the files one and WebKit's) writes its own `wrangler-<date>_<time>.log` there.
   - Wrangler writes every message it logs to that file, at every level whatever the console's, each entry headed `--- <ISO time to the ms> <level>`. That covers its start, its build of the Worker, reloads, warnings, and the Worker's errors and uncaught exceptions.
   - The servers' commands are not changed, so `playwright.config.ts` and what r63h reads of it are as they were.
   - The log holds no request lines: six of the PC's test-server logs hold none. The heartbeat stands in for them.
2. **The heartbeat.**
   - Beside the suite, a loop writes one line a second to `server-logs/heartbeat.log`. Each line holds the UTC time to the ms, the runner's load (1, 5 and 15 minutes), and how the main test server answered one HEAD request: the status, and the seconds taken.
   - In WebKit shards a second pair of figures is for WebKit's own server.
   - The request is for `/app/favicon.svg`, a file of the build's assets. Wrangler's asset server answers it without running the Worker, so no page is drawn and the Worker's page cache (the front page's) is not touched. HEAD means no body.
   - The loop is killed when the step's shell exits, whether the suite passed, failed or was cancelled (`trap … EXIT INT TERM`). It also stops by itself once that shell is gone (`kill -0 $$`).
   - After the suite, the step prints `server-logs: N files, heartbeat M lines` in its log, so a passing run shows the files were written.
3. **Kept with a failed shard.** The existing "Keep a failed shard's results (7 days)" step uploads `server-logs/` beside `test-results/`. It is the same step: failure only, kept 7 days, standard runners, no secret. The artifact's root now holds two folders, `test-results/` (as before, one level deeper) and `server-logs/`. No script reads the artifact's layout.

## How to read the two files after a failure

1. Take the failed test's time from its trace, or from the line reporter's output in the run's log, and convert it to UTC. The heartbeat is in UTC, and the job's `TZ` is New York only for the suite's own clock.
2. In `heartbeat.log`, look at the lines either side of that time:
   - **Server stalled:** the lines come each second but `main` says `000` (no answer within 5 s) or a time well over 0.01 s. The runner was fine; the server did not answer.
   - **Runner stalled:** the clock jumps (a gap of several seconds between lines), or the load is high (well over the runner's 4 cores). The runner itself stalled, and everything with it.
3. In the server's `wrangler-*.log` (the main server's is the first written, at the job's start; WebKit's is the last, in WebKit shards), read the entries around the same time, by their `---` headings. A Worker error, a reload or a restart shows there with its time. Nothing there while the heartbeat says `000` means the server was alive but busy, or its process was starved.

## Checks

- **What the gate runs is unchanged.** The same tests, projects, shards, workers and flags; only one background loop is added. Its cost is one HEAD request a second to a static file, and a `date`, a `cut` and a `curl` a second.
- **The timing is held to noise** by comparing each shard's suite step on this branch's gate with round 321's gate, whose tree differs only by this file (figures in the push's report).
- **The heartbeat's end** was tried in a local bash stand-in of the step: after a pass, after a failure (the step's status kept), and on a TERM sent to the step's shell, the loop stopped each time. That was Git Bash on Windows; the runner's Linux is the branch's gate.
- **The upload itself is not proven by a run**, since a passing run uploads nothing. The proof here is what the coordinator named: the files written and listed on every shard of a passing run, and the upload step's condition unchanged but for one more path. A throwaway branch with a test failing on purpose, to see the artifact, waits for the owner's word.
- **The house-rule unit tests** (including r63h-engines, which reads the web servers' config) pass.
