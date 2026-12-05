# Round 199: a session of edits is one batch

Built on track A on 4 December 2026, on track-a at 8ad255b with rounds 185 to 197 beside it, from the review hand-off's
round 79 (batch 12): finding 79.5, the last of 79 for this track. 79.11 (the service worker's two gaps) is the layout's and
goes to track B; 79.8 (the build checked before it takes all traffic) is pushed back by the owner's decision (below). The finding was read against
the code first.

## What was done

1. **Pushed after a minute, or when the page is hidden (79.5).** Each local change scheduled a push 2.5 s after it, so a
   grower watering a bench one plant at a time wrote one log batch every few seconds; a vault holds 50,000 batches before
   a listing can no longer walk it (round 73's ceiling), and no device receives from it past that. A change now waits
   until the oldest change waiting is a minute old (`PUSH_HOLD_MS`), never less than 2.5 s, and goes at once when the page
   is hidden or left (`visibilitychange`, `pagehide`). A run already due sooner (a pull on focus, Sync now, the online
   event) is kept and takes the changes with it; a run due later (a retry's wait) is brought forward to the minute. The
   decision is one function, `pushDelay` in src/lib/sync/limits.ts.
2. **The vault's size said before its ceiling.** A listing now says how many batches the vault stores (`stored`, every
   batch walked, whatever `since` and `after` leave out). Past 40,000 (`VAULT_NEAR_FULL`), /sync says so in red: "This
   vault holds N batches of changes, near the 50,000 it can hold: past that, no device receives from it. Back up, stop
   syncing, and start a new vault from this device." The status card's "Waiting to send" says the changes are "sent
   together a minute after the first, or when you leave the page".

The engine's sync tests (181 in 14 files) pass unchanged: none of them timed a push after a local change.

## Rule 5

`/about/formats`, two items edited:

- The listing (#endpoints). Before: "returns `{ batches: [{ key, at }], more, next?: { at, key } }`." After: "returns
  `{ batches: [{ key, at }], more, next?: { at, key }, stored }`, stored being how many batches the vault holds." The field
  is `stored`, not `held`: "held" names a change waiting on a clock on the same page.
- #hourly, the first item. Before: "A listing of a vault holding more log batches than one listing can walk is 503. So is
  a listing past the vault's hour of listings: …". After: "… than one listing can walk, 50,000, is 503. So is a listing
  past the vault's hour of listings: … Each listing says how many batches the vault holds, and /sync says so past 40,000. A
  device sends its changes once the oldest of them is a minute old, or when the page is hidden, so a session of edits is
  one batch."

## Pushed back, or left

- **79.11, the service worker's two gaps.** The worker is registered from the layout, which is track B's; sent there.
- **79.8, a build checked on its own address before it takes all traffic.** Pushed back by the owner's decision of 4
  December 2026 ("Yes, all four", through the coordinator): no gradual deployment now. The site's traffic is small, and a
  split serving two versions at once risks two device data formats in use together; a rollback, and the deploy's line on
  whether going back is safe (round 197, DEPLOY.md section 6), stand.
- **Pushing on a count of changes as well as on time.** A minute of edits is at most a few hundred changes, well under a
  batch's 16 MiB; a count would add a second rule for no batch saved.

## For the owner

- Nothing left: 79.8 decided (above).

## Tests

- `tests/unit/r199a-sync-batches.test.ts`: the hold (the first change waits a minute, later ones keep the run, a sooner run
  kept, a later one brought forward, never under 2.5 s; ten edits five seconds apart are one run at the minute); the
  listing's `stored` counting every batch, past `since` and paged; 40,000 under 50,000 and the page's words. On 8ad255b +
  13fedb8: FAILED, each.
- `tests/e2e/r199b-sync-batches.spec.ts`: on a synced device, a watering, its Undo and a watering again send nothing for
  eight seconds while the page is in view; hidden, the three go as one batch and no second follows; the listing carries
  `stored`. On 8ad255b + 13fedb8: FAILED (each change pushed 2.5 s after it).
- Moved: formats-doc reads the listing's three other fields against listBatches's type (`stored` added).
- Moved: fold-rules' recorded hash, under FOLD_RULES 8 (limits.ts and `pull()` are hashed; the hold and the `stored` count
  change no fold and no snapshot).
- Found by the smoke gate's unit run: round 197's sweep kept its failure with a `.catch` that said nothing (r85u A19); it
  now logs that the failure could not be kept.
