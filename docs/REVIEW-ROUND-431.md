# Round 431: growers' reports say what is recorded, and their ways work on a phone

27 December 2026. An outside review read the growers' part of the site; a check of the code found eight of its points true. All
eight are mended.

1. **"Bought as a plant."** A plant's source form is "plant" unless its owner changes it, and a report turned that into "bought
   as a plant", so a gift was titled as bought. A report from the record now says so only where the plant's record holds a price
   over nothing; otherwise it says nothing of how it came. A bulbil was called a cutting, and is not. What a grower picks on the
   form from memory, a kept draft's too, is theirs and stays.
2. **The hemisphere, the zone and the class.** `/growers/write` loaded in full draws its form before the collection is open. It
   read the three once, as it was drawn: Settings' hemisphere stood in place of the one kept with the grower's name, and Preview
   wrote the empty zone and class over the kept ones (seen on b2741a37: 6b and Cfa before Preview, nothing after). They are now
   read as they stand, and only what the writer chooses on the form comes before them. Where the kept hemisphere and Settings
   disagree, the form says whose it shows.
3. **Waterings by month.** A log begun in December said "Jan 0, Feb 0". Only the months the log covers are named and drawn; the
   others are said once to have no log. One month is said in words and not drawn. The bars' label and the copied text say the
   same. Where the grower left the log's own span out, the words are "no log shown for the other months".
4. **Where each grows wild.** Where several plants share the everyday name typed, each row in both searches says where the plant
   is native, in place of its count; so does the name box on Growers, for an older name too. Two long regions are cut to the
   first and a count, so no row grows by a line.
5. **A report says something.** The record alone (how it was raised, when it was got, a count of lines) was taken on to Post. It
   now needs words, what went wrong, the time it stood there, or a loss. The form's Preview and the server's post use one rule
   (`src/lib/growers/says.ts`); `checkReport` is as it was.
6. **Growers on a phone.** "Write from memory" opened under the foot of the screen. Opened by a press, its box comes to the middle
   of the screen with the cursor in it. The button inside is "Go on". "My reports" stands in the open.
7. **The card on a species page.** Its three lines are links, each to its own report, 44 px high on a phone. "From growers" opens
   with those three among its reports (`cardThree`), so a loss on the card is in the section. The third is no longer hidden on
   a phone. An order the reader picks is that order alone.
8. **News for a writer.** That a report needs a line more, or a correction, was said once. It is now said on My plants and Growers
   until the report is posted again, withdrawn or put away, and a report taken down is said the same way. That one is up is
   still said once. What is kept is in the collection's record (`reports-seen`), so it syncs.

Tests: `r431a-reports.test.ts` (12 of 13 failed on b2741a37; the 13th holds a whole year's words as they were),
`r431b-reports-mounted.test.ts` (6 of 6 failed), `r431c-reports.spec.ts` (all failed). Changed because what they assert is meant
to change: r424a and r424b 3 (news said once), r406b 2 (the refusal's words),
r161a 2 (two reports on a phone, now three). r424b gains 2b: the card's links, the loss in the section and Growers' memory box. Given words, since a report without any is now
refused: r141b 3, r161a, r163a, r187b.

Known: on Growers, which the server draws before the collection opens, a kept line of news comes in as the collection opens and
moves what is under it, as news did before.
