# Round 399: the coordinator's own review of the live site (25 December 2026)

The owner asked for one more review once the night's work was done, with what it found put right by the morning. Three readings ran beside a walk of the live site: the code of rounds 391 to 398, every page of the reference against itself, and every sentence the site says about itself against the code. Built on b89f44a2.

## The tracker

- **A pot put right to an older repotting's words was saved and never shown.** The page took any Repotted line with the same words as the plant's own statement. Now only the line it was written with stands for it.
- **A Died line taken out and put back lost the plant's note.** The Undo now writes back the plant's own value of everything the removal changed.
- **Removing one of several repottings could relink the wrong one**, where a mix was used twice. The next repotting after it is relinked.
- **A Repotted line removed after its pot or its reason was corrected** now says that its mix stays.
- **The spreadsheet's pot** is the pot the plant's page gives: the newest of its Repotted lines and its own Pot. The column had held the plant's own words alone.
- **A backup** left out "Botanical names first" and the region and country of a chosen town. Both are carried and restored.
- **An import finished in two presses** is undone whole; Undo had covered the second press alone.
- **A name whose genus is a letter or two out** ("Astrophitum asterias", "Sanseveria trifasciata") is offered the reference's name. The search found it and the import said "not in the reference".
- **"fuschia"** typed alone in the search is read as fuchsia, and the answer says so.
- **A sheet put right can update the plants it made** (`src/lib/import/update.ts`). A line is matched to a plant by the grower's own number alone, one line to one plant, and only where both names are one accepted name. Each difference is shown, old and new, before anything is written. A blank cell clears nothing; the number, name, status, log and photographs are never changed. It is one write, with one Undo, and a plant edited since is left as it is and named.

## What the site says of itself

Seventeen statements were out of date or half true. Each is now as the code does:

- Settings said photographs come from iNaturalist, Wikimedia Commons and GBIF. They come from this site's copies, and no outside host is asked. Three other pages said a Commons photograph may still come from Commons.
- Settings, Privacy and SECURITY.md said the server keeps only counters. It also keeps what a person posts, and their synced vault.
- The sentence before the location is asked named MET Norway alone. In the US and its territories the National Weather Service is asked too.
- NOTICE, which the site calls complete, left out ten sources of the reference's own table, and OpenStreetMap. All are in.
- The Zenodo paragraph said how to leave out the zones of under 12 records, and nothing of the zones of part-sea cells.
- Questions gave one of the two rules for a zone not given, and not the 30 km exception.
- Aloe and Euphorbia were counted in October: 324 of 611 and 703 of 2,118 now, with the day. The list grows on the days the build runs, not each day.
- The backup line put away comes back after 30 days, the database is at version 5, a species file's `literature` is not empty, the order of a species page, when a photograph waits for the editor, and which engines run which tests.

## On a small phone

The genus list ran 49 px past the edge at 320 px and a genus's sheet 71 px (Aloe's 98 px at 390 px). The list fits, and the sheet's table scrolls in its own box.

## What the pages quote and carry

Every one of 73,372 pages was read through the site's own code. The climate figures, the native ranges, the index and the hemispheres hold together: no fault. The words from other sources did not all.

- **"About the genus" quoted something else of the same name.** The fill asked Wikipedia for the genus's bare name and tested nothing. Dracula's pages quoted the novel, Viola's the instrument, Cola's the drink; others were sent by a redirect to another genus (Oroya to Matucana) or a family. About 170 genera, on some 1,600 pages. The words are now read (`src/lib/dossier/quote-about.ts`): they must be about this plant genus. The fill asks for "Viola", "Viola (plant)" and "Viola (genus)" in one request and takes the first that is. A genus answered "no article" before those two were asked is asked again: 436, Acer, Aster and Artemisia among them. 1,709 genera had never been asked, for the daily plan had no step for it; it has one now.
- **22 pages quoted another species or a line that was not about the plant** under the right title (Thomasia foliosa's article opens "Thomasia discolor is"). Not quoted, and the record says why.
- **23 quotations stopped before their verb** ("Alnus rubra, the red alder…"). The article breaks its line inside the sentence and the reader took the first line. It now reads on to the sentence's end; about 330 pages are read again.
- **Four pairs of pages shared one iNaturalist taxon**, and two pages showed the other plant's photographs. `--fill inat-owner` keeps the taxon on the page whose name it is; a step of the daily plan.
- **Mended as a page is served** (`src/lib/dossier/served-mends.ts`; the stored pages are as their sources gave them): "a synonym of" the page's own name, on 84 pages, where WFO holds the name twice; "Published in Unknown (XXXX)" on 32; codes left in 40 papers' titles and 9 pages' credits; a count of papers below the number listed, on 12; "Canary Is.." with two full stops, on 781; and English names that are none ("VIBPRU", "Acanthaceae", "Cascading Bean<!--"), on 12.
- **Left as the source has it:** Bulbine vanwijkiae's family in Kew's file, papers dated 2027, and English names that are Spanish or French, for which there is no safe rule.

**The upload.** The update went live on 25 December 2026 at 05:47 UTC (version cda7c277) and its pages at 05:54 UTC (corpus 1c93b239cc9c2a08), live check 27 of 27 after each. 317 pages changed, 18 kinds of change over every field, each with a cause and none a figure; 2,231 genera have a new quotation, 1,680 of them their first.

## Tests

`tests/unit/r399a-small-mends.test.ts`, `r399b-import-update.test.ts`, `r399b-import-undo-parts.test.ts`, `r399c-pot-undo-backup.test.ts`, `r399e-quote-about.test.ts`; `tests/e2e/r399b-import-update.spec.ts`, `r399d-review.spec.ts`. Changed for the new words: r79f, r107a and r107b, r394a, smoke-2, r74-spaces, formats-doc; for the new rules: r70a, r110b, r69p. r85q also reads the two settings a backup left out.
