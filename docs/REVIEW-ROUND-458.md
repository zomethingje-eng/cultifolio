# Round 458

**One thing, a guide.** The owner, 31 December 2026: a grower's report and a guide become one thing, a guide: one grower's experience of growing one species, signed and dated, with their tips. Built on round 456's code (02f96684), on Design's replies 41 and 42 and the reviewer's replies 153 and 155. A plant's own dated lines are its log.

**What changed.**
1. The section, the lists and the menu say "Growers' guides". "Report" keeps its word only for a report of a problem, of a post that breaks the terms, and of a crash. Past rounds' entries in Changes are left as written.
2. Addresses: /guides is the one list, the longer guides the editor adds with the ones growers post; /guides/<id> is one guide; /guides/write is the way in from memory. The three old addresses under /growers lead there for good (301), their query kept. A plant's and a batch's own form keep their private addresses.
3. The form, in one order: where it grows; how long it has stood there and how many plants; how they are now (alive, died, "I no longer have it"), with nothing chosen beforehand and an answer needed; of more than one, how many are alive; the hemisphere; how it has gone; light, water and winter as one block; mix and pot (closed); what went wrong; tips; a photograph; more (closed); how many others of the genus are grown the same way.
4. From a plant with a log nothing goes in by itself. Each question the log can answer says what it holds, with "Use this", and what it says of a plant that died is offered the same way. On a computer the grower's notes and the guide so far stand beside the form.
5. The card: the plant and where, how it has gone, then a row each for light, water, winter, mix and pot, feeding, flowering, what went wrong and tips. An empty row is left out, and what came of the log says so. What the grower only set in the app, a space's light and its coldest setting and the dry months planned, is not said to be from the log. The mix is in words, with no bar beside them.
6. A plant that died: the heading says it first, a list says how many of its guides are of one, and the last box asks "What would you do differently?" Only a guide where every plant died counts as one of a plant that died; where some did, its heading says "2 of 5 plants died".
7. The genus: a number, not asked of a plant that died, shown on the genus's page as written about its own species, and on no other species' page. No figure counts it.
8. The form opens with "Your own experience with this plant, in your own words.", and the licence is named and linked at its foot and in the preview.
9. Dry months set in the app are said as planned: "Planned dry December to February; watered once in December."

**Four faults, found while reading the old form, mended.**
- A plant put in another setting by hand kept the first space's light, cold and dry months.
- "First flowered at" was counted from the day a plant was got, as if that were its sowing.
- A plant given away was posted as alive, or as lost. It is neither now, in the card and in every count.
- What stopped a Preview was said at the foot of the form, away from the box.
A plant with no photograph of its own can be given one from the device too, and the winter and the tips are read for an address or a number as every other box is.

**Kept as they were.** The names in the code, the addresses of the server's own answers and what is stored. A guide is format 6; formats 1 to 5 still read and draw.

**The old tests changed, and why.** For the word or the address alone: r87l, r87s2, r106b, r190b, r198b, r331a, r417b, r139a, r140b, r141b, r143b, r161a, r162a, r163a, r191b, r193b, r198a, r206b, r271a, r273a, r273b, r318a, r318c, r331b, r358b, r365b, r379b, r396c, r422b, r424a, r424b, r436b, r442c, r84a's page. For the new order or because nothing goes in from the log unasked, or because "How is it now?" must be answered: r169c, r172b, r244b, r141a, r142b, r161b, r172a, r173a, r173b, r187a, r187b, r189a, r189b, r256b, r260b, r406a, r406b, r411a, r411b, r417a, r425a, r431a, r431b, r431c, r432a, r432c. Six say another thing on purpose:
- r406b 1 held the form to two screens with its rows closed; it asks more now and is held to three.
- r431c 3 let the years in one setting stand for a guide; a few words in any box are asked for now.
- r411b 3 held the sentence that asked for what the habitat would not suggest; the form no longer asks it.
- r260b read a picker of dry months; the winter is asked in words.
- r141b 4 held each mix's bar to a name; a card has no bar now.
- smoke-3's letter near the catalogue's end asks for a list too short for it. The footer's links are a line longer on a phone since "Growers' guides" (40 px at 390), so the test hides them.
r455a 1 waits for the guides' answer before it reads Cultivation as empty: other tests post guides on that page, and it read the line in the moment before they came.

**Tests.** r458a, unit, ten: the first eight FAILED on 8e20cde1's code, run against it; the other two read what it does not have. r458b, browser, twelve: its head says what failed before, by reading the code at 8e20cde1.

**Checked, 1 January 2027 (UTC), on the PC.** The build is this code's. Every page is under its ceiling: the species page 287 kB of 290, /about/how 217 of 220, the front page 196 of 200. svelte-check: no errors. The whole unit suite, with round 457's last code merged: 12,632 passed, none failed.
- Chromium, 218 specs (1,731 tests) on the code before the reviewer's reply 155: 22 failed. Twenty read the old words or order, r455a 1 and smoke-3's letter are said above, and each was put right.
- Chromium again on the final code, 89 specs (805 tests): two failed, r189b 2 (the causes of a death are a group of buttons now) and smoke-3's letter. Both files passed after.
- The changed specs with r62a-interface, r63v, r67h's budget and offline, r80u and r81u, strict: in Chromium and WebKit 1,025 passed and none failed; in Chromium and Firefox 903 passed and none failed.
- The five browser specs round 457 mended for January, on this code in Chromium: 22 passed.
- A trial of January with the browser in UTC, Chromium, 45 specs: every guide test passed. r432c 3 and ten tests of smoke-3 failed, all on the trial's own mix of clocks: the runner was still in December, so its year, its "21 days ago" and the year panel's month were not the browser's.

The empty form on a phone measured 2,241 px before reply 155 and is held under 2,532 by r458b 2. The pictures Design and the reviewer saw are from before the two replies.

GitHub's first check of b44695f4 failed in Firefox on two tests, r424b 3b and r458b 8, both by the tests' own doing; the causes and the mends are in docs/GATE-FAILURES.md. No page changed.

GitHub's second check, of 025c3eec, passed in every job but one: r430a 4 passed on its retry in phone WebKit, which the gate counts as a failure. Its cause was looked for and not found (docs/GATE-FAILURES.md); the test now says what it met.

GitHub's third check, of c2724ad6, passed in every job but one: r442c 5 passed on its retry in WebKit. Both causes were found and are in docs/GATE-FAILURES.md. Left for a later round: the form for a wrong plant brings itself back into sight 0.8 s after "Tell us", also when the reader has already scrolled away.

With this round go the files of the daily run of 1 January 2027: 1,000 species added to the list (79,236 pages), 1,006 hybrids in Kew's file for the pages here, and the About pages' counts. That run's CITES step took the label from 121 plants, where /changes and round 457's record said 119; both are corrected. The 104 the reviewer cleared by name are shown exactly; the other 17 stay rounded.

GitHub's fourth check, of 35211846, passed in every job but one: a test of Today passed on its retry in WebKit. Its recording shows a fault of the site: the frost bar was drawn before the collection was read and taken away once no plant was found outside, and the page jumped 45 px under the press. The bar now waits for the reading, four seconds at most, and is shown at once where the collection cannot be opened (r458e). A failed try also says how long each of its steps took (r458d).
