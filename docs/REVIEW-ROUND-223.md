# Round 223: Add does not wait on the network for the next page

A fault met in merge6's whole gate (rounds 217 and 219 with track B's 206 and 208, 6 December 2026), fixed on track A
on 93e0645 at the coordinator's request.

## What was found

In Chromium, four tests pressed Add and found the page still on `/plants/new` after 5 s: r119b 3, r116b 3, r138b 1 (on
its retry too) and r119b 4. Each page's snapshot showed the same state: the plant written, its toast saying "Added as
2026-0001", and the form on "Adding…". The save had ended and was waiting on `goto` to the plant's page, and that
`goto` was waiting for the page's code, which the form asked for only after the press, of a server busy with the rest
of the suite. r119b 4's retry got past Add and then found the toast empty where "removed; its number stays reserved"
was expected. That line lasts 2.4 s and was raised as the way to My plants began, so its time ran out while My plants'
code was fetched.

It is a grower's fault, not only a test's. A grower who opens the add form and loses the signal before pressing Add
gets the plant written and the form stuck. Then, as the code cannot be fetched, the browser's error page.

How often a grower meets it: once the service worker is installed and in control, it holds this code. Its install
caches the build files of every route under `src/routes/plants/` and everything they import (`scripts/offline-files.mjs`,
`OFFLINE_ROUTE`), so a plant's page and My plants open from the cache. The worker installs at once on a page of the
collection, and its activation claims the open tabs. So the fault is met:

- on the first visit to the collection, before that worker has installed and taken control;
- in a tab left out of the claim;
- where the browser runs no service worker (one that blocks them, or a private window that keeps none);
- on a slow or busy connection, where the wait is long rather than endless, as in the gate.

The fix makes all of these the same as the controlled case.

The coordinator's first reading was round 219's `formReady` (Add waits for the form to read the collection and the
address's name) meeting round 208's store arriving after first paint. The snapshots say otherwise: in all four, the
press had been taken and the plant written.

## What was done

- `src/routes/plants/new/+page.svelte`: as the form mounts, it fetches the code of the pages an Add goes on to: a
  plant's page (or its report page, for "then=report") and My plants. It uses `preloadCode`, not awaited, so Add waits
  for nothing new. A press after that finds the code there, with or without the network.
- No /changes entry beyond this record: the change is to timing, and a reader sees the page they already expected.

## Tests

- `tests/e2e/r223b-add-next-page.spec.ts` (1, Chromium and phone): the form opened, the connection then lost. Add
  opens the plant's page with "Added as", and its Undo opens My plants with "removed; its number stays reserved". On
  93e0645, in a worktree made for it, Chromium, no retry: FAILED (the press led to `chrome-error://chromewebdata/`).

## Runs

- r223b on track-a with the fix, Chromium and phone, no retry: 2 of 2.
- The race did not reproduce on merge6's tree without the fix at 2 or 5 workers (r119b, r116b, r138b 1, r145b 1 and
  r219b, 10 times each: 120 of 120, then 100 of 100): it needs the whole gate's load. r223b reproduces its cause
  directly.
