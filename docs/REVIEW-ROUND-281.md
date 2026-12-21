# Round 281: the checks before a push and GitHub's verdict, committed; round 280 in "Changed lately"

15 December 2026. Built in the worktree cultifolio-r281 on round 280 (cc49e29f).

## What and why

The owner asked on 15 December "how can we do better on making sure there are no errors?" and said yes to the
recommendations (D16), then moved the gate of record to GitHub from round 276 (D17). Two scripts written for that ran
from the project folder, uncommitted. This round commits them, with the hook's installer, and brings the deploy
checklist to the order the owner decided.

- `scripts/pre-push.mjs`: svelte-check, then the whole unit suite, in the tree being pushed; a failure refuses the push.
  It runs nothing beside a gate on this PC (node running predeploy.mjs) or while corpus-step.lock is held, and says so.
  Every run's output is kept in the temp folder's cultifolio-pre-push.log. It clears the GIT_ variables git sets for a
  hook before the tests run: from a linked worktree GIT_DIR sent the git commands of r267a and r89c (each in a
  repository of its own in a temporary folder) to the tree being pushed, and UX-4's push of rounds 277 and 278 was
  refused on them ("this operation must be run in a work tree"), while the same tests passed run directly.
- `scripts/install-hooks.mjs`: writes .git/hooks/pre-push, shared by every worktree; the hook runs the pushed tree's
  pre-push.mjs, or this tree's where a branch is older than the script.
- `scripts/gh-wait.mjs`: GitHub's verdict on one exact commit, both workflows (checks and gate), each failed job's
  notes. On 15 December a watch that read the gate alone called round 280 passed while its checks run had failed.
  It looks every eight minutes (GH_WAIT_S), since two sessions' watchers at five minutes ran out the 60 unsigned
  reads an hour twice that evening. No token; the user-agent names the project. It takes each workflow's newest run
  by id (it had let an older run with a higher attempt number win), and `--fresh`, right after a push, waits two
  minutes for the push's runs to be filed: on 15 December, read seconds after main's push of round 280, it called the
  branch's runs a pass while main's own checks run was still going. `node scripts/deploy.mjs` refused to deploy, which is
  why the deploy checks GitHub itself.
- `scripts/new-worktree.mjs`: a round's worktree made one way: the branch, node_modules linked to the main checkout's,
  svelte-kit sync, and the corpus linked with --corpus. On 15 December three pushes were refused for worktrees made by
  hand: no node_modules, no .svelte-kit/ (the hook now runs svelte-kit sync before svelte-check, as npm run check does),
  and a node_modules of caches only. Tried the same night: a worktree made by it, then the hook run from inside it with
  GIT_DIR set as git sets it for a hook: svelte-kit sync, svelte-check (39 s) and the whole unit suite (196 s) passed,
  r267a and r89c among them, and the shared config stayed non-bare. The throwaway worktree was removed, its link first.
- `docs/DEPLOY-CHECKLIST.md`: steps 2 to 4 say the order of D17: branch, push through the hook, gh-wait's strict pass,
  the smoke tier on the PC, then main.
- `tests/unit/r268a-kit.test.ts`: its teardown (closing the mount helper's browser and Vite server) given a minute, as
  round 168 gave the others; under the whole suite's load it ran past Vitest's ten seconds once on 15 December. New
  r281a holds every file that starts the helper to it.
- `src/lib/changes/rounds.ts`: round 280's entry, missing from its own commit (/changes and the front page's "Changed
  lately").

## Tests

r281a (above). The scripts are the checks themselves. r87p and r102b hold round 280's entry to the changelog's rules; r217a holds
the checklist's length and that every path it names exists. On cc49e29f: /changes listed round 268 first, with no
entry for round 280.

## Gate

The hook on push passed (svelte-check 44 s, the unit tests 197 s). GitHub: strict pass on 44154b11 (checks and gate,
18 jobs, no retry). The PC's smoke tier on 44154b11, in the round's worktree, 16 December 00:10 to 00:22 UTC: 5 and 68
passed, every one first time in every engine.

## Deploy (16 December 2026)

44154b11 holds rounds 277 and 278 below it (each with its own strict pass), so the three went live together. main
fast-forwarded from 8a8a55fb to 44154b11 and pushed through the hook (svelte-check 43 s, the unit tests 206 s);
`gh-wait 44154b11 --fresh`: strict pass, 18 jobs. Deployed as version 801ee084 at about 00:35 UTC; live check 27 of 27.

Round 278's data then ran from an ad-hoc plan outside scripts/ (corpus-plan-r278-types.txt: backup, `--fill types --bulk
bulk`, index, review, img, upload, live check; 00:37 to 01:24 UTC): 3,251,660 rows of the type download read, 73,040
placed on a page; 15,206 pages with a type line, 9,588 with records found and none named, 46,573 with none found; the
review's checks held (71,372 species, 0 pages moved with no step writing them); corpus e7c80dbfb5dde044 live, live check
27 of 27. /species/homoranthus-croftianus shows the holotype at NSW, collected 1997.
