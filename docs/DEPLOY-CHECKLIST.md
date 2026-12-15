# Deploying Cultifolio: the checklist

The steps, in order, for each kind of release. `docs/DEPLOY.md` is the reference: why each step is there, the history of
each, and the commands for rare work. Scripts that print a section number ("DEPLOY.md section 5") mean that file.

Run everything from the project folder. In Windows PowerShell 5, use `;` between commands, not `&&`, and run the gate
from PowerShell (Git Bash's tar cannot read the test zips).

## Once, for a new deployment (`docs/DEPLOY.md` sections 1, 2 and 4)

1. Enable R2 in the Cloudflare dashboard. Then `npx wrangler login`, `npx wrangler r2 bucket create cultifolio`, and
   `npx wrangler kv namespace create QUEUE`. Put the namespace's id in `wrangler.jsonc`, which keeps exactly one.
2. Set an R2 spend alert (Notifications, "Billing usage").
3. Turn off Web Analytics' automatic setup for the zone. Check that
   `curl -sH 'accept: text/html' https://cultifolio.com/ | grep -c cloudflareinsights` prints `0`.
4. Install rclone and make an R2 token for the one bucket. `rclone config create r2 s3 provider=Cloudflare …`.
5. Build and upload a corpus (below), then deploy the app (below). Never deploy the app before the bucket holds a
   corpus: `scripts/corpus-ready.mjs` stops the deploy if it does not.
6. Add the custom domain to the Worker in the dashboard, once.
7. Walk the site by hand, on a desktop and on a phone: a species page, search, add a plant, a backup, sync between two
   devices. Check in the dashboard that the bucket is private and that KV holds `bytes:` and `rl:` keys after the sync.

## Every release of the app (section 3)

1. Make the round's worktree with `node scripts/new-worktree.mjs <round> [<base>]`. Change the code, with its tests; run the
   new and changed tests before pushing. Each test file says what it proves and what failed before the change.
2. Commit on the round's own branch and push it there. The pre-push hook (`node scripts/install-hooks.mjs` once) runs
   svelte-check and the unit tests first, and runs nothing beside a gate on the PC.
3. Wait for GitHub's verdict on that exact commit, both workflows, strict (the owner's decisions of 14 and 15 December
   2026, D17): `node scripts/gh-wait.mjs <commit>`. Only "strict pass" counts: a test that passes only on its retry
   fails it, and a failed job's notes are printed. Then, on the PC, the smoke tier in every engine, strict:
   ```
   $env:PW_WORKERS='2'; $env:PW_WEBKIT_WORKERS='1'; $env:PW_FIREFOX_WORKERS='1'; node scripts/predeploy.mjs --tier=smoke
   ```
   The full PC gate (`--tier=app`) runs once before 16 January 2027 and for a change only Windows shows (fonts, form
   controls). It must end "the deploy may go ahead".
4. Fast-forward `main` to the commit and push; `node scripts/gh-wait.mjs <commit> --fresh` for `main`'s own checks run.
5. Deploy, keeping the whole output:
   ```
   node scripts/corpus-ready.mjs; node scripts/deploy.mjs 2>&1 | Tee-Object -FilePath deploy.log
   ```
   It builds, runs `wrangler deploy`, then `scripts/live-check.mjs` against the site. It also prints the storage, fold
   and backup versions of the build it replaced and of this one (`deploy: DB_V 5 -> 5`).
6. A failed live check means the new version is live and wrong. Go to "If something is wrong" below.

## Every day: the corpus (section 5)

1. After midnight UTC, run the daily plan:
   ```
   node scripts/corpus-step.mjs --plan scripts/corpus-plan-daily.txt
   ```
   It grows the species list, builds the new pages, runs the day's fills, writes the index, stops at a review, uploads
   and runs the live check. It takes about four to five hours and holds `corpus-step.lock` while it runs. Run nothing else
   in the folder while the lock is held.
2. At the review stop, read the lines it names and the `expect` results in `corpus-step.log`. If they are as expected,
   run the same command with `--go-on`. A failed step is run again with the same command; every step resumes.
3. After the run, before the next gate: `npx tsx scripts/hybrid-names.ts --bulk bulk --index static/s/v3/index.json`,
   and set the count of hybrids on `/about/how` to the number it prints.
4. A corpus is live within a minute of its manifest's upload. The Worker re-reads the manifest each minute.

## Settings on the Worker (section 3)

- `SYNC_OPEN` is `"1"` in `wrangler.jsonc`: any vault can sync. Set to `"0"` and deployed, a new vault is still made
  (and still counts toward an address's five a day) but its sync is refused with a 402, while vaults made before keep
  syncing. The file decides it: never set it in the dashboard.
- `SYNC_VAULTS_PER_DAY` and `SYNC_VAULTS_MAX` (200 and 2,000 by default; the launch's are 1,000 and 20,000) are set in
  the dashboard, under Settings, Variables. `keep_vars` keeps them through a deploy.
- `EDITOR_KEY_HASH` opens posting for growers' reports. The owner sets it on the Worker.
- Workers Logs stays off (`observability` in `wrangler.jsonc`; a unit test fails if it is on).

## If something is wrong after a deploy (section 6)

1. Read the deploy's version lines: `DB_V` (the device's storage), `FOLD_RULES` (the change log's rules), `BACKUP_V`
   (the backup file).
2. If `DB_V` rose: **do not roll back.** Fix forward. An older build cannot open the newer storage, and growers are
   locked out of their collections until the newer build is back.
3. If `FOLD_RULES` or `BACKUP_V` rose: fix forward if you can. A rollback costs growers changes and backups the older
   build cannot read. Say why in the round's record if you roll back.
4. If none rose: roll back in the dashboard (Workers, cultifolio, Deployments). It is live within a minute.
5. A bad corpus is fixed by uploading the previous `static\s\v3` again. The corpus step takes a backup first.
6. Never delete the Durable Object class `Counters` or its migration: it holds the growers' registry and the editor's
   log.

## A test that passed only on its retry

Run it many times before reading anything into it: `node scripts/flake-check.mjs --engine=webkit --repeat=20 "<title>"`
(section 3, "A test that passed only on its retry").
