# Round 235: the plant's write after Add in WebKit, measured

Track A, 7 December 2026, on merge8 (04b4a85), at the coordinator's request. Round 229 found the plant's write after Add
at 1.29 s median in Playwright's WebKit against 56 ms in Chromium, and named it as the next round's candidate. The order:
measure first, on a quiet PC, cold and warm, WebKit and phone-WebKit against Chromium: which store calls make up the
write, and whether a grower waits on it (is it on the path to the plant's page or after it?). Report the split before any
fix, and plan a fix if one is worth it.

## What it can move (the owner's rule (a))

- Budgets: none. The app is not changed in this round.
- Flows: none.
- Specs: new, `tests/e2e/r235m-plant-write.spec.ts` (a measurement, skipped unless `R235_PROBE` is set, so no gate runs
  it) and `scripts/dev/r235-plant-write.mjs`, which sums its lines.

## How it was measured

The probe presses Add on `/plants/new?species=Copiapoa cinerea&key=5384013`. It times, in the page's own clock:
- every read-write transaction after the press;
- every request on a store (method, store, when it was made and answered);
- when the router pushes the plant's address.

It does this twice in one page: cold (the first Add in a new browser context, so the database's first write) and warm (a
second Add in the same page). Then it times the engine itself, with no app code, on a scratch database: a timer of 1 ms;
20 reads awaited one by one; 60 puts issued at once.

The run: a fresh build of merge8; nothing else running on the PC (track B's run over); one worker; 10 runs an engine, each
one cold and one warm Add.

## The split (ms, median / worst of 10)

| | the plant's transaction | its 22 reads | its 61 writes | commit | address pushed after it |
|---|---|---|---|---|---|
| Chromium, cold | 4 / 24 | 2 / 3 | 2 / 22 | 0 / 0 | 28 / 30 |
| Chromium, warm | 16 / 18 | 13 / 16 | 2 / 3 | 0 / 0 | 7 / 8 |
| WebKit, cold | 1290 / 1298 | 336 / 339 | 938 / 945 | 15 / 16 | 8 / 9 |
| WebKit, warm | 1289 / 1327 | 333 / 344 | 939 / 968 | 15 / 17 | 6 / 7 |
| phone-WebKit, cold | 1292 / 1297 | 337 / 339 | 941 / 944 | 15 / 16 | 8 / 9 |
| phone-WebKit, warm | 1282 / 1327 | 335 / 342 | 936 / 967 | 16 / 17 | 6 / 8 |

The transaction holds the same 83 requests in every engine, cold or warm. `appendChangesClaiming` calls `storeIn`
with `strict` false, for a plant of 20 changes:
- reads: `get meta` twice (the replace-pending mark and the number ledger), then `get changes` 20 times, each awaited
  before the next (a change already stored under the stamp?);
- writes, issued together: `put changes` 20, `put outbox` 20, `add order` 20, `put meta` 1 (the ledger).

In WebKit each request is answered about 15 ms after the one before it. The 22 reads take 15 ms each, in a row: 0.34 s.
The 61 writes are issued at once and answered one by one: the 20 order rows at 160 ms on average, the changes at 468, the
outbox at 775, the ledger last at 936. In Chromium every request takes about 1 ms or less.

Cold and warm do not differ. The cold Add has one more transaction before it, the taxon (7 requests, about 115 ms in
WebKit). The database's opening is not in either, since it opens when the form loads.

The engine's own pace, with no app code (median):

| | a 1 ms timer | a read awaited one by one | a put, 60 at once |
|---|---|---|---|
| Chromium | 3.7 | 0.1 | 0.0 |
| WebKit, phone-WebKit | 15.2 | 15.4 | 15.4 |

## Does a grower wait on it?

Yes, as a visitor here waits: the plant's address is pushed 6 to 9 ms after the transaction completes, in every engine.
The form awaits the write before it opens the plant's page (so the page never shows a plant that is not stored). So in
this WebKit every Add costs about 1.3 s before the plant's page, and the first one about 0.1 s more for the taxon.

## Where the 15 ms comes from

From the engine on this PC, not from the app. A bare read on a scratch database takes 15.4 ms in Playwright's WebKit on
Windows, the same as a 1 ms timer (15.2 ms), which is the Windows clock's tick (round 231 measured Node's timers at 15.5 ms
here). The WebKit build answers each IndexedDB request on a turn of its run loop that waits for the tick. Chromium answers
the same in 0.1 ms. The app's 83 requests cost 83 ticks.

A real iPhone's Safari was not measured: there is no device here. Its IndexedDB is the same engine's, but not on Windows'
clock. A request there costs well under a millisecond to a few ms, so the same 83 requests are tens of ms, near what
Chromium shows. That is an inference, not a measurement. A grower on an iPhone most likely does not wait 1.3 s. A grower on
a slow phone with a large collection pays the 22 reads in a row more than the writes, since each waits for the last.

## Is a fix worth it?

Not for a grower's sake on this evidence: the time is this WebKit's per-request tick, and Chromium's 4 to 16 ms is the
better guide to a real device. In the tests it costs about 1.3 s an Add in WebKit, inside round 229's 10 s wait.

Two changes would cut requests. Each is small, and each is the coordinator's call:

1. **The reads (22 to 2):** a plant's changes are minted on this device in this same transaction, so a stamp already
   stored would be a bug. `storeIn`'s `strict` mode exists for that (round twelve, 4): it skips the 20 `get changes` and
   `add`s the changes, so a duplicate fails the transaction loudly instead of being read first. `appendChangesClaiming`
   passes `strict` false. Passing true would save about 0.33 s an Add in this WebKit and the 20 waits in a row on any
   device, and nothing else changes.
   - Budgets: none (no bundle, no layout).
   - Flows: every write that mints a number. All go through `collection.claimNow`: Add and Add another, the import
     (`addAccessions` with each plant's fields; batches past 64 changes read a range instead today), and sowings.
   - Specs: a unit test that the claiming write makes no `get changes` and refuses a stamp already stored; the Add specs
     in five engines (r229's 39 files and r85k).
2. **The writes (61):** fewer requests per change, for instance one outbox row and one order row per batch instead of
   per change. That changes the outbox's and the order's shape, which sync, the catch-up between tabs, backups and
   restores all read. It is a larger round, and on this evidence it buys a real device little. Not recommended now.

Recommended: 1, as a short round if the coordinator wants the waits in a row gone; 2 not.

## Runs

- Shake-out (Chromium and WebKit, one run, the build of 6d66ec3): the same split.
- The figures above: merge8's build, 30 runs, every Add passed.
- The probe's three writes to its own scratch database carry r67h's `raw-ok:` mark (they never touch the vault).
- svelte-check 0 errors; the whole unit suite 7,641 passed, 12 skipped (with round 237's change beside it in the tree).
- Not pushed.
