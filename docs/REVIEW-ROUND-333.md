# Round 333: the footer's sources line, the data page's rows, and Kew's licence

18 December 2026. The reviewer's reply 39, part 2 (the footer), with the owner's yes. Read by the reviewer in reply 40
(the footer at 390 and 1,280 px, before and after, and every new phrase: "may board"), reply 41 (Kew's row) and reply
42 (Kew's licence). The licence is the owner's decision of 18 December 2026 (rule 4).

The branch stands on main 463f080c (the third train of 18 December, round 315 aboard); it was written on round 323
(327f4c55) and rebased. Its commits are this round's, DATA-1's commit for the lists' side (the list cards' rows, its own
message), and one over round 315 with DATA-1's six list files as DATA-1 settled them.

## What a reader sees

- **The footer**, on every page: "Sources: 22, each named with its version or the day read, and its licence, on
  [the data page](/about/data#licences). Each figure and photograph names its own." Then the line it had: "No account,
  no analytics. Your collection stays on this device", with ", and in a vault only your key opens" where sync is set
  up. The list of nineteen names is gone. At 390 px the line takes 3 lines where it took 8 (the footer 95.9 px
  shorter); at 1,280 px, 2 where it took 5 (57.6 px shorter). Pictures taken on 18 December at about 15:00 UTC
  (10:00 Eastern), in Chromium with Source Sans 3, given to the reviewer.
- **/about/data's Licences table** has one row for each source. Each gives a version, or says where the day read is.
  - ETOPO, NASA POWER and Natural Earth were one row; they are three, because a count called "Sources" counts sources.
  - New rows: OpenAlex; the Biodiversity Heritage Library ("a link only; the day each was asked is in the species
    file ("The page's data" on each species page)"); "National checklists, through GBIF" ("read when asked; no page
    shows one today").
  - Sources read live say "read live; each page says the day" (Wikidata; the photographs, from iNaturalist, GBIF and
    Wikimedia Commons; Wikipedia; NASA POWER; OpenAlex).
  - Natural Earth: "its provinces and minor islands version 5.1.1; its coastlines' version is not in the site's
    record, and the files were added to the site on 22 October 2026" (5.1.1 from docs/DEPLOY.md and the r80a script;
    the day from git, for land110.svg and land50.svg).
  - Kew's checklist: "World Checklist of Vascular Plants (WCVP), RBG Kew, version 16, extracted 4 June 2026", CC BY
    3.0 (below).
  - A list card's row is drawn from the card's own file (DATA-1's commit): "<source>, <version>; read <day>", or
    "...; not yet read onto the site" where no served read holds the card at its version.
- **/about/how**: the national checklists' row adds "No page shows one today."; Kew's row says CC BY 3.0.
- **Kew's licence is CC BY 3.0 wherever the site names it** (below), and /changes says so.

## What 22 counts

The rows of /about/data's Licences table: 22 written rows (`src/routes/about/data/licences.ts`), less 1 marked
`unused` (the national checklists), plus the list cards the table lists (`listTableCards`, DATA-1's rule: the cards
marked shown and sound, of the sets the site reads; today one, round 323's ultramafic map). `sourceCount()` in
`src/routes/about/data/source-count.ts` is the one rule.

The number is never typed. `npx tsx scripts/source-count.ts` writes `src/lib/ui/source-count.json` (`{"n":22}`), which
the footer reads, and r333a fails when the file and the rule differ, with: "src/lib/ui/source-count.json is stale: run
\`npx tsx scripts/source-count.ts\` and commit the file". **A row added to the table, or a card marked shown, without
running the script fails the push** (the pre-push hook runs the unit suite).

A JSON file written by a script, not a Vite `define`: the count needs `$dossier` imports that vite.config.ts cannot
make before the build, and a file in git can be read in review.

### Two cases the count does not follow

- **A card not yet read.** n counts a shown card whose read has not been uploaded (the reviewer's point 4, option a):
  its row says "not yet read onto the site", so the footer and the table agree. This round boards after round 323's
  first upload, so on the day it goes live the ultramafic row is read.
- **A put-back.** A put-back that deletes a read's pointer leaves the footer counting a source whose row then says "not
  yet read onto the site". The count is right (the row is there); the source is not on any page until the read is
  uploaded again.

## The national checklists

On 18 December at 12:50 UTC (07:50 Eastern) all 73,372 species files the site serves were read (`static\s\v3`, the
lock free, read only): none has a native range from a national checklist. Three pages would ask (Albuca longifolia,
Monsonia lheritieri, Ceropegia macrocarpa); each was re-derived offline, so GBIF was not asked. The owner's ruling: the
three are asked with the daily run of 23 December. Until a page shows one, the row is marked `unused`, says "read when
asked; no page shows one today", and is left out of n.

The mark is lifted by hand when a build first writes one. The check, after a build (the daily run of 23 December
first): read every species file in `static\s\v3` and count those whose `distribution.source` is not Kew's checklist,
or that hold `distribution.reported` (regions a national checklist lists, unverified). Where any does: delete
`unused: true` from the row, take "no page shows one today" out of the row and of /about/how, run
`npx tsx scripts/source-count.ts` (n becomes 23) and commit the three.

Every other source is used on some page (same reading): Wikipedia 35,748 pages; OpenAlex 31,625; BHL 15,007; ChromoDB
9,953; CITES 8,502; GBIF type specimens 15,206; NASA POWER 50,895; ETOPO 49,223; CHELSA 54,693; RESOLVE 39,178;
iNaturalist flowering 63,258; Kew's predictions 66,441; WFO 72,787; Wikidata 72,398; Commons, 73,338 photograph entries.

## Kew's licence (the owner's decision, 18 December)

The site said CC BY 4.0 for Kew's World Checklist of Vascular Plants. The file the site read says CC BY 3.0:

- **Where it was read.** README_WCVP.xlsx inside `bulk\wcvp.zip`, the zip the site's ranges and names are read from
  (byte for byte the copy in `bulk\`; its members dated 4 June 2026): "Licensed under
  http://creativecommons.org/licenses/by/3.0", "Version "16"", "Extracted: 04/06/2026". Read with Python's zipfile,
  isolated, on 18 December at about 15:00 UTC; nothing fetched.
- **Kew's page.** The owner opened powo.science.kew.org/about-wcvp in his own browser on 18 December 2026 at about
  15:14 UTC: no licence wording ("licen", one hit, inside a journal's address; "Creative", none; "CC BY", none).
- **GBIF's copy.** GBIF's record of its own copy of the checklist says CC BY 4.0. The site did not read that copy, so
  it does not change the row; the site's "4.0" may have come from it.
- **The DOI** in the README's citation, read character by character (plain ASCII): 10.34885/egs6-cp24. It did not
  resolve at doi.org at about 15:02 UTC. No page, dataset, export, script or document of the site prints it.

What now says CC BY 3.0, all from one constant where the code allows (`src/lib/dossier/wcvp-licence.ts`):
/about/data's row (licences.ts) and /about/how's row, each linking creativecommons.org/licenses/by/3.0/; the dataset's
JSON-LD (`DATASET_SOURCES`); NOTICE; species.csv's column sources (`species`, `kew_life_form`); the lists' range line
(`RANGE_SOURCE`); the species page's three credits for Kew's words (the same number of bytes, so the first download is
unchanged); the genus sheet's sources; the share card's image; the deposit's README table (export-corpus-lib.ts, for
the next deposit); the header select-species.ts writes; the comments in kew-published.ts and schema.ts.

The species lists: scripts/species-list.txt, species-new-r85.txt and species-queue.txt each carried a header line
naming Kew's file as CC BY 4.0. /about/how links two of them on GitHub (the species list, and the queue under "It grows
each day"). The one Kew line in each was edited by hand to what scripts/select-species.ts now writes ("..., CC BY 3.0:
365,813 accepted species."); select-species.ts was not run again (it would ask iNaturalist and GBIF again), and it now
takes the licence from `WCVP_LICENCE`. GBIF's Backbone line keeps its CC BY 4.0, GBIF's licence. The daily run of 23
December does not rewrite these headers: `--grow` writes scripts/species-added.txt and only reads the list and the
queue. r333b holds each file's Kew line to the site's constant, so a list written by an older script, or the constant
changed without the lists, fails.

The index stamp (cache/index-stamp.json on the PC, never uploaded) hashes src/lib and the files at the top of
scripts/, these three among them, and this round changes both. The stamp is read only by the builder's `--index`, to
skip an index it would write the same; so the next `--index` asked for is written again rather than skipped (12 to 22
minutes). The upload, the deploy and the live check do not read it. No change of this round alters a byte the index,
its products or the manifest hold: the edited header lines are comments the list's parser skips, the licence words
changed under src/lib are in comments (schema.ts, kew-published.ts) or in code only the site's pages and its CSV
route read (csv.ts, sources.ts, card.ts), and wcvp-licence.ts is read by the bulk loader and select-species.ts, where
the README's 3.0 passes. So an index written again from the same dossiers keeps the same corpus id.

The deposit of 7 December is fixed as published. No species file stores a licence for Kew (the schema has no such
field).

**The standing rule, held by code.** The licence is re-read from the README each time a new file is taken.
`wcvpFileDay` (scripts/bulk-load.ts), which reads the README's Extracted day for every Kew-reading step, now reads its
licence too, and stops where it is not `WCVP_LICENCE_README`: "Kew's README_WCVP.xlsx says "Licensed under <address>"
(or: has no "Licensed under" line), and the site names CC BY 3.0 (http://creativecommons.org/licenses/by/3.0) for
WCVP: read the new file's licence, change src/lib/dossier/wcvp-licence.ts and every place it is named (/about/data,
/about/how, NOTICE, the dataset's JSON-LD), then load again." Kew's workbook keeps "Licensed under" and the address in
cells of their own; the reader skips the markup between them. Tried on the real README's text: it reads
http://creativecommons.org/licenses/by/3.0 and passes. (A first form that looked for the two on one line missed it and
would have stopped every build; r333b holds the cells as Kew writes them.)

## What changed

- `src/routes/+layout.svelte`: the footer's line; `src/lib/ui/footer-sources.ts` (`SOURCE_COUNT`, `SOURCES_NAMED`);
  `src/lib/ui/source-count.json`; `scripts/source-count.ts`.
- `src/routes/about/data/licences.ts` (new): the rows. `source-count.ts` (new): the count. The page draws the rows from
  its load (`+page.server.ts`, `licences: LICENCE_ROWS`), not by importing them: licences.ts reads GBIF's backbone
  build from `$dossier/sources/gbif`, and imported into the page's browser code it split a new shared chunk out of the
  build and added it to the offline install (263 files). The page draws `data.licences` with no fallback, so a load
  that loses the key fails (DATA-1's point).
- `src/routes/about/how/+page.svelte`: the checklists' sentence; Kew's licence.
- `src/lib/dossier/wcvp-licence.ts` (new), `scripts/bulk-load.ts`: the licence and its check. The other files named
  under "Kew's licence".
- `src/lib/changes/rounds.ts`: round 333's lines.
- DATA-1's commit: `$dossier/lists` (`listTableCards`, `LIST_UNREAD`), the server's lists, the page's rows, the fixture's
  test-unread card.

## Offline install

The build prints "the service worker caches 262 build files at install", as round 323's tree. This round adds no file.

## Tests

- New: r333a (the count and its stale-file message; the unused row; the rows' sources unique, ETOPO, NASA POWER and
  Natural Earth one each; a version or a stand-in on every row; the read-live rows; the footer's exact line; the footer
  names no source; the rows from the load), r333b (Kew's licence, the README's cells, the loader's stop, every place
  3.0).
- Changed: r87p (/about/how's list and /about/data's rows, a source found anywhere in a row's source words), r67p
  (the brief against `SOURCES`), r298a (GRIN's row from `LICENCE_ROWS`), r188a (`DATASET_SOURCES` against the rows),
  r85h (a comment), r86r-ranges (the kew-area credit).
- r156a's snapshot (tests/e2e/fixtures/r156a-figures.json, written on d4e6736, 1 December) loses the 27 names the old
  footer alone supplied, as the coordinator ruled (nothing re-recorded). Each is a source name the footer listed, and
  round 333 changes nothing else on these pages:
  - copiapoa-cinerea: Biodiversity Heritage Library, Natural Earth, Wikimedia Commons
  - copiapoa-humilis: Biodiversity Heritage Library, ChromoDB, Natural Earth, Wikimedia Commons
  - hesperocyparis-lusitanica: Biodiversity Heritage Library, CHELSA, ChromoDB, ETOPO, NASA POWER, Natural Earth,
    Wikimedia Commons
  - refusia-testii: Biodiversity Heritage Library, CHELSA, ChromoDB, ETOPO, NASA POWER, Natural Earth
  - welwitschia-mirabilis: Biodiversity Heritage Library, CHELSA, ChromoDB, ETOPO, NASA POWER, Natural Earth, Wikimedia
    Commons

## Round 323's unit count

Round 323's push (327f4c55) ran the pre-push hook from PowerShell: svelte-check passed; the unit suite 9,954 passed, 12
skipped, in 903 files. Its strict pass: "gh-wait: strict pass on 327f4c55: checks and gate, 18 jobs, no retry", 18
December at 14:55 UTC (09:55 Eastern).

## Checked

- **GitHub's gate on 89f61dce failed r247b** (no tap target under 44 px on a phone) on all five of its pages, in phone and
  phone-webkit: the sources line's link, "the data page", was 88 by 43.2 px. The footer's last line is set small
  (0.75rem, line height 1.6, so 19.2 px), and the footer's links take 12 px above and below, 43.2 in all. The mend: 13 px
  there, the margin taking it back (`footer.credits p:last-child a`), 45.2 px. The footer at 390 px is the same picture
  byte for byte with the rule and without it, in phone and phone-webkit; only the link's own box grows. Then the 26
  @phone-only spec files (205 tests) in phone and phone-webkit on one build: 205 passed. r247b was not among the checks
  before the first push: it is phone-only, and it opens no page this round adds to, only the footer every page has.
On 18 December 2026, under the PC lease, at the gate's workers (PW_WORKERS=2, PW_WEBKIT_WORKERS=1,
PW_FIREFOX_WORKERS=1), on the tree rebased onto main 463f080c (round 315 aboard), one build (`npm run build`; the service worker caches 262 build files at install).

- **The round's specs, 34 files**: the 33 that open the footer, /about, /about/data, /about/how, /changes or a page
  this round adds to, with BUDGET_SPECS, and r315b (round 315's cold section, which meets the lists' rows):
  - Chromium and phone: 322 passed, 1 skipped (its own skip).
  - Firefox: 197 passed, 3 skipped.
  - WebKit and phone-WebKit: 300 passed, 3 skipped.
- **The other specs that open a species page or the front page, 105 files**, Chromium and phone, in two parts:
  - Part 1: 373 passed, 2 skipped, 1 failed. The failure is r208b 8 at 1,280 px in Chromium: "no JavaScript 99.34375,
    with it 120.734375", 21.4 px. This is docs/GATE-FAILURES.md's LATE DRAW row of round 271 (r208b 8, 1,280 px; with
    scripts off, the browser's own jump to a letter on /?by=genus lands about 22 px lower; on main, round 270's own
    build failed it 6 of 10 on the PC). This round does not change the front page; the footer is below the letters.
    Not rerun.
  - Part 2: 533 passed, 1 skipped.
- **Before the rebase** (39b9394e, on round 323): svelte-check 0 errors; the unit suite 9,972 passed, 12 skipped, in
  905 files; the house rules passed.
- **After the rebase**, each alone: r333a 12, r333b 5, r291b 23, r297b 66, r291a 28, r297d 11, r305a 12, r87p 71, r298a
  32, r327a 7, r102b 5, all passed. Two failed first and were mended in the commit over round 315: r87p (the order of
  /changes) and r327a 3 (round 315 asked that /about/data has no row with no read; with this round each shown card
  has a row, unread, so it asks that no row is read). DATA-1 read the r327a change.
- **svelte-check, the unit suite and the house rules on the tip**: run from PowerShell under the lease before the push, and again by the pre-push hook.
