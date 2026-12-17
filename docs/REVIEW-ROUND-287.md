# Round 287: one heavy run on the PC at a time

17 December 2026. Tooling, from the speed review (D26); nothing a reader sees changes. Built on round 286.

## Why

Three sessions share the PC. Each looked for another's run before starting its own. On 16 December the looking failed
twice in an hour:

- 23:19 UTC: round 271's first push ran its unit suite beside round 286's clean-copy build and vitest runs. Two tests
  ran out of time (r79z-index-memory at 240 s, r99a-aes-gcm at 20 s); the push was refused. Both pass alone, and in
  three more whole suites. The refusal was first read as r79d and GNU tar, from lines of 15 December higher in the
  same appended log; that reading was withdrawn the same hour.
- 23:41 UTC: two pre-push hooks started two seconds apart, each having looked in the gap before the other began. One
  was stopped by hand.

A look is not a lock.

## What changed

- `scripts/pc-lease.mjs`: a lease file in the temporary folder, made only if absent, naming who holds the PC, for what,
  from where and since when. `who` says who holds it. `run "<what>" -- <command>` waits for the PC, runs the command
  holding the lease, gives it back and exits with the command's code. A holder whose process has gone holds nothing:
  its lease is taken over and the line says so. A run gives back only its own lease. A command under `run` that asks
  for the lease (a push whose hook takes it) has it through its parent and does not wait for itself.
- `scripts/pre-push.mjs` holds the lease while it checks and waits its turn (up to 45 minutes, `PC_LEASE_WAIT_MIN`),
  saying whom it waits for. If the PC is still held then, the push is refused and says nothing was checked: it never
  runs beside another run and never passes a push it did not check. Each run's part of the hook's log now ends with an
  "=== end" line.
- `docs/GATE-FAILURES.md`: the row for 23:19.

It adds waiting and nothing else: the checks are the same checks (the owner's condition on D26). The early ways out
are as before (a PC gate running, the corpus lock held, a push of docs alone).

## A third refusal the same night, of another kind

Round 286's second push (23:58 UTC) was refused on three builder tests that compare twelve pages built two or three
ways (r88s-pages 4, r88s-prove, r89a-api-answers 3). The suite crossed 00:00 UTC: the builder stamps the UTC day, and
every page differed in that one field ("an offline re-derivation of 2026-12-16" against "2026-12-17") and in nothing
else. They pass alone four minutes later. Logged in docs/GATE-FAILURES.md as MIDNIGHT, not fixed here: the tests and
the three-hour proof (scripts/dev/r88-prove.mjs) should build under one pinned day, which is a builder change and a
round of its own. Until then: no push in the six minutes before 00:00 UTC.

## What it does not do

- A tree whose branch was cut before this round runs its own older hook, with no lease, until it is rebased onto a tip
  that holds this. Until then a session wraps its heavy runs by hand:
  `node scripts/pc-lease.mjs run "<what>" -- <command>`.
- The PC gate (`predeploy.mjs`) does not take the lease yet; the hook still finds it by its process, as before.
- Two waiters that find the same dead holder in the same instant can both take over. The window is one read and one
  delete; the cost is two runs at once.

## Tests

`tests/unit/r287a-pc-lease.test.ts`, nine: taken only where free; only one's own given back; a dead holder taken
over; a waiter told once whom it waits for and taking the lease when it is given back; a wait that runs out; a half
written file; `run` on a real process (holds, gives back, the command's exit code, a path with a space in it, which
the first draft split); the hook itself run where the PC is held (it waits, refuses, checks nothing, ends its log).
The first draft of that last test read the hook's source for its lines of code; r85q (no new test of code's text)
refused the push, rightly, and it now runs the hook. All FAILED on bc1867af (no such module).
