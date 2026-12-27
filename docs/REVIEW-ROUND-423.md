# Round 423: an import that was cut off is finished (27 December 2026)

From the fourth outside reviews, on the owner's yes. On round 422's branch.

1. **What was missing.** A page closed in the middle of an import left the plants in and their dated lines unwritten, and nothing wrote them later: the sheet opened again read every plant as "already
   imported". The same sheet now also gives the plants already in what they still lack: the last watering, the repotting, the whole sheet's last watering and the mother plant. A plant gets no line where it has one of
   that type on that day or with the sheet's note, one the grower took off included. The result says how many. If only these are missing, a button writes them.
2. **The warning** on My plants showed once, and was gone on the next page. It stands until the lines are written or it is put away.
3. **The choices of that import's review** (lines left out, names put right, spaces not to make, how the sheet was read) are kept for the same sheet, in the collection's own store, encrypted with it, never synced or in
   a backup. They go when the import is finished, undone or put away.
4. **Undo after a finish** takes the empty spaces either press made. A space the grower has changed stays, and is named.
5. **A corrected sheet's review**: a box over several plants shows when only some are ticked, and the ticked box stays where it is (it moved 356 px on a phone and 244 px on a computer).

Left: after an Undo, a sheet with its own plant numbers still reads those lines as "already imported", because the removed plants hold the numbers. It was so before.

Tests: `tests/unit/r423a-import-finish.test.ts` (nine) and `tests/e2e/r423b-import-finish.spec.ts` (four, in Chromium and WebKit, computer and phone); the browser's four failed on round 421's code. `r410b 2` read the
import's note while the closing page could still clear it, and failed 2 times in 50 on the old code and 3 in 50 on this; it reads it once that page is gone, and passed 50 of 50.
