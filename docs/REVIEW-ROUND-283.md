# Round 283: `--fill ecoregions`, round 277's tally on the pages on disk

The coordinator's question of 15 December: putting round 277 live meant "rebuild the pages", and a build of every page
(71,372) takes days at the daily run's pace. Is there a path that is cheaper and just as true?

## What a page gains

One key, `climate.ecoregions` (`by`, `outside`, `ice` where there are any, `map`), on a page whose climate is `ok` and
read from cells. Nothing else changes. In `src/lib/climate/provider.ts` the tally is taken last, from the same cells the
envelope reads, after the months, the typical cell, the extremes and the hemispheres are settled, so the grid cannot move
any of them. A climate of areas (`coarse`) and one that is `none` take no tally. Round 277 draws no line and no facts row
without a tally, so round 277 live with no page filled shows a reader nothing new.

On the corpus of 15 December (read at 00:05 UTC on 16 December, 71,372 pages): **53,178 pages hold an ok climate read
from cells**, 404 one of areas, 16,305 none, and 1,487 one pending or refused. None holds a tally yet.

## Why a fill cannot read the page alone

The tally needs the list of cells the climate rests on, and a dossier keeps how many (`climate.cells`), the typical
`cell` and the cells at the edge, not the list. The list cannot be made again from the stored points either: the climate
reads restricted records too, whose positions are not stored; which records were placed to within 10 km is not stored;
and a cell at sea and the smaller side of the equator are dropped by the grid's reading, not by anything stored.

## The fill (src/lib/dossier/ecoregion-fill.ts; scripts/build-dossiers.ts)

`npm run dossier -- --fill ecoregions --offline --bulk bulk --grid climate [--keys <file>]`

- **The derivation is the dry run's.** `--fill ecoregions` sets the dry run's flag, so the fill derives each page of the
  index (or of `--keys`) exactly as `--dry-run` does: offline, from the download and Kew's files, the climate grid and
  the POWER cache, with the closed fetcher of round 279 (nothing sent, no cache or kept answer written). It refuses
  `--offline-ask`, `--walk`, `--upload`, a run with no `--grid`, and one with no ecoregion grid beside the download
  (`bulk/ecoregions/`, or `--ecoregions <dir>`). The dry run's own range audit and lists are not made.
- **Match or write nothing** (`ecoregionFillOf`). The page on disk, read again just before it is written, takes the derived
  tally only where the derived climate has the page's cells, records and typical cell. Then the cells tallied are the ones
  the page was built on. Otherwise the page is left as it is, counted by why: no ok climate, of areas, no tally derived
  (not read, of areas, or carried from the page because the climate was not read offline), cells differ, records differ,
  typical cell differs. A page left shows no line.
- **Only the key.** The tally goes where a build puts it (before `src`), so a later build of the page writes the same
  bytes; nothing else on the page is touched, not `changed` (the index stamps that, as for any fill).
- **A second run writes nothing**: a page holding the derived tally is "unchanged".
- **No index.** As for any fill: `--index` after, then the upload.
- The tally does not rest on POWER: a typical cell whose POWER series is not cached leaves the climate's extremes unread
  in the derivation but its cells, records and typical cell as they are, so the page still takes its tally.

