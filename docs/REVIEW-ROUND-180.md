# Round 180: something a society can use

Built on track B on 3 December 2026, from the review hand-off's round 82 (batch 4; findings 82.1 and 82.2), with the
pipeline's part of round 68 (68.1, seasons in the wrong hemisphere), so the batch's one rebuild carries it. Where the
finding and REVIEW differ, REVIEW is followed: the rounding is for species the page marks CITES Appendix I or II, not
also those Kew's model predicts threatened (the finding's wider rule).

## What was done

1. **Record points rounded for CITES Appendix I and II** (82.1; `src/lib/core/cites-points.ts`). Where a page's CITES
   line says Appendix I or II (its own listing, or a subspecies or variety listed apart), every open record point is
   rounded to 0.1 degree (about 10 km). That holds on every copy a reader can get:
   - the species page and its map, and `/api/dossier/<id>` (`getDossier` in `src/lib/server/dossiers.ts`, the bucket's,
     the static and the fixture's reads alike);
   - the export bundle (`scripts/export-corpus-lib.ts`).
   The served copy carries `occurrences.pointsRounded` (`{ deg, appendix }`), and the page says beside the map: "The
   points are shown rounded to 0.1° (about 10 km), here and in the published file, because CITES lists this plant in
   Appendix II. Its figures are worked out from the exact records, as GBIF publishes them." "Not decided" and "not
   asked" round nothing (rule 3: the page does not say the plant is listed).
   **Where the rounding is not done, and why.** The stored dossier keeps the exact points. The build's output passes
   through `parseDossier` too, so the rule is applied after it, where a dossier is served, never in it. The offline
   checks read the stored points: the range test against Kew's shapes, the default-coordinate check (`defaultPoints`),
   the shapes measure. Rounding them there would move points across a coast or a shape's edge at the next offline
   derivation, and figures would change. Every figure is still worked out from the exact records, so none changes.
2. **The genus sheet** (82.2). `/genus/<slug>/sheet`, linked from the genus page ("The coldest night on record in each
   species' habitat, as one sheet to print"):
   - headed "*Mammillaria*: the coldest night on record at one typical spot in each species' habitat" (rule 3: "in
     habitat");
   - the line "A habitat's record low is the coldest night at one spot where the species grows wild. It is not what a
     plant in a pot survives: dryness, dormancy, the pot and the length of the cold all count, and none of them is here.";
   - coldest first, each row with the record low, the records the climate rests on, the rain a year and the season;
   - every species with no figure listed after by name, with why ("no record low derived (its page says why)", or "not
     derived: habitat climate pending / not asked / not checked"; rule 2);
   - how many of how many have a figure, the sources (NASA POWER, GBIF, CHELSA, Kew) and the build's day.
   It prints with the site's bars left off (the theme's print rule); it is `noindex, follow`, its canonical the genus page.
3. **Three columns** for the sheet and a view's CSV: `record_count` (the records the habitat climate rests on,
   `IndexEntry.rec`, new, written by `--index`), `rain_mm_year` and `rain_season` (the index's `rain` and `yr` of round
   104, in the page's words). The browse table carries them small, about 10 bytes a species (counts with a sentinel for
   none, the season one letter a species), read back as none known from a table written before. Empty in a CSV cell
   where none is held, never 0.

4. **The habitat year in the hemisphere of its figures** (68.1, the pipeline's part; `src/lib/core/hemisphere.ts`). The
   page read its hemisphere at the map's marker (`centroid`, the densest part of the records) before the climate's typical
   cell, so a species whose marker lies north of the equator and whose climate cells lie south of it had its months
   printed for the wrong half of the year. Now `habitatLatOf` takes the typical cell (`climate.at`, one of the cells the
   climate kept) where the page has a habitat climate, the marker only where it has none: the sheet (`habitatLat`), the
   species page, Compare and the export alike. `--index` prints "hemispheres: N pages whose map marker and typical
   climate cell lie either side of the equator" and lists them in `hemispheres.txt` beside the index; read at serve, so
   no page is rebuilt for it. The app's own parts of 68 are batch 5's.

## Rule 5

/about/how: the rounding, which species it covers and why (`#cites-points`), the genus sheet (`#genus-sheet`), and the
hemisphere read at the typical cell (`#habitat-hemisphere`); its visible words 7,245, under r85a's 7,250.
/about/formats: `occurrences.pointsRounded`, and the index entry's `rec`.

## Pushed back, or left

- **Rounding for species Kew's model predicts threatened** (the finding's wider rule). REVIEW names CITES I and II only;
  a model's prediction is not a listing, and the page says so of it. Not done; the owner may widen it in one line
  (`roundedFor`).
- **The genus list's rows** do not show the record count and season: the list is the browse engine's shared view of every
  region, family and genus; the sheet and the CSV carry them. A later round may add them to the list's rows.
- **Offering the sheet on CactiGuide** for genera with good coverage: the owner's.

## Pages

The rounding is read at serve: no rebuild. The record count needs `--index` (the batch's rebuild plan, or the daily run's
index); until then the sheet and the CSV say "not held" or leave the cell empty.

**The batch's one rebuild plan** is `scripts/corpus-plan-r180.txt`, for rounds 176, 178 and 180 together, offline, after
the three are deployed: a backup; `--fill cultigens --dry-run` and a review of every page that would lose its climate
(each must quote Kew's "cultigen" or "artificial hybrid"); `--fill cultigens`; `--fill sources` (the CITES order); `--index`
(round 176's headings and search, this round's record count); a review of the CITES line against the last one and of the
index's count; the upload and the live check. The cultigens fill's lines now name artificial hybrids. The OpenAlex refill
for round 176's papers' fields is the owner's and is not in it.

## Tests

- `tests/unit/r180a-cites-points-sheet.test.ts`: which pages round (Appendix I, II, a subspecies listed apart; never III,
  not decided or not asked); Copiapoa cinerea's points each on a tenth, the rest of each row, the climate and the counts
  unchanged, the stored dossier untouched; a page not listed is the same object; the export rounds; the index's record
  count; the table's compact columns and a table written before; the CSV's columns; the about pages; the hemisphere taken
  at the typical cell, the marker only without a climate, the pages where the two disagree, and every reader using it.
- `tests/e2e/r180b-points-sheet.spec.ts`: Copiapoa cinerea's line beside the map and `/api/dossier` serving every point on
  a tenth with its figures unchanged; the genus page's link to the sheet, its heading, the potted-plant line, both species
  named, the sources.
- Moved: r87c (the CSV's three new columns, empty in an index that holds none); r77c and r83w (the served copy's points
  rounded for their CITES-listed template).

On ac7a199: r180a FAILED (no cites-points module; the export wrote Copiapoa cinerea's points to three decimals, -25.261;
no record count in the index, no such columns in the table or the CSV; no anchors; no hemisphere module, the sheet's
`habitatLat` the marker's); r180b FAILED (no line beside the map,
`/api/dossier/k2735933` served -25.261; `/genus/copiapoa/sheet` a 404).

## The gate

`node scripts/predeploy.mjs --tier=smoke` from PowerShell (PW_WORKERS 2, WebKit and Firefox 1): svelte-check 0 errors in
2,108 files; 6,891 unit tests passed (12 skipped); 73 smoke browser tests passed first time in every engine; "the deploy
may go ahead". An earlier run under load (28 node processes) timed out in r69w, sync-engine, r85u and r79z, none touched
by this round; each passed alone, and the whole gate passed on the quiet PC.

## After the whole gate on main

The coordinator's app gate on 54a2c29 failed tests this round had changed on purpose and outside the smoke tier; they
were moved, with one code fix, in the fix commit on 54a2c29: see docs/REVIEW-ROUND-184.md, "The whole gate on main, and
its fix".
