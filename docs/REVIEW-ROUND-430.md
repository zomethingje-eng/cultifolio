# Round 430: what an import writes on plants you already have (27 December 2026)

From an outside review of 27 December 2026. Each fault was read in the code first; all were true.

1. **Undo left the blanks an import had filled.** The mark an import keeps for its Undo held only the plants and spaces it made. A space it had also given an older plant therefore stood, with "something else is in it". The mark now also names each field filled and each date recorded on a plant the import did not make, with the stamp it wrote and never the value (this store is not encrypted). Undo takes them back first, in one commit. A field or date changed since stays, and is named. The blank is written as the sheet's own, so the same sheet offers it again.
   - A run that only fills now has an Undo. The import before it keeps its own, offered again after.
   - A stopped import and the run that finishes it are one mark. A mark kept before this round reads as it did.
2. **The review gave fills as counts only.** Each plant is named with its number and what it would be given (folded over five), and filling has its own tick, ticked as before. Its space is listed with the ones to make only while it is ticked. The button and the end say every part.
3. **A later watering or repotting was called "already the same".** The review now says it, for plants matched by number and by the line that made them, and offers it by a tick that starts unticked. The lines carry the note every date from a sheet carries, so they are not the grower's own log. Never an earlier or an equal day; never twice; never one the grower took off. Where the grower changed the day an earlier sheet gave, the plant is named and the date is not offered.
4. **An import finished with only dates was headed "0 plants added."** The end now begins with what was finished.
5. **The note on a stopped import** cut a number such as C-3 at its hyphen; each number stays whole. My plants offers "Put this away" with plants still missing too.
6. **The name boxes** of the walk, a new batch and Edit said "Genus species", though they find everyday names. All now say "Golden pothos, or Epipremnum aureum".
7. **A cutting from a mother matched to the reference** is added with "Add". One whose mother has no match keeps "Add as typed".

/about/privacy and /about/formats say what the mark now holds, and the two ticks.

**Tests.** `tests/unit/r430a-import-put-right.test.ts` (the Undo, the mark, the later dates) and `tests/e2e/r430a-import-put-right.spec.ts` (the pages, desktop and phone). r403b's note on My plants now ends "Put this away", as item 5 means it to. The list of folds (r69p) has the new one. All five of the browser's tests failed on b2741a37; they pass in Chromium and WebKit.

## Back after a layer

An outside review: from a plant's Record form to "Settings, Lengths" and Back, the address was the plant's and the page still Settings. The cause was wider and as old as round 81. The menu, a photograph and the Record form each have an entry of their own in the history, so that Back closes them; a link pressed over one replaced that entry, which the router counts as a step inside one page, and Back then changed the address and drew nothing. Seen on the live site from the phone's More menu.

Now the layers' entries are taken away first and the press goes on after (`src/lib/ui/back-layer.svelte.ts`), so the next page has its own place in the history. Where "Leave this page?" is asked and the reader stays, the layer's entry is put back. What was typed in the Record form is not kept over the visit to Settings: the lengths may have changed there, and a kept figure would be read in the wrong unit.

r430z: 15 of 15 in the three engines, and six of six failed on the old code. r81u phone 3 had walked this very way and looked only at the address; it looks at the page now.