The fill's last line, for example: `--fill ecoregions (RESOLVE Ecoregions 2017, CC BY 4.0; read 2026-12-15): 53,178 pages
read, … written with their tally, 0 already holding it; left as they are: …`.

## Time

- **A full build of every page**: days at the daily run's pace (the coordinator's figure; not measured here).
- **This fill**: about an hour for the download pass and about 50 minutes for the pages, from the trial below.

## The 1,000-page trial (16 December, 00:23 to 01:17 UTC)

On copies of 1,006 pages (every 71st file of the corpus, an even spread over the keys) in this worktree, never the corpus:
`npm run dossier -- --fill ecoregions --offline --bulk <project>/bulk --grid <project>/climate --ecoregions
<project>/bulk/ux4/eco-coast --keys <the 1,006>`, the project's download, climate grid and round 277's coast-aware
ecoregion grid read in place (the dry run writes none of them).

- **The download pass: 53 minutes** (3,197 s to the first page): 146 million rows of the 62 GB occurrence.zip streamed,
  717 species kept, 542,647 records. The stream is the whole file whatever the pages asked, so a run over every page
  takes about as long, if the records it keeps fit the heap (8 GB, `npm run dossier`'s); that is not measured here, and
  if they do not, the pages go in parts, each part one more pass.
- **The pages: 43 seconds for 1,006** (8 at once), about 0.04 s a page; every page of the corpus would take about 50
  minutes at that pace.
- **What it wrote**: 514 pages written with their tally (51%), 0 already holding one; left as they are: 276 with no
  climate (27%), 4 of areas, 212 not derived (21%), and **0 with other cells, other records or another typical cell**.
  Of the 726 pages with an ok climate read from cells, 514 (71%) took a tally.
- **The 212 not derived** are pages whose records the download leaves to GBIF's search API with no kept answer: the run
  counted 320 such species "not read offline" and sent nothing, and each of the twenty it named that is in the sample is
  a page left "not derived" (or with no climate). Their climate was carried from the page, so no tally was derived. They
  would take one only after a pass that asks GBIF and keeps the answers (`--offline-ask=gbif` in a build that writes),
  which the fill itself never does.
- **Nothing else changed**: each of the 514 pages differs from its copy only by `climate.ecoregions`; the other 492 are
  byte for byte the same.

Over the corpus, at the trial's shares: about 37,600 of the 53,178 pages with an ok climate read from cells would take a
tally, and the run would take the download pass (about an hour, or one a part) plus about 50 minutes, then the index and
the upload of the pages written.

## The coordinator's decisions of 16 December

1. **Memory.** The full run goes through corpus-step (22 GB heap). The kept records are not JS objects: `OccIndex`
   packs each row in 80 bytes (src/lib/dossier/bulk.ts, `Rows`) in array buffers that grow by half, outside the JS heap.
   Scaled from the trial (542,647 records for 717 species, a 1-in-71 sample of the pages): about 38.5 million rows for
   about 51,000 species, 3.1 GB packed and up to 4.6 GB with the buffers' growth room; the media sample's maps and the
   string tables add a few hundred MB, and the heap holds Kew's names, the index and the shapes as any build does. So one
   part, well inside the PC's 32 GB; the 22 GB heap limit does not bound the buffers. Not measured over the corpus: the
   plan says to stop and run in two parts by `--keys` if the process nears the PC's memory.
2. **When.** After the daily run's upload on 16 December (about 12:00 UTC), once 283 is merged; beside the UX-5
   sessions' coding, never beside a PC gate.
3. **The pages not derived** (records the download leaves to GBIF's API, none kept) are left with no tally, and no GBIF
   pass is made for them. Such a page makes no ecoregion claim: round 277's page draws no line and no row for a missing
   tally and says nothing in their place, never "none" (r283b 1, on the fixture Copiapoa cinerea, an ok climate read from
   cells with no tally, held to that by r283a 6). /about/how now says so: "A page whose records were not read against the
   map says nothing of ecoregions: no line, no row, never "none"." (r283b 2).
4. **The grid.** The plan's first step, by hand: the old centre-only grid kept in `bulk/ecoregions-2026-12-14/`, then
   round 277's coast-aware grid copied into `bulk/ecoregions/`, its hash checked against its json.

The plan: `corpus-plan-r283-ecoregions.txt` in the coordinator's notes folder, outside the repo.

## For the coordinator: putting it live

1. The coast-aware grid in the bulk folder. `bulk/ecoregions/` holds the centre-only grid of 14 December; round 277's grid
   is `bulk/ux4/eco-coast/` (15 December, 05:25): copy its two files into `bulk/ecoregions/`, or pass `--ecoregions
   bulk/ux4/eco-coast`. To make it again: `npx tsx scripts/ecoregion-grid.ts <the map's folder> bulk/ecoregions` (the map's
   Ecoregions2017.shp and .dbf; round 277's record), giving `bulk/ecoregions/ecoregions-005.u16` and `ecoregions-005.json`.
2. `npm run dossier -- --fill ecoregions --offline --bulk bulk --grid climate`, under the corpus lock (it takes it).
3. `--index`, then the upload, as for any fill.

## Tests

