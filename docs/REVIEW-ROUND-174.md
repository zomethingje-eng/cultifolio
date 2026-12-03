# Round 174: a safety net that does not depend on one PC (the first part)

Built in the clone on 3 December 2026, from the review hand-off's round 79a (batch 3; findings 79.1 and 79.4): round 79's
first three items, moved ahead of the others by the hand-off's "Order for speed". The rest of round 79 (the new build
checked before it takes all traffic, the rollback checklist, the registry read per genus, its copy out, the sweep in
batches, sync's batching, the service worker's two gaps) stays in its place, batch 12. Each finding was read against the
code first.

**The owner's decision.** The hand-off asks the owner to confirm the new rule before any round relies on it. Asked on
3 December 2026 ("Adopt the two-tier gate rule for deploys from round 65 on?"), he answered "Yes, adopt it". This round
itself passed the whole gate (`--tier=app`), as every round before it.

## What was done

1. **The live check runs every hour from GitHub** (`.github/workflows/live-check.yml`, at 17 minutes past). It runs
   `scripts/live-check.mjs` against cultifolio.com: the checks every deploy ends with, plain Node, public pages, every
   request a GET but one POST the server must refuse, nothing kept about readers. A failure is run once more two minutes
   later (a deploy or the day's upload can be mid-way), and the run fails only if that fails too. GitHub emails a failed
   scheduled run to the person who last changed its schedule: the owner, who pushes. No address is written in the
   repository. "Run workflow" with another origin checks another site, or proves the failure.
   - Found while proving it: a site that does not answer at all (no address, refused) ended the check with an uncaught
     `TypeError` and a stack, exit 1. It fails now with the check's own line, "live-check FAILED: <origin> did not answer
     (ENOTFOUND: …)", which is what the owner's mail will show.
2. **The type check and the unit tests run on every push and pull request** (`checks.yml`): `npm ci`, `npm run check`,
   `npm test`, on Linux. Backups are zips and the tests read them with `tar` as Windows' `tar` (bsdtar) reads them;
   GNU tar does not (the reason 32 tests fail under Git Bash), so the runner puts bsdtar first as `tar`. The component
   tests mount in Chromium, which the run installs.
3. **The gate in two tiers.**
   - `node scripts/predeploy.mjs --tier=smoke`: svelte-check, every unit test, then the smoke tier's browser tests in
     every engine, strict. The tests are `tests/e2e/smoke-tier.txt`, one line a test (the start of its title), 24
     lines and 27 tests in Chromium's projects (desktop, phone, files): the front page, a species page, a refusal said as "not checked", an unknown name, search, the about pages;
     add a plant, record, a bench watered, a sowing, photographs, an import, the Record form; a backup restored (this
     build's and round 80's real file), two devices synced, the lock; the app shell offline, a species page offline, a
     plant's report page offline; a report written, posted with a photograph on the corpus read through its files
     (round 63's test), shown to its author, and accepted at the desk. The script gives Playwright the filter itself,
     so the run is the tier's whole run (scope `smoke`, its own last line, the stamp of svelte-check and the unit tests);
     a name filter typed beside it makes it a part, as before.
   - The whole suite every night on GitHub (`nightly.yml`, 06:30 UTC, `--tier=app`, strict). It blocks nothing; a
     failure or a test passing only on its retry fails the run, GitHub emails the owner, and the report is kept a week.
     `node scripts/deploy.mjs` prints the last night's result before it deploys (`scripts/nightly-note.mjs`, GitHub's
     public API, a note and never a failure).
   - The new rule is written in `docs/DEPLOY.md` section 3: the smoke tier before a commit and a deploy; the whole suite
     on the PC still for a change to the sync engine, the storage version or the service worker's caching; a nightly
     WARNING read before the deploy.
4. **From finding 79.4:** r87p 3 and r87rec 2 read the newest round from `rounds.ts` (`ROUNDS`) instead of a literal
   every round had to edit: /changes holds every entry in that order, each heading its number and its day, with a
   literal floor of every round that has an entry today so none is lost unseen. Five tests that read a sandbox path of
   October (`/tmp/claude-0/…`) never ran for anyone since: r84g's live Aloe vera and Galanthus, r85g's two live
   pages (climate) and the live Aloe vera (records), r86r's live index, r86s's live tomato record. Each guarded a page as
   the corpus held it in October, and each rule is held by the same file's tests over saved records; they are removed.
   r87c's browse and search-parity tests read their saved cut of the index (`tests/unit/fixtures/r87c`) alone.

## Rule 5

`/about` said "The release script runs them all before it says a version may be deployed", untrue under the new rule.
It now says what runs before a deploy (the type check, every unit test, the browser tests of the paths a grower takes in
every engine), that every browser test runs each night away from the owner's computer with a failure mailed to the owner, and
that the live site is checked every hour from there. /changes says the same in two lines.

## Pushed back, or left

- **The hand-off's tests.** "A push with a type error is red" and "the scheduled check fails loudly" are proved by the
  first runs on GitHub after the push (the record of the deploy says what they showed); here, r174a proves the live
  check's failure on a port nothing answers and the workflows' steps. "A sweep over 300 keys" and "thirty edits make one
  batch" are round 79's later items, not 79a's.
- **The nightly run on GitHub, not the PC.** The hand-off says nightly; it does not say where. On GitHub it needs neither
  the PC nor an agent session, which is the point of round 79. A test that fails only on Linux will show there first:
  that is a finding for the next round, not a reason to keep the whole suite before every deploy.

## Tests

- `tests/unit/r174a-smoke-tier.test.ts` (12): every line of the list starts a test's title and the filter picks nothing
  else (read over the 922 titles in the specs); the list holds the hand-off's paths; the filter escapes its lines; the
  tier is the gate only in every engine, its last line, its stamp leaving svelte-check and the unit tests out of the
  deploy; the workflows' schedule, steps and the retry, no address in them; the live check against a closed port fails
  with "did not answer (ECONNREFUSED", no stack; the deploy's note for a pass, a failure, a run in progress and none.
- Moved: r87p 3, r87rec 2 (read from `ROUNDS`); r84g, r85g-climate, r85g-records, r86r, r86s (the sandbox-path tests
  removed), r87c-browse and r87c-search-parity (their saved cut alone).

On 57331f5: r174a FAILED (no list, no tier, no workflows, no note; the live check against a closed port ended in an
uncaught TypeError).
