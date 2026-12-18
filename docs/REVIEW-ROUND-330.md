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

## The proof, and what it found (18 December 2026)

The coordinator allowed one throwaway branch, `round-330-proof` (0e8988d3, never merged, deleted after): bfa73832, plus this follow-up's notice and JSON report, plus one test failing on purpose in Chromium only (`tests/e2e/r330-proof.spec.ts`). It was pushed at 12:19 UTC and gated as run 50293940215. Its push took the PC's lease at 12:15:37 UTC, 37 seconds past the coordinator's cut-off for the train's smoke tier; it cost the train nothing.

**What it showed: the heartbeat never ran, on bfa73832 or on main.**
- Every one of the 17 jobs failed at the suite step, including shards whose tests all passed (phone 1/2: 189 passed, 1 skipped; files: 2 passed), and no `server-logs` notice was written.
- The cause, read in the step as written and reproduced in a local `bash --noprofile --norc -eo pipefail` (the shell GitHub runs a step's script with):
  - the heartbeat's subshell keeps `-e`. Its first `curl`, asked before the test server is up, is refused (exit 7). The assignment `line="$(… curl …)"` takes that status, so the loop ended at its first beat and wrote nothing;
  - on bfa73832 the count was inside an `echo`, which succeeds whatever `wc` says. So each shard printed `heartbeat  lines` with an error, and the step went on;
  - the follow-up's `kept="$(… wc -l < server-logs/heartbeat.log)"` is an assignment, so under `-e` the missing file ended the step with exit 1 in every shard.
- **So the "Checks" above were wrong in two places.**
  - The local stand-in of the heartbeat's end was run without `-e`, so it could not see this.
  - The timing comparison measured a gate in which no heartbeat ran. The heartbeat's cost has not been measured yet; this follow-up's gate is its first measure. Separately, one run each can only bound the cost loosely: a single shard swings by up to 35% between runs, so one run each cannot show a difference of a few per cent.
- The server's own log (`WRANGLER_LOG_PATH`) was not affected: it is an environment setting, not part of the loop.

**The mend, in this follow-up:**
- The heartbeat's subshell runs `set +e` before its loop, so a refused or slow answer is a line (`000`), not an end.
- The count is `$(wc -l < server-logs/heartbeat.log 2>/dev/null || echo no)`, so a missing file is said, never an exit.
- r267a holds both. Tried in the same local `-eo pipefail` stand-in: with nothing listening, the loop wrote `000 2.01` lines and lived; with the file removed, the count said `no` and the step went on.

**What main holds until this follow-up lands** (from today's deploy of the train, 83146ecf):
- a failed shard keeps its test server's log (`WRANGLER_LOG_PATH`, server-logs/wrangler-*.log), uploaded with its results;
- no heartbeat: the file is never written, and each shard's log says "heartbeat  lines" with an error;
- no per-test times: the JSON report is this follow-up's.

**The proof, completed.** After this follow-up's strict pass, round-330-proof is reset to it plus the one failing Chromium test and pushed once more, with the owner's agreement: the same proof, completed. Its failed-chromium artifact is read by the DATA-1 session, which holds the read token, on the owner's terms. That means its own empty folder, unpacked refusing absolute paths and "..", the file list, the shape of heartbeat.log and results.json, and the grep for "Bearer", "token", "secret" and "Authorization", then deleted. Its findings are added here, and the branch is deleted after. The first run's artifacts are of a run that broke at the suite step and are left to expire.

**What the first proof could not show.**
- A failed shard's artifact can't be downloaded without a GitHub sign-in: the API answers 401 unauthenticated, and there is no token here by the owner's terms. So the artifact's file list and the grep for "Bearer", "token", "secret" and "Authorization" were not run.
- What the API shows openly is each artifact's name and size: 16 of them, `failed-<project>-<shard>`, from 7 KB (files) to 2.6 MB (phone-webkit 1).
- The test failing on purpose was reported as intended. Its annotation, read from the public check-runs API, says "1 failed … r330 proof: fails on purpose" on chromium 2/4, with its retry.

## The completed proof, read (18 December 2026)

round-330-proof was reset to 7d75e400 (this follow-up, after its strict pass) plus the one test failing on purpose (047f44ec), and pushed once, at about 13:30 UTC. Gate run 50309159446 failed as intended:
- **The one failure:** only chromium 2/4 failed, on r330-proof, try and retry, with 340 passed and 2 skipped.
- **Everything else passed,** and each shard's `server-logs` notice was written.

The DATA-1 session, which holds the read token, downloaded the one artifact (failed-chromium-2, 2,278,346 bytes, sha256 ac87533d…3fbc) on the owner's terms:
- into its own empty folder;
- unpacked refusing absolute paths and "..", with no path refused and nothing run;
- deleted at 14:12:02 UTC.

What it held:

- **The files:** 33 files, 2,824,900 bytes unpacked.
  - **server-logs/:** heartbeat.log, results.json and four wrangler-*.log files.
  - **test-results/:** the failed test's error-context.md for each try (the error, the page as a tree, the test's source) and 25 pictures written by tests that passed.
  - **No trace.zip:** Chromium keeps none in this configuration.
  - **No failures-now.txt:** the gate names its reporters on the command line (`--reporter=github,line,json`), which replaces the config's list. So tests/e2e/helpers/now-reporter.ts has never run on GitHub; this is not new with round 330.
- **heartbeat.log:** 279 lines, every one in the form `HH:MM:SS.mmm load a b c main <code> <seconds>`, a line every 1.04 s at the median (the largest gap 1.71 s).
  - Sixteen `000` lines came first, before the server was up.
  - **Every answer after that was 404:** the heartbeat asks for `/app/favicon.svg`, but static/app/ is served at the site's root, so the file is `/favicon.svg`. A 404 in 10 ms still says the server answered, so the heartbeat works as a witness, but not as written.
  - Answer times: median 0.010 s, largest 0.696 s. Around the proof test's two tries they were 5 to 21 ms, with the load at 5.3 to 5.5.
- **results.json:** the keys config, suites, errors and stats. 343 tests, 344 results, every result with its startTime and duration; the proof test at 13:55:51.663Z (673 ms), then 13:55:52.678Z (530 ms).
- **The wrangler logs** hold the start, the bindings table (an environment variable shown as "(hidden)") and the inspector's messages, but **no request line**: the proof's page request is not in them. So for a stall like r207b 1's, the server's log would not say what it was asked or when. The witnesses that work are the heartbeat and results.json's times.
- **The search** ("Bearer", "token", "secret", "Authorization", case-insensitive, every file): no hit except 2 for "secret". Both are one wrangler inspector message whose headers carry wrangler's own per-run shared secret between its local proxy workers.
  - It is not GitHub's, Cloudflare's or the site's credential. It was made for 127.0.0.1 on a runner that no longer exists, and DATA-1 did not print it.
  - But it is a value under a "secret" name in a file kept 7 days with a public repository's run. It should not be kept.

Owed (the coordinator's ruling first; each is a gate.yml change, so it needs a gate):
1. the heartbeat asks for `/favicon.svg`;
2. lines naming a secret are removed from the wrangler logs before the upload;
3. the now-reporter is added to the command line's reporters, so failures-now.txt is written;
4. whether the server's request lines can be kept at all, a question for the round that takes it.

## Round 330c: the three mends (18 December 2026, the coordinator's ruling)

One commit on the record above, for the second train. `.github/workflows/gate.yml` and r267a only. Four mends: the coordinator's three, and a fourth from DATA-1's file list.

1. **The heartbeat asks for `/favicon.svg`.** svelte.config.js serves static/app/ at the site's root (`files: { assets: 'static/app' }`), so round 330's `/app/favicon.svg` answered 404 every time.
   - r267a 4 reads every address the heartbeat asks and holds that each file exists under static/app/.
2. **Nothing that names a credential leaves the runner.** After the suite, and before anything is uploaded, every line of server-logs/wrangler-*.log matching `secret|token|authorization|bearer|cookie|api[_-]?key` (any case) is dropped.
   - The count of lines dropped, a number only, is added to the shard's notice ("…, heartbeat N lines, D dropped").
   - heartbeat.log and results.json are not touched: the heartbeat writes only times, codes and loads, and the JSON report the tests' names and times.
   - r267a 4 takes the step's own lines from the workflow, between its `r330c-strip` markers. It runs them under `bash --noprofile --norc -eo pipefail`, as GitHub does (Git's own bash on Windows, never WSL's), against a made-up log holding each word in another case. It holds that exactly those lines are gone, the rest kept in order, a log with none left as it was, and the count right.
   - The house rule that the workflow names no secret or token now reads the workflow without the strip's own word list.
3. **The now-reporter is named on the command line** (`--reporter=github,line,json,./tests/e2e/helpers/now-reporter.ts`), whose list replaces the config's. r267a 4 holds it.
   - **Since when:** round 267 (e7b85a65, 14 December) first named the reporters on the command line. From then until this round, failures-now.txt was never written on GitHub: it was never in a failed shard's artifact and never read there.
   - **Whether any record leaned on it:** none did. Its one mention outside the code (docs/AWAY-2026-11.md, 5 December) is of the PC gate, where the config's reporters run (predeploy.mjs). Every GitHub failure read since 14 December was read from the annotations, the line reporter's log and the failed shard's test-results.

4. **A failed shard uploads nothing of a passed test** (the owner's rule: what is kept is kept for failed tests only). The completed proof's one artifact held 25 pictures of tests that passed.
   - **They are (a):** pictures the specs write themselves into test-results/. r141b, r142b, r170a, r291c and r297c write them at its top, and r316a in its tests' own folders.
   - **Not (b):** round 330 added none of them.
   - **Since when:** the upload took the whole folder from round 267 (14 December), so every failed shard since then whose project runs one of those specs kept them. Round 327's artifact (run 50261191934, failed-chromium-1, 586,268 bytes) held them too. DATA-1 read it on the owner's terms this morning (ux-handoff\reports\2026-12-18-data1-r207b-kept-results.md):
     - 8 files: seven pictures of tests that passed (r141b's four, r142b's one, r170a's two, 26 to 162 kB), and the failed try's 399-byte error context, with no page snapshot;
     - so all but 399 bytes of the 586 kB were pictures of passed tests;
     - the folder was deleted after that report was written.
   - **The mend:** a step, "Keep only what failed", runs before the upload and only on a failure. It keeps a test's folder only if it holds what Playwright writes for a failed try (error-context.md, a trace, a test-failed picture), and of the files at the top only failures-now.txt; server-logs/ is kept (stripped above).
   - **The check:** r267a 5 runs the step's own lines on a made-up test-results and holds what stays and what goes, and that a shard with no test-results does not fail the step. It also holds the step's place: after the measurements are read, before the upload.

**The value under a "secret" name.** It was wrangler's own shared secret for its local proxy workers on 127.0.0.1, made anew for each run on a GitHub runner that no longer exists. It is not GitHub's, Cloudflare's or the site's credential, and it was never printed: DATA-1 did not show it, and nothing here quotes it.

Until 330c is on main, any failed shard on any branch whose gate.yml sets `WRANGLER_LOG_PATH` (round 330, bfa73832, and the trains carrying it) uploads such a line for 7 days. The artifacts known to hold such logs today, each kept until it expires, are:

| Run | Commit | Artifacts | Expire (UTC) | Read? |
|---|---|---|---|---|
| 50293940215 | round-330-proof, 0e8988d3 | sixteen (every failed-* but gate) | 25 Dec, 12:21 to 12:34 | No |
| 50309159446 | round-330-proof, 047f44ec | one, failed-chromium-2 | 25 Dec, 13:57 | Yes, by DATA-1: the line was found here |
| 50280359620 | the train, round-train-1218, 16f5c23d | one, failed-phone-webkit-1 | 25 Dec, 11:01 | No |

The train's run was not among the two the coordinator named. Its gate.yml had round 330 too, so it presumably holds the same line.

The owner deleted the artifacts of all three runs by hand, as told to the coordinator at about 14:32 UTC on 18 December. No session here holds a token that can, and none is to be got.

**Open, not in 330c:** wrangler's logs keep no request line. Whether the server's request lines can be kept (wrangler's own request log goes to the web server's stdout, which the artifact does not keep) is left for a round that takes it.
