# Round 227: the owner's answers of 6 December 2026, and each test run's own temporary folder

The coordinator's round, on merge7 (main at 6b516c2, live as version 8bfbf97f), 6 December 2026. Odd rounds are track
A's; this number was taken by the coordinator, and track A's next round is 229.

## Plan (rule a of 6 December)

- Budgets it can move: none of the bundle, offline, shift or first-screen budgets (a sentence on /about/data, a line on
  /changes, a constant in reference.ts, the unit tests' setup).
- Flows: reading /about/data and /changes; running the unit tests.
- Specs: r87p-pages (the derived dataset's link, citation and counts). Unit: r217a, r87p-data, r196a, r227t.

## What was done

1. **Each unit run's own temporary folder** (807cfb8). The PC's disk stood at 3 GB free: 73 test files make folders
   under os.tmpdir() and 20 remove them, and the runs since 27 November had left 46,969 folders, about 37 GB, in %TEMP%.
   On the owner's word the old folders were deleted (with the finished worktrees merge3 and merge4, their links into the
   corpus and node_modules removed first and the targets checked intact): 3.1 GB free to 45 GB. tests/unit/helpers/
   run-temp.ts is vitest's global setup: it makes cultifolio-unit-<random>, points TEMP, TMP and TMPDIR at it before any
   worker starts, and removes it at the end without following a link.
2. **The derived figures' licence** (16c843a). The owner's answer to docs/DEPOSIT.md's question, given in the
   coordinating session's chat to the recommendation: CC BY-NC 4.0, recorded in docs/DEPOSIT-ANSWER.md with the
   constraint on a paid tier decided with it. /about/data says the export releases them so, and that nothing is
   deposited yet (rule 5).
3. **NOTICE and CITATION.cff:** kept as they are, by the owner's decision (option 1: the scripts MIT, what they import
   from src/ AGPL; the author "Cultifolio").
4. **The GBIF derived dataset registered again.** The list grew from about 48,000 species (14 November, 10.15468/
   dd.pmx97y) to 62,372. `npx tsx scripts/build-dossiers.ts --list-derived` over the pages as built on 6 December:
   2,999,104 in-range records that came through GBIF's search API, on 14,189 pages, from 4,377 datasets; 736 pages
   derived before round eighty-seven hold no count and are not in it, as the command says (rule 2). The owner
   registered it on gbif.org the same day: DOI 10.15468/dd.wewc53, read back from GBIF's API (4,377 datasets,
   registration date 2026-12-06, source URL https://cultifolio.com). /about/data links and cites it with its counts;
   /changes 227 says so.

## Tests

- r227t (unit, new): a test's tmpdir is the run's folder; leaving removes it and restores the variables; a junction
  inside is removed and its target kept. Checks 1 and 3 FAILED on 6b516c2 (no setup, no helper); 3 of 3.
- r217a 4: the page's new sentence and the answer file (FAILED on 580e750); 11 of 11.
- r87p-data, r196a, r87p-pages: the new DOI, citation and counts (they read the 14 November values before).
- The unit tests that read /changes, /about/data and the DOI: 69 of 69 after this record was written.
