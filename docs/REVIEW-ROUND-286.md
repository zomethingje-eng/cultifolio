# Round 286: the deploy from a clean copy, and GitHub read with the owner's token

16 December 2026. The owner's decision D19 (items 5 and its addition) and his read-only token of the same day; first of
the tooling rounds of the speed review (D26). Nothing a reader sees changes.

## Why

- `node scripts/deploy.mjs` builds in the project folder. It cannot run while a corpus step holds `corpus-step.lock`
  (the daily run: about five hours of every day), and it refuses on any tracked file the folder holds changed: three
  round records were set aside by hand, and put back, around every deploy of 15 and 16 December.
- GitHub allows 60 unsigned reads an hour from the PC, shared by every session; two watchers ran it out twice on
  15 December.

## What changed

- `scripts/deploy-clean.mjs`: run from the project folder, it deploys origin/main's head from a copy that holds the
  commit and nothing else (a git worktree beside the project, `..\cultifolio-deploy`, node_modules linked as
  `new-worktree.mjs` links it). `scripts/deploy.mjs` runs there unchanged: GitHub's verdict on that very commit, the
  build, `wrangler deploy`, the live check. Only main's head is deployed.
- The config. The copy takes one file from the project: `wrangler.jsonc`, which is never committed as the project
  holds it. The script refuses before anything else unless the project's file says `cpu_ms` 10000, refuses again
  unless the copy's file (the one about to be sent) says it, and after the deploy asks Cloudflare what the deployed
  version runs with (`wrangler versions view <id> --json`, `resources.script_runtime.limits.cpu_ms`); anything but
  10000 fails, loudly, with the Worker deployed. A deploy that printed no version id is a failure too: not confirmed
  is not said as confirmed (rule 2).
- Under the lock it writes nothing in the project folder: `.deploy-last.json` stays in the copy and is copied back
  when the lock is free.
- `--dry-run`: everything but the deploy, then the build alone.
- `scripts/github-gate.mjs` (`ghHeaders`, `ghGet`) and `scripts/gh-wait.mjs`: a read of GitHub's API is signed with
  `GH_READ_TOKEN` where the shell holds it, sent to api.github.com alone, never printed or written; a token GitHub
  refuses (401) is read again unsigned and the line says so. GitHub's own workflows hold no token (no secret in any
  workflow) and read unsigned, as before.

## The proof (16 December, lock free, nothing deployed)

`node scripts/deploy-clean.mjs --dry-run` built 7023ec5f in the copy; compared with the build the project folder
deployed at 23:10 UTC from the same commit (`.svelte-kit/cloudflare`):

- 1,124 files in each; no file of the corpus in either.
- 6,965,673 B against 6,965,687 B. Every difference is the build's own time: SvelteKit's version is the build's
  timestamp, so `_app/version.json` differs, 119 chunks carry other hashed names, the 12 prerendered pages carry those
  names and other CSP hashes for their inline script, and the 14 bytes are the kit's global name
  (`__sveltekit_xtpvdj` against `__sveltekit_1xdcsc3`, one character longer, in each of those pages and scripts that
  name it). No path of either folder is in either build.
- `wrangler versions view` on the live version (bd9319aa) answers `limits: { cpu_ms: 10000 }`: the confirmation reads.
- `gh-wait.mjs 7023ec5f --once`, signed: "strict pass ... 18 jobs, no retry".

Not proved here: a deploy through the script. The first one is the next round's, run with the lock free and read
whole, before any is run under the lock.

## Tests

`tests/unit/r286a-deploy-clean.test.ts` (the three readings; FAILED on 7023ec5f, no such module) and
`tests/unit/r267a-github-gate.test.ts` (unsigned where no token is held, signed to api.github.com alone, the 401
fallback, no line holding the token).
