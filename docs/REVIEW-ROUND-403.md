# Round 403: a corrected sheet keeps what you changed here, and what two more outside reviews found beside it (25 December 2026)

Two outside reviews of the live site, a second round by the same readers. Each point was checked in the code before it was mended. The owner's yes was for the whole list; this round is its first part, the records and the import.

- **A value the grower changed here since the import is kept.** A corrected sheet's update wrote every cell that differed, so a pot changed on the page, or a plant moved to another space, went back to the sheet's. Such a value is now left out of the update and listed apart, "Changed here since the import, so kept", with the value here and the sheet's, and a box to take the sheet's. It is told by the time of the change against the time of the import. A field a later sheet wrote is noted with a hash of its value (`sheetSet`), so the sheet's own later values are not taken for the grower's. A plant no import made, and this app's own sheet (its lines name the record), are offered as before.
- **A field the grower emptied is not filled again** by bringing the same sheet a second time.
- **A blank cell whose plant holds a value the import filled** is listed, "Filled here, blank in your sheet", and cleared only where ticked. Before round 392's mend a sheet could give a blank cell the line before's value, and nothing told a grower so. Nothing is cleared unticked.
- **A plant removed here** and still in the sheet is named, and can be brought back from there.
- **"Add 0 plants" is not offered.** With nothing new in the sheet, Update is the page's one main button, and the "last watered" question is not asked.
- **An import whose page is closed part way** is said on My plants and on the import's page, with how many of how many are in. What it added can be undone from the first group on, and the same list finishes it.
- **A frost whose hour is over draws no bar.** The forecast's coldest night was the coldest of its days, one already past among them, and a page left open kept the bar all day.
- **Backup counts papers apart from photographs,** on the page and in a file being restored. An invoice kept with a plant was counted as a photo.
- **plants.csv says when it leaves out "identified by".** ITF2 has a verifier only beside a verification level, so the sheet leaves the name out where no level is chosen. The message says how many plants, and where to choose one.
- **The report's form says what of your place is shown:** the hemisphere, and the zone or class you choose. The town and its coordinates stay on the device.
- **/about/formats and /about/privacy** say the update's new rule, `sheetSet`, and `cultifolio.importOpen` (the sheet's file name and a count, on this device, while an import runs).

## The fold's rules

`sheetSet` joined `FIELD_TYPES`, so the hash in `tests/unit/fold-rules.test.ts` moved. No fold reads it and no snapshot changes shape: the new hash is recorded under rules 8.

## Tests

`tests/unit/r403a-sheet-keeps-yours.test.ts` (ten) and `tests/e2e/r403b-sheet-and-beside.spec.ts` (five, one on a phone too). On a0e3518d, read from its code and not run there: 1, 5, 8 and 9 of the first and each of the second fail. Specs that waited for the Add button on a sheet with nothing new now read the summary.

Live 25 December 2026, 19:49 UTC, with rounds 402 to 405: commit 3975987c, version d8807c9b-5b4d-4356-9074-cc589700ad4f, corpus 21e0746c5f955fb3; live check 27 of 27.