- tests/unit/r283a-ecoregion-fill.test.ts: a match writes the tally and nothing else, in a build's key order (1); each
  mismatch writes nothing and says why (2); a second run writes nothing, an older tally is written again (3); the counts
  and the line (4); with a POWER cell not cached and the closed fetcher the climate is the page's and the tally is
  written, and the builder refuses `--offline-ask` and a run with no grid, writing nothing (5). On round-281 (44154b11):
  FAILED (no ecoregion-fill.ts; `--fill ecoregions` was an unknown fill).
- The fill is the dry run's derivation, whose closed fetcher r279a and r86r prove sends nothing.
- tests/unit/r283a 6: the fixture Copiapoa cinerea has an ok climate read from cells and no tally.
- tests/e2e/r283b-no-tally.spec.ts: that page makes no ecoregion claim anywhere in its main content (no line, no row, no
  "ecoregion", "biome" or "RESOLVE"); /about/how says a page may have none. On round-281 (44154b11): 1 passed (277's page
  already drew nothing) and must keep passing; 2 FAILED (no such sentence).

## The gate finding of 16 December: a focused link left under a section's heading

GitHub's gate on 18940c96 was not a pass, for two reasons the fill did not cause.

- **The phone shard, 1 of 2**, failed at "A tar that reads zips" (`apt-get` and libarchive-tools on the runner), before
  any of the checkout's code ran: the runner's package mirror. Nothing to fix in the code; the next push runs it again.
- **smoke-3:1889, round fifty-nine (WCAG 2.4.11), WebKit**, failed once and passed on its retry: Shift+Tab from the foot
  of Copiapoa cinerea reached the chromosome count's reference link in Names & registers, `A "Example & Sample 1999"`,
  and left it under that section's sticky heading (`H2.sec`). 60 repeats on the PC's WebKit passed (20 alone, 40 at
  eight workers).

The cause is in keepFocusClear (src/lib/ui/focus.ts, round 59), not the page's styles. One frame after a control takes
focus by keyboard it measures what covers the top of the screen and scrolls the control clear of it by 8 px; it measured
once, before its own scroll. For a control off the screen above, in a section that has ended above the screen, nothing
of that section is stuck when it measures: the top bar alone, 52 px at 390, so the link was brought to 60 px. That scroll
brings the section back under the bar, its heading sticks at 52 to 100 px, and the link is under it. Every engine scrolls
an off-screen control in itself when it is focused, before that frame, and then the measure is right; a WebKit that had
not done so in time (a loaded runner) showed the fault, hence once on GitHub and never on the PC.

The fix: the measure is taken again after each scroll, three times at most, until nothing new covers the control.

The coordinator's first suggestion, a scroll padding that counts the sticky heading, was tried first and set aside:
`html:has(details.sfold[open] > summary)` with a `--sfold-h` token both rules read. A test built on it (a glossary word,
whose `all: unset` drops `:focus`'s scroll margin, placed under the heading at 80 px) passed on 18940c96 in every
engine, because keepFocusClear already moves such a control; the padding did not touch the gate's path, and a heading
wraps to 72 px at 320 in Chromium's fonts, so the token would need a width rule of its own. Nothing of it is in the round.

- tests/e2e/r283c-sticky-focus.spec.ts: the link in Names & registers, with the section ended 40 px above the screen,
  focused by keyboard without the engine's own scroll (`preventScroll`, as the late engine) ends clear of every bar and
  heading and 8 px below its section's heading, at 390. On 18940c96: FAILED in every engine
  (`A "Example & Sample 1999" at 60 px under H2.sec s1rxf2dx`, the gate's own words).
- docs/GATE-FAILURES.md has both rows.
- Run before the push: r283c, r62a and smoke-3 whole in Chromium, Firefox and WebKit, no retries (256 passed, 1
  skipped); r283c 20 times in WebKit at two workers (20 passed); r208b and r80u, the size specs, in Chromium and WebKit;
  svelte-check (0 errors); the unit suite (8,324 passed).
- Seen beside it, not this round's: r208b 8 (a letter's heading with and without JavaScript, 1280 px) fails about one
  run in ten at four workers in Chromium, always by 22.39 px, on 18940c96's focus.ts as on this one (3 of 20 and 2 of
  20); it passed alone and in GitHub's gate. Left to the front page's owner.
