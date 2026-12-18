# Round 321: r80u offline 2's ceiling, reset with its margin

17 December 2026, the coordinator's order of the night (D102, D105): its own round, first and alone, before rounds
309 and 311. The test file and this record only; the app is not changed.

## Why

r80u offline 2 counts the files a phone's offline install asks of the server, and holds them under a ceiling.
Round 208 set it at 272: WebKit's 262 with its wander of ten. Main has since spent that margin. Rounds 309 and 311
went over it: their gate on GitHub (9346ae5b, phone-webkit 2/2) asked 273 files (332 requests) on its try and its
retry, and nothing else in that shard failed.

## What the install's list holds

offlineBuild (scripts/offline-files.mjs) on two builds made tonight under the lease. Files were matched by what
they hold (the Vite manifest's source or chunk name), as a chunk's file name is its hash alone:

- main at 716eed64: 259 build files;
- main with 309 and 311 (7c0edfa5, 55813294): 262. Added: five chunks, all from the front page's, Compare's or a
  list page's own code: front-pair, six-props, source-line, read-day and reader-lat. Gone: two, folded into
  others (arch, dedupe). The shared stylesheet kept its content (same hash) under the new chunk's name.

None of the added files is one of the kinds the test forbids (the share image, the large icons, a region's map,
a WOFF fallback, the browse or about pages' components).

## What WebKit asks, and why it wanders

Read file by file: a probe printed each run's list and was then taken out, never committed. Five runs in
phone-webkit and five in phone, on main's build:

- **Outside the list:** the same 17 files every run. These are the 12 pages the install keeps (/, /plants,
  /plants/new, /places, /propagation, /propagation/new, /labels, /backup, /sync, /today, /settings, /offline),
  the manifest, the favicon, the 192 px icon and the two coastlines. The coordinator asked
  whether the extra ~12 over the list is steady. It is, as a maximum: 17 outside the list, less the 5 below.
- **Never asked:** 5 of the list in every run, all latin-ext faces.
- **The wander:** 0 to 12 more of the list are not asked, when the page loaded them before the count began
  (the layout's entry, start and app scripts, its stylesheet, the latin faces).

So, on a warm page cache, WebKit asks at most the list plus 12, and fewer in a run whose page loaded more first (corrected below). Repeats, which the
test does not count, held at 53 to 56 a run.

| build | engine | runs | files asked | requests |
|---|---|---|---|---|
| main 716eed64 | webkit | 3 | 258, 265, 271 | 311 to 327 |
| main 716eed64 | phone-webkit | 3, then 5 | 258, 265, 271; 259, 265, 265, 265, 271 | 311 to 327 |
| main 716eed64 | phone (Chromium) | 3, then 5 | 69 to 170 | the same (no repeats) |
| main + 309 + 311 | webkit | 4 | 268, 268, 268, 274 | 327 to 333 |
| main + 309 + 311 | phone-webkit | 4 | 268, 268, 273, 274 (failed at 273 and 274) | 327 to 333 |

Main's 271 is 259 + 12, and the tip's 274 is 262 + 12: the bound, met.

## The ceiling

285: the tip's 274 with round 208's margin of ten restored (`toBeLessThan(285)`). The reason is in the test's
comment, after round 208's.

## Checks

r80u offline in Chromium, phone, Firefox, WebKit and phone-WebKit, and the budget specs (BUDGET_SPECS,
scripts/predeploy-order.mjs) in WebKit beside the other engines, on this branch, before its push.

## Correction (18 December 2026, with rounds 309 and 311's push)

"At most the list plus 12" held only on a warm page cache. Every run above lasted under 60 s from the test server's
start, and the server's readiness check renders /, so the Worker's page cache for / (60 s, hooks.server.ts) stayed
warm. The mapped-rock session's pre-push run (main and three commits adding no client file, 04:20 UTC) met it lapsed:
r80u offline 2 asked 274 files in phone-webkit, three of them species files after /offline and /.

The install's fetch of / then renders the front page afresh, and its server reads the corpus at its request's origin,
which in this test is the counting proxy. Five more files were counted: /s/v3/manifest.json, /s/v3/index.json and the
lead's and the pair's species files (k2664164, k339841, k2735933). A probe that waited 61 s before the install, two
runs each in phone-webkit: main 270 files, the tip 279 and 273.

Those reads are not the install's. Each carries `cf-worker` (workerd sets it on a Worker's subrequests) and no user
agent; every request of the page and its worker carries the browser's user agent and no `cf-worker`. Round 309's push
counts only the browser's: tests/e2e/helpers/cut.ts notes whether each request was the server's own (`heard`), and
r80u offline 2 leaves those out.

Counted that way, the tip in phone-webkit is 268 and 274 warm, and 274 and 268 with / lapsed. Main is 265 with / lapsed
and 258 to 271 warm (above). The blind check: main built with one more file in the install's list
(/apple-touch-icon.png) counted it in both runs (265 and 266), with no corpus file among them.

So the ceiling stays 285: the most on the tip is 274 cold or warm, 11 under the ceiling, and main's most is 271.
