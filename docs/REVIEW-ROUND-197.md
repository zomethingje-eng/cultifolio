# Round 197: a safety net that does not depend on one PC (the server's half)

Built on track A on 4 December 2026, on track-a at 8ad255b with rounds 185 to 195 beside it, from the review hand-off's
round 79 (batch 12): what round 174 (79a: findings 79.1 and 79.4) left. This round takes the findings on the server and
the deploy: 79.2, 79.3, 79.6 and 79.7. Round 199 takes sync's batching (79.5), the service worker's two gaps (79.11) and
the build checked before it takes all traffic (79.8). 79.9 and 79.10 are the owner's (below). Each finding was read
against the code first.

## What was done

1. **The sweep in batches (79.6).** The registry's daily sweep of the limits' counts (addresses' new growers, the
   day's posts, flags, Helpful presses, wrong desk keys) called `delete` once with every stale key; Cloudflare documents
   128 keys a call, and local workerd takes more, so no test could see it. It deletes in calls of 128 now. A sweep that
   fails no longer fails the post, flag, problem report or Helpful press it rides on: it is kept (`sweepFail`), the desk
   says it in red ("The registry's daily sweep … failed on <day> (<error>) … addresses may be kept past the two days the
   about pages promise"), and the next day's first door tries again. r197a proves 300 keys against a store that refuses
   129.
2. **The registry read by genus (79.3).** A species page with no report of its own counted its genus's reports by
   listing every report in the registry, after its species' object, one call after the other with no time limit. Each
   report is now filed under its genus as it is posted (`gk:<genus>:<report>`), and a new registry call reads that
   genus's keys and the reports' rows alone (`genus-live`). The page asks its species' object and its genus's count
   together, each with two seconds at most; past that, the section says the reports could not be read, as it does when
   the object fails (rule 2). Reports posted before the round carry no genus: their ids are listed once and kept (`gk?`),
   and read with each genus's. `/api/growers/genus` (round 191) reads the same way. The desk's log is read as its newest
   200 (`reverse`, `limit`), and the renames since the editor last looked from the mark on (`start`), not the whole log.
3. **The registry copied out (79.7).** Once a UTC day, by the day's first post, withdrawal or desk visit, every row of
   the registry (growers, reports, each grower's and genus's keys, Helpful tallies, the editor's log, the counts) is
   written to the bucket as `growers/v1/registry/<day>.json`; each desk act's line is written as it is made,
   `growers/v1/log/<time>.json`. A copy that fails is logged and never fails the request. No address and no report's text
   is in it: addresses are in keys the copy leaves out, and the texts are in the bucket already. A comment over the class
   `Counters` says never to delete it or its migration; docs/DEPLOY.md section 6 says where the copies are and how the
   object can be restored to an earlier minute (Cloudflare's point-in-time recovery, not tried here).
4. **The rollback checklist (79.2).** The message itself was done in round 177 ("opened by a newer Cultifolio … your
   collection is safe"). docs/DEPLOY.md section 6 is now the checklist: compare DB_V, FOLD_RULES and BACKUP_V; if DB_V
   rose, fix forward; if the other two rose, prefer fixing forward; else roll back; never raise DB_V only to make tabs
   reload. Section 3's "roll back (section 6) before reading further" became "fix forward, unless section 6's checklist
   says a rollback is safe". `node scripts/deploy.mjs` prints the three numbers for the build it replaces and its own
   (`scripts/deploy-versions.mjs`), kept after each deploy whose live check passed in `.deploy-last.json` (in
   .gitignore), and says when the build raises one: "a rollback to the build before it is not safe; fix forward".

## Rule 5

`/about/how`, the folded rules of From growers, one sentence added after `#names` (`#registry-copy`): "The registry of
growers and reports (each grower's name, state and id, each report's state and species, the editor's log) is copied once
a UTC day, and each of the editor's acts as it is made, to the site's own storage, so it outlives the one server object
that holds it. No report's text and no address is in the copy." r85a's visible words: 7,243, unchanged (folded).

## Pushed back, or left

- **"Skip both calls behind a flag until the first report exists" (79.3).** Reading the flag is itself a call to the
  registry; the genus's count is now one short read of its own keys, made beside the species' object, so the flag would
  save nothing.
- **"Keep the sorted list as one stored value" for `lists` (79.3).** A Durable Object's value is 128 KiB at most, and the
  list at the ceiling (50,000 reports) is several megabytes. The front page's newest reports, /growers and the sitemap
  still list the live reports; measured at no scale yet, as round 193 said.
- **Counting a failed sweep under ops:faults (79.6).** The registry's object has no way to the vaults' fault counter;
  the failure is kept and said on the desk instead.
- **"Try once on the scale Worker" (79.6, 79.7).** A deploy to the scale Worker is the owner's; the 300-key sweep is
  proved against a store that refuses 129, as Cloudflare documents.
- **A comment beside the wrangler migration (79.7).** wrangler.jsonc is not this track's to change; the comment is over
  the class.

## For the owner

- **79.9 and 79.10 change package.json and the lockfile:** add `sharp` to devDependencies at the lockfile's version
  (0.35.5, which the daily photograph step imports and wrangler brings today), and `npm audit fix` for the five high
  advisories (SvelteKit and its adapter; the `ws` advisory accepted by name, since ws runs only in local development).
  Each waits for his yes.
- **The daily copy of the registry is kept in the bucket with no end.** One file a day; at the ceiling each is a few
  megabytes. A lifetime rule on `growers/v1/registry/` (say 90 days) is his to set in the dashboard, or not.

## Tests

- `tests/unit/r197a-safety-net.test.ts`: 300 stale keys swept in calls of 128 against a store that refuses more, the post
  posted; a failed sweep kept for the desk, the post posted, tried again the next day; a genus's live reports counted by
  species, one taken down not, the whole table listed once for the older reports and never again; the desk's log the
  newest 200, newest first, read as 200; the registry's rows once a UTC day and the newest acts with their keys; the
  deploy's three numbers and its line on a raise. On 8ad255b + 13fedb8: FAILED, each. 6 of 6.
- `tests/e2e/r197b-safety-net.spec.ts`, Chromium only (it posts): a report accepted on Hesperocyparis lusitanica counted
  for Hesperocyparis from the genus's keys and one taken down not, in workerd; the desk's log newest first with the act
  just made in it. On 8ad255b + 13fedb8 both passed (the whole list was read then): they guard the new reads where they
  run, since the unit tests' store is not workerd's. 2 of 2 first time.
- Moved: the stand-in stores of r140a, r145a, r149a, r169a, r172a, r173a, r185a and r193a read `start`, `reverse` and
  `limit` as Durable Object storage does.

## Decided after the round

The owner, 4 December 2026, "Yes, all four" (through the coordinator): a 30-day lifecycle rule on
`growers/v1/registry/`, set by him in the dashboard, and none on `growers/v1/log/` (a sentence on the growers' privacy
words follows once he says the rule is set); sharp 0.35.5 in devDependencies and `npm audit fix` without `--force`, the
ws advisory accepted by name, as a round of their own after the current merge is live; 79.8 pushed back (round 199).
