# Round 237: a claim's changes stored strictly

Track A, 7 December 2026, on merge8 (04b4a85), the coordinator's decision on round 235's split (docs/REVIEW-ROUND-235.md):
"Yes to fix 1 as round 237: it removes 20 serial round trips per Add on every device and turns a duplicate stamp into a
loud failure, which is the right behaviour for a claim. Keep strict=false everywhere a stored stamp is expected."

## What it can move (the owner's rule (a))

- Budgets: none. One argument in `src/lib/db/vault.ts`; no bundle, layout or offline file changes.
- Flows: every write that mints a number, all through `collection.claimNow` → `appendChangesClaiming`: Add and Add
  another (`addAccessions`), the import (also `addAccessions`, each plant's fields given), a sowing (`addSowing`), a pot-up
  from a sowing (`potUp`), and a split (`splitItem`). Each stores the same rows as before, without reading each stamp first.
- Specs: new, `tests/unit/r237a-claim-strict.test.ts`. The Add specs run in five engines (below).

## The change

`appendChangesClaiming` calls `storeIn` with `strict` true. Round twelve (4) made that mode for changes made on this
device: the changes are `add`ed, not `put`, and a stamp already in the store fails the transaction, where the loose
path first reads each stamp (`get changes`, each awaited before the next), keeps a stored copy that ranks higher with a
warning, and goes on.

A claim's changes are always minted in its own transaction, by this device's clock: `build` is called inside it, and
every claim's build stamps its changes with `this.tick` (Add, the import's plants, a sowing, a pot-up, a split). So a
stored stamp under a claim is a bug, and failing loudly is right. The whole transaction aborts: no change, outbox or
order row is written, and no number goes on the ledger. The form says the write failed (`lastWriteError`), as for any
refused write.

What it saves: for one plant, 20 reads in a row. In round 235's WebKit that is 0.33 s of its 1.29 s. On any device it is
20 round trips that each waited for the one before.

## Every caller of `storeIn`, and its mode

| Caller | Writes | Mode | Why |
|---|---|---|---|
| `appendChangesClaiming` (claims) | Add, import's plants, sowing, pot-up, split | strict (this round) | minted here, in this transaction: a stored stamp is a bug |
| `appendChanges` from `collection.commit`, source `local` | the grower's edits | strict (as before, round twelve) | minted here: the same |
| `appendChanges` from `collection.commit`, source `import` | a backup file merged in | loose | a file of this same collection holds the device's own stamps (round fifty-two, 5: a merge collides on every stamp) |
| `appendChanges` from `collection.commit`, source `server` | changes pulled by sync | loose | a pull re-sends what the device holds; two copies under one stamp keep the higher-ranked, the same on every device (round fifteen, 3) |
| `appendChanges` from `collection.keepUnreadable` | a backup's rows this version cannot read | loose | rows from a file; stored ones are filtered first, but a file is never trusted to be new |
| `appendChanges` from the sync engine (two places), `fromServer` | parked changes re-stored under the run's key | loose | changes the device already met, from the server |
| `copyStagingIn` (a restore's copy) | a backup file's whole log, into wiped stores | loose | a file may hold two changes under one stamp (edited by hand); the rank rule keeps one |

Catching up with another tab writes nothing through `storeIn`: it reads the arrivals. The staging database of a replace
writes its own rows directly (`openStaging().appendChanges`), not through `storeIn`.

## Tests

- `tests/unit/r237a-claim-strict.test.ts` (4), on the real vault over fake-indexeddb:
  - 1. A claim of one plant's 20 changes reads no change from the store, and stores the 20 with their outbox and order
    rows and its number on the ledger.
  - 2. A claim with a change under a stamp already stored is refused, with no warning, and the stored change is as it was.
  - 3. A refused claim leaves nothing behind: no change, outbox or order row, no number on the ledger. The next claim is
    offered the same number and takes it.
  - 4. A loose write (from the server) still meets a stored stamp as a re-send: stored once, no error.
  - On 04b4a85's vault.ts: 1 FAILED (20 reads of the changes store), 2 and 3 FAILED (the claim resolved), 4 passed (it is
    the unchanged path).
- The 70 unit files on the real vault (fake-indexeddb): 350 of 350.

## Runs

On merge8 (04b4a85) with this round's change, 7 December 2026:
- The Add specs (every file that adds a plant through `addAndWait`, `waitAdded` or `addPlant`, and r85k: 56 files), in
  Chromium, phone, WebKit, phone-WebKit and Firefox, one worker each, no retry: 1,337 passed, 2 skipped, none failed. No
  Add was logged over 5 s ("r229 slow Add").
- fold-rules' source hash moved (vault.ts is hashed) and is recorded under 8: no fold or snapshot changes.
- svelte-check: 0 errors in 3,094 files.
- The whole unit suite: 7,641 passed, 12 skipped.
- Not pushed.
