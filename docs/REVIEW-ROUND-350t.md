# Round 350t: the PC's lease in turn, the hook under the corpus lock, and the put-back scripted

21 December 2026. Tooling only: nothing a reader sees changes, so the round has no entry on /changes. Built on main
b1cd2a69, as three commits, one per part, each with its unit test. Each test's head says what failed on b1cd2a69.

## 1. The PC's lease goes first come, first served (`scripts/pc-lease.mjs`, test r350ta)

**Before.** A waiter looked every ten seconds, and whoever looked first after a release took the lease. A session
that ran long batches and gave the lease back between them asked again at once, before a short run's next look, so
the short run could wait behind one long hold after another.

**Now.**
- A waiter writes a ticket in `<tmp>/cultifolio-pc-queue/`, beside the lease, holding its pid, when it came and what
  it is for. The file's name orders the queue: the time it came, then its pid.
- Only the oldest live ticket may take a free lease. A run that comes later waits behind it, even when the lease is
  free at its first look ("the PC is free, but it goes first come, first served").
- A holder that gives the lease back and asks again writes a new ticket, so it goes behind the waiter.
- A ticket whose pid has gone is dropped by whoever finds it. So is a ticket untouched for five minutes, which covers
  a pid used again: each waiter touches its own ticket at every look, ten seconds apart.
- A waiter that takes the lease or gives up removes its ticket. A run under `run` (PC_LEASE_PID) takes no ticket.
- `who` shows the holder as before, and the queue under it, one line a waiter.
- Unchanged: the `run` and `who` arguments, the take-over of a dead holder (now done by the head of the queue), and
  `tryTake` as one try with no queue.

During the change-over, a waiter started from an older copy of the script takes no ticket and keeps looking as
before. It can still go ahead of the queue, but only until every tree has this commit.

**On b1cd2a69:** tests 1, 3, 4 and 7 failed. The later run took the free lease, batch 2 took it ahead of the waiter,
and there was no queue to read. Tests 2, 5 and 6 passed there and are kept.

## 2. The pre-push hook refuses under the corpus lock (`scripts/pre-push.mjs`, test r350tb)

**Before.** While `corpus-step.lock` was held, the hook printed "nothing run" and exited 0, so the push went up with
none of its checks run.

**Now.**
- It exits 1 with a line naming the lock, and saying to push again after the lock clears or to set `PUSH_UNDER_LOCK=1`
  to push unchecked. It ends its part of the log as "refused".
- With `PUSH_UNDER_LOCK=1` it lets the push go unchecked, as before, and its line names the variable.
- It looks for the lock where it did before: in the tree being pushed, and in `../Cultifolio v3`.

**On b1cd2a69:** both tests failed.

## 3. The put-back, scripted (`scripts/put-back.mjs`, test r350tc)

This scripts the standing rules D92, D104 and D116: when a live check fails twice, what was live before goes back.

```
node scripts/put-back.mjs version <version-id> [--go]
node scripts/put-back.mjs manifest <file> [--go]
node scripts/put-back.mjs lists <file> [--go]
```

- **`version`** runs `wrangler versions deploy <id>@100 --yes --message "put back by scripts/put-back.mjs"`. Wrangler
  4.171's help offers both this and `rollback`. This one names the version and its share outright. What is live is
  read with `wrangler deployments status --json` before and after.
- **`manifest` and `lists`** write the saved file with `rclone copyto <file> <remote> --s3-no-check-bucket`, as
  corpus-step's upload does.
  - The targets are `r2:cultifolio/s/v<N>/manifest.json` (N is read from the dossier schema, as corpus-step reads it)
    and `r2:cultifolio/s/lists/open/now.json`.
  - The object is read with `rclone cat` before and after. If the bytes read back are not the file's, the script
    stops before the live check, with exit 1.
  - The file is checked first: a manifest must have `id` and `built`, and a list pointer must have `set` "open" and
    `read`.
- **Each mode** says what was live before and after, then runs `scripts/live-check.mjs` and exits with its code. The
  live check runs in an empty temporary folder, so it does not take a build left on disk within fifteen minutes,
  which right after a failed deploy is the one being put back from.
- **Without `--go`** it runs nothing, shows each command and exits 2. A bad id, a missing file or a file of the wrong
  kind is refused before any command (exit 64).
- **What it never does.** It never deletes, syncs or moves anything. The only write is one `copyto` of one file, or
  the one `versions deploy`. No key or token is printed: the commands carry none, and a failing command's lines are
  shown with the value of every variable whose name says token, secret, key, password or auth taken out, and any
  Bearer value with it.

The tests stub every command, so nothing was run against Cloudflare or R2. The script's own dry run was run by hand
for `version` and `lists`, which runs no command.

**On b1cd2a69:** the module did not exist, so every test failed.

## Checks

These ran under the lease from this worktree:
- The house rules, r287a (the lease's tests before this round), and r350ta, r350tb and r350tc: 53 files, 698 tests
  passed, 1 skipped.
- svelte-check: 0 errors, 6 warnings. Its first run found one error, in r350ta (a constant read through the module's
  untyped namespace), fixed with a cast; r350ta then passed again, 7 of 7.

No e2e spec opens anything this round touches.
