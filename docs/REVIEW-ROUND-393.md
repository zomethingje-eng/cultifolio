# Round 393: the import and the backup say what they did (24 December 2026)

Items 2.2, 2.4, 2.5, 2.7, 2.9, 2.10, 3.2, 3.5, 3.9 and 3.11 of the list made from the three outside reviews of 24 December 2026, on round 392's code (af98cffc). Two later things are built with them: papers under their own names in a backup, and photos.csv.

**1. The file's encoding.** Every CSV was read as UTF-8, and Excel's plain CSV is Windows-1252: "Gärtnerei Müller" was stored with its accents lost, unsaid. `$lib/import/decode` reads a byte order mark, UTF-16 with or without one, strict UTF-8, and else Windows-1252. The page says which. For Windows-1252 it shows the first cell with an accent, since a file from an old Mac is neither and only the grower can see that. A workbook (.xlsx, .xls) is refused by name.

**2. Nothing dropped unsaid.** Parents of a plant not marked a hybrid go in its notes and the line says so. The kind is not changed: a cultivar of a species has parents too. "Taken as: offset" with no mother goes in the notes. A line with no name is named by its line and what it holds. The import key is untouched, so earlier imports are still found.

**3. Pasted columns.** A tab between two parts of a line, or a heading row, sends the paste to the sheet reader, with the space, date and source the form gave. A plain list reads as it did, a numbered list with a tab after its number included.

**4. The matcher.** The columns no field takes stand above it. The name and the fields the sheet has come first; the rest fold, open when the sheet has no header. The order is set when the sheet is read, so a field chosen by hand does not move. The matcher's class was `map`, the range map's own, so it stood on the map's sea blue and was stretched to 3:2; it has a name of its own now.

**5. A corrected sheet.** A line that looks like one imported before, changed since, is left out until added, and names the plant here. A date or source filled in since counts as such a change; the exact line is matched first. Updating the plant from the sheet is not in this round.

**6. The review.** Each column's filled and blank cells, in a fold. The pot and the collector on each line. A line the same as an earlier one in every cell is said, and can be dropped with one press. It is compared by the whole row, never the import key, which has no pot in it. A line left out from the start and then added is now checked by name; before, it said "checking…" for good.

**7. Undo.** The import's mark holds the newest stamp on its plants. Undo reads what other tabs wrote, counts the plants with a line, a photograph or an edit stamped later, and offers to keep them. A kept plant keeps its import key, and its space stays.

**8. The backup.** "Did the file save?" is brought into view with the focus. The file carries the hemisphere, the appearance, all the label choices, and the preferences added since round 58. "Kept on this device" put away on Today stays: it is about that device. A plant in the file that was removed here is named, with one press to bring it back. Papers are written again under the plant's number, name and file name. photos.csv says whose each photograph is.

The papers stay in photos/ too, since every version's reader takes them there and passes over names it does not know. That writes their bytes twice, so the copies are left out where they would take the file past 300 MB, the most a phone is asked to read. r393c reads a file of the old shape and the new one to the same records.

**9. Words.** plants.csv said it "reads back as it is"; the page now says what stays behind. The download says the log and photographs are not in it, with a way to a backup. The first Add says where the plants are kept.

**Left.** My plants' own Undo of an import (`src/routes/plants/+page.svelte`, not this round's file) still removes every plant without asking: `collection.touchedSince` and `touchedWords` are there for it. An import made before this round has no stamp in its mark, and its hour is used.

**Tests:** r393a (reading), r393b (undo), r393c (the file), r393d (the pages). r67r's changed line is now left out; r66y's menu words; formats-doc's list of the zip; r69p's list of folds has the two new ones. `FOLD_RULES` stays 8: `collection.svelte.ts` gained two methods that read stamps, and nothing folds differently.

## For /changes

- An import reads Excel's plain CSV with its accents and currency signs, and says how it read the file.
- A list pasted with columns is read as a sheet, so dates and field numbers go where they belong.
- The import's review counts each column's filled and blank cells, and names rows that repeat and rows with no name.
- Parents, and how a plant was taken, are kept in the notes when no field takes them.
- A corrected sheet run again leaves its changed lines out until you add them.
- Undoing an import on its done page counts the plants worked on since, and offers to keep them.
- A backup holds your papers as their own files, a list of whose photographs are whose, and more of this device's settings.
- A restore names plants in the file that were removed here, and can bring them back.
