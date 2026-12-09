# Round 243: flowering by month, north and south of the equator counted apart (8 December 2026)

The second review's flowering by hemisphere (REVIEW 69), left by round 178 for the owner's word and given on 8 December
2026 ("Ok great"; the download under his account when he is back). Hydrangea macrophylla, native to Japan, drew its
tallest flowering month in January, 47 observations: the page counted iNaturalist's research-grade observations
annotated flowers by calendar month over the whole world, so Australia's and New Zealand's summer flowering summed with
Japan's. The page said so ("Calendar months, as each plant was observed; not moved to your hemisphere"), but the chart
still drew two seasons as one.

## The decision

- **Counted apart, never moved.** The download groups each row by the side of the equator the plant was recorded on
  (a latitude below 0 south, 0 or more north, none without one). Moving the south's months by six would be a guess at a
  season (rule 3): a southern January is not a northern July in every climate. Each side keeps its calendar.
- **One side drawn at a time.** Where both sides hold observations, a switch shows the other: the reader's side first
  where the site knows it (the same reader latitude the climate chart's "Show in my months" reads); else the side the
  page's habitat climate is read on, so the chart opens on the season the climate describes; else the side with more,
  north on a tie. A side with no observations is not drawn first: an empty chart says nothing. (Changed after the
  download came in: Hydrangea macrophylla holds 153 south and 125 north, so by count alone the Japanese plant opened on
  Australia's season.)
- **One side only:** no switch; a line says all those with a latitude were seen on that side.
- **Few records per side.** Each side is marked "from few records" on its own count (under 12: the months in a sentence).
- **No latitude:** in the total only, and the caption counts them.
- **The DOI.** The new download is a new citation; each page names it once filled, and the November download's DOI
  stays in this record and the pages' history.

## What changed

- `src/lib/dossier/flowering-gbif.ts`: `FLOWERING_SQL` adds `CASE WHEN decimallatitude < 0 THEN 'S' WHEN
  decimallatitude >= 0 THEN 'N' END AS hemisphere` to its columns and its grouping (GBIF's validation accepted it on
  8 December 2026, HTTP 201; no account needed to validate). The parser keeps each row's side where the download has the
  column and counts each side's observations; `countUnder` gives `north` and `south` beside the whole; the fill writes
  them and its line says each side's count and how many pages hold any south. A download without the column (November's)
  is read as before.
- `src/lib/dossier/schema.ts`: `FloweringGbif` takes `north` and `south`, optional (absent on pages counted before).
- `src/lib/ui/ref/links-words.ts`: `floweringSides` (the side drawn first and why), the words for the switch, the one-side
  line and the caption.
- `src/lib/ui/ref/Flowering.svelte`: the switch (two buttons, pressed state, 44 px on a touch screen), the side's chart
  (`data-side`), the few rule per side; the species page passes the reader's latitude.
- `scripts/corpus-plan-r92-monthly.txt`: the refresh stops on a download with no side (one asked on code before this
  round's).
- /about/how (`#flowering-sides`) and /changes.

Until the fill, every page reads as before: the code draws the sides only where a page holds them.

## The owner's step and the corpus step

1. The owner, in his own PowerShell (his GBIF account, as for round 92's download), from the project folder:
   `$env:GBIF_USER='…'; $env:GBIF_PASSWORD='…'; $env:GBIF_EMAIL='…'; npx tsx scripts/bulk-fetch.ts gbif-flowering --wait`.
   It writes bulk/request-flowering.json, has GBIF validate the query, asks for the download, waits, and writes
   bulk/flowering.zip and bulk/flowering-download.json (November's took 7 minutes).
2. Then, between daily runs: `node scripts\corpus-step.mjs --plan scripts\corpus-plan-r92-monthly.txt` (the fill, its
   review, the index, the upload, the live check).

## Tests

- r243a (new): the query's side column and grouping; the parser's sides, a row with no latitude in the whole alone; a
  November download read as before; the fill writes the sides, valid by the schema, and says them; a page counted
  before the sides written again, the same passed by; the side drawn first (yours, else more, north on a tie); few per
  side; as served (both sides, a southern reader, one side, a few side); the switch pressed in Chromium. FAILED on
  c33ad10 (no side asked, kept or drawn).
- r92a 1: the query as it now is. r92a 5: the monthly refresh passes on a sided download and stops on one without.

## Gate a (8 December 2026)

Two tests failed and passed on their retry, so the strict run failed; neither is the round's change:

- **r64f 7 in WebKit, a second sighting** (round 242's gate a the first): the first service worker still "installing"
  65 s after the page asked for it, its retry 2.4 s. Round 242 laid it on the dandelion's build reading the 62 GB download
  from the same disk; this time nothing else read the disk. The install (`src/service-worker.ts`) waited on each of its
  two hundred files with no limit, so one request that never answered held it open, and a visitor on a poor connection
  out of offline use until a later visit. The guard: each file is let go after 30 s and said, as a file that failed
  always was, and the next install asks it again (`precacheAll`, src/lib/core/sw-keep.ts). r243b (new; FAILED on
  c33ad10): a request that never answers is let go at the limit and the others are kept; an error is said and not kept;
  a late answer within the limit is kept.
- **r214b 11 in phone-webkit, a first sighting**: a catalogue letter followed before the page started, W not under the
  bar within 10 s once the rows before it came in; its retry 1.9 s. The poll said no figures, so the test now says where
  W, the bar's foot and the scroll were last; a second sighting is read from them.

Both in docs/GATE-FAILURES.md.

## Gate b (8 December 2026)

The unit tests failed before the browser suite: r60-review-server's "/48" test found 160 requests stopped where one rate
window stops 176. The server counts in windows of the clock (ten minutes, `Math.floor(now / windowMs)`), and the test
walked its 200 requests on the real clock across 17:40:00 UTC, so 24 went through in each of two windows. Not the
server: the test. The same walk on the real clock stood in four more files (r213e, r61h, r82o, sync-hardening;
server-r60 holds its clock already), so the guard is for all of them: each such test starts one second into a window,
the clock running on from there, and the real clock back when it ends (`atWindowStart`,
tests/unit/helpers/window-start.ts). r243c (new): begun 100 ms before a boundary, the walk stays in one window and
stops 176; the clock runs; the real clock is back after.

## Gates c and d (8 December 2026)

- Gate c: 3,667 passed; r189b 4 and r67p P6 in WebKit passed only on their retry, first sightings. Gates a and c ran
  beside my own svelte-check, unit runs and component screenshots in the same tree; gate d ran with nothing beside it.
- Gate d: 3,643 passed; six Firefox tests timed out on both tries (r77c, r82u 2, r84e 6, r84u P4 and A13, r87c 7), each
  a page whose load waited on the internet. The fixture's photographs are made-up addresses on the real hosts; r77c's
  trace showed nine asked of img.cultifolio.com by the page with scripts off and one never answered in Firefox, though
  curl had it in 0.1 s. Alone, four of the six failed in one run and none in the next. The guard: Firefox's tests ask
  nothing of the internet, every address but the test server's refused at once (`OFFLINE_FIREFOX`,
  playwright.config.ts); the six then passed 18 of 18. r243b (new): a species page whose photographs are on the real
  hosts loads with scripts off within 15 s in Firefox; with the guard taken off it failed.
- The nightly removed and r173a fixed (the owner's question of 8 December): see the commit d81d0b9.
- Gate e (stopped 30 minutes in, when it could no longer pass): r86f U3 1b in Chromium's phone passed only on its retry,
  /?view=mine drawn whole and its load never fired: the same cause in a second engine. The guard now covers every engine:
  each browser's proxy is a stand-in (scripts/dev/no-internet.mjs, started as the run's third server and awaited by its
  answer like the others) that answers every outside address with 502 at once. A closed port was tried first and failed
  r243b in WebKit: on Windows each refused connection took 2 s, one after another (the species page with scripts off,
  18.5 s); with the stand-in, 0.67 s. r243b (renamed r243b-offline) runs in every engine; r63h holds the third server.
  The failed specs (r86f, r77c, r82u, r84e, r84u, r87c), r82o-csp, r64f and r243b: 212 passed in five engines, first try.
- Gate f stopped at its unit tests: r214a 3 (no spec reads a page before it has started) found r243b's second test's
  goto unmarked. Its fetch asks nothing of the page, only of the browser's network: marked "before the start, on
  purpose". The whole unit suite, 7,947 passed.
- Gate g: 3,905 passed first time in every engine (the guard against the internet held: none of gate d's or e's
  failures came back); r64f 7 in WebKit passed only on its retry, the first worker still "installing" at 65 s with each
  file held to 30 s, a third sighting. The whole install now ends at 40 s with what it has (`PRECACHE_ALL_MS`), whether
  or not WebKit's worker honours an abort or a cache write returns; the files still open are fetched and kept when asked,
  as any file not cached at install. r243b-precache-limit's two new tests FAILED on 95417826; the unit suite 7,949
  passed; svelte-check 0 errors; r64f 7 four of four in WebKit.
- Gate h stopped after its first pass (the round's specs and the budgets, 217 passed): r80u offline 3 in WebKit passed
  only on its retry, the tab bar's Today not reached offline within 10 s; its trace shows no file the install left out,
  and alone it passed 8 of 8 in both WebKit projects. A first sighting, logged; the gate run again.
- Gate i (9 December 2026, on 2843e55b): every test passed first time in every engine (7,949 unit tests; 3,906 in the
  browsers: the first pass 218, the rest 3,688; 2.1 h); "the deploy may go ahead".

## Deploy (9 December 2026)

main fast-forwarded to 2843e55b and pushed (c33ad10e..2843e55b); `node scripts/deploy.mjs` (the project's stamp was an
older one, so svelte-check and the unit tests ran again first): 123 files uploaded, version d497c8cb, live check 26 of 26.
The flowering fill (scripts/corpus-plan-r92-monthly.txt) started at 03:20 UTC on the owner's download of 8 December.

## The flowering fill (9 December 2026, scripts/corpus-plan-r92-monthly.txt)

- The fill read the owner's download 0008528-261203113834103 (GBIF.org, 2026-12-08, doi 10.15468/dl.s6n4uf): 716,469
  rows, 571,802 taken, 6,445,272 observations annotated flowers; by the side of the equator 5,336,170 north, 1,099,709
  south, 9,393 with no latitude; 17,555 pages counted with some south. 64,372 pages read: 40,264 counted, 22,994 with
  none annotated flowers, 1,114 with no GBIF key.
- The review stopped on one check, K <= 1,000, written when the reference held 48,375 pages (264 then). The 15,997
  species the daily runs have added since hold 851 with no GBIF key in scripts/species-added.txt itself: 264 + 851 = 1,115,
  less the dandelion the hand list keys, 1,114. Every other check held; passed with --go-on.
- Hydrangea macrophylla on disk: north 4 4 1 4 4 17 34 30 12 5 6 4, south 43 20 17 14 9 5 3 2 2 3 3 32.
- The index (corpus c2ebc2643e4733c1, 64,372 species). The upload stopped on its guard (the index newer than the last
  photograph copy); `img-copy.ts --asked-once` found nothing new (28 not answered at their source, asked again by the next
  run); the upload then went whole (154,594 files matching, 0 differences), the live check 26 of 26.
- Live: Hydrangea macrophylla's chart opens on North, "Shown first: north of the equator, where its habitat climate is
  read.", North 125 and South 153, the switch showing December and January's peak in the south; the DOI s6n4uf.

