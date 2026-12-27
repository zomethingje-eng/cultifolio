# Round 428: a climate is read from wild spots, not records (27 December 2026)

The reviewer's replies 132 (B1) and 133, and Design's reply 32.

1. **The word.** A page keeps one record for each coordinate to three decimals (about 100 m), and `climate.records` counts those. Every sentence that gives that count now says so: "from 3 wild spots", "3 wild spots: too few for a zone", "species with a habitat climate from 12 or more wild spots". That is the Cold card, "How we know", the tiles, rows and search, Related, Compare, the frost list, the year's chart, the share card, the sheets, the head's description, Browse and the genus sheet. No count and no rule changed.
2. **Said once, on /about/how:** "A spot is one coordinate to about 100 m, however many records stand there", that the cold is read at one of them, and that a spot placed only to within 30 km is a coordinate as written.
3. **What stays "records":** the counts of what was left out and why, the flowering's observations, the 2,000 drawn from a download, records in cultivation, and the records of a page where none is placed well enough.
4. **The CSV's column** keeps its name, `record_count`, so a saved sheet still reads; its meaning says spots. The dossier's field keeps its name too.
5. **Search.** The last row of the box says "with photographs" where a plant in the box has any (Design, on a photograph beside each result: no, there is no room there for its credit).

Checked on the way: CHELSA's days of snow hold a value in every cell of all 55,954 pages that give them, real zeros among them, so they have no fault like the freezing crossings' (round 427).

**Before it went live.** Rounds 426 to 428 went as one update: GitHub's first run of 426 and 427 (b9c988dc) failed on three things.

- r156a and r106c, which hold that no figure leaves a page, did not know "300 spots" for "300 records". The figures are all there; both read the two words as one.
- **r331a 1, Firefox:** the bar moved 2 px as its face landed, on about a third of loads against one in twenty on the live version, measured side by side. The cause was on the page opened before it. Since round 426 a page drawn on the device shows its placeholder ("Opening your plants…"), which the live version meant to and did not, and the placeholder was set in the site's web face, so it asked for that face before the page did; the next page then drew its first frame in the stand-in. The placeholder is now in the system's letters: 1 of 30 loads, live 1 of 30. Two earlier guesses were wrong and were taken out: the rule left out of the server's pages, and the old rule kept there. The rest is the live version's own (3 of 20 runs of the test fail there): a face on its way at the first frame, allowed 3 px in r331a 1 to 3 as r331a 4 tells it apart.
- **r184b 1, Firefox:** a press on a row of the search box opened nothing when the answer came between the press and the release, since the rows moved. The answer now waits for the release (r428b).
- Before the second push: every spec that opens the search box (214, Chromium) and every spec that speaks of records (209, Chromium), r331a 1 ten times and r184b 1 twenty times in Firefox, r331a, r426a, r428b and r280a in three engines. Two tests held the old word, and Compare's row still said "Records its climate is read from": it is "Wild spots its climate is read from".
- GitHub's run of 64d7f87c passed but for one sentence, in every engine: r196b 4 holds the Questions page's words to the page it links, and /about/how read "fewer than 12 spots" for "fewer than 12 wild spots". Mended; every spec that opens /about/how or /about/questions passes (416, Chromium).
