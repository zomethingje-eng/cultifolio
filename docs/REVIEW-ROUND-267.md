# Round 267: the gate on GitHub

The owner's decision of 14 December 2026: the browser suite runs on GitHub's standard runners, sharded, strict, on a
branch per round; main is moved only to a commit that passed; the deploy stays on the PC and checks the run on the
exact commit. Built beside rounds 264 and 265 without holding them up.

## What changed

- `.github/workflows/gate.yml`: on a push to a `round-*` branch (or by hand), 16 shards on `ubuntu-latest`: Chromium 4,
  the Chromium phone 2, the files project 1, WebKit 4, the WebKit phone 2, Firefox 3. Each installs, builds and serves
  the app as the PC does and runs its part with `--fail-on-flaky-tests` (a test that passes only on its retry fails it),
  in the PC's zone (America/New_York). A failed shard keeps its `test-results/` for 7 days; a passing one keeps nothing
  (WebKit's and Firefox's traces are of failed attempts only, Chromium keeps none, as playwright.config.ts sets them).
  A last job passes only when every shard did. No secret: the suite runs offline on the fixture corpus in the repo.
- `scripts/github-gate.mjs` and `scripts/deploy.mjs`: the deploy goes ahead only when the newest run of `gate.yml` and
  of `checks.yml` on HEAD's exact commit passed, from a tree that is that commit where the build reads (`wrangler.jsonc`,
  the owner's local file, and the corpus aside). GitHub's public API, no token, a generic client name. GitHub not
  answering deploys nothing. `node scripts/deploy.mjs --pc-gate` is the fallback: it needs the PC gate's stamp
  (`--tier=app` or `launch`) on this very code, and is the gate again if the repo goes private.
- `/about` said "Every browser test runs each night, away from the owner's computer": untrue since round 243 removed
  the nightly. It says the gate as it now is.
- CLAUDE.md (not in git) says the rule: a branch per round, main only after a strict pass on the exact commit, standard
  runners only, both gates on the same commit until two rounds in a row agree, the PC gate once more on the final
  commit before first readers.

## The trial

Both gates run on the same commit until two rounds in a row agree; then GitHub's is the gate. The record of each pair,
and what differed, is below.

## Tests

r267a (new; on 5cdbef7f every test FAILED: no workflow, no check, /about named a nightly): the workflow's terms (a
round's branch only, standard runners only, no secret, strict, every engine and the files project with every shard
listed once, a failed shard's results for 7 days and nothing else uploaded, the last job); the deploy's judgement (both
workflows passed on the very commit; missing, running, failed or another commit refused; the newest run decides; a tree
that differs where the build reads refused; GitHub not answering refused; the request a generic client with no
token), and deploy.mjs run in a scratch repository, refusing before the build both without a readable gate and with
--pc-gate and no stamp; /about's sentence. svelte-check 0 errors; every unit test passes (8,140).
