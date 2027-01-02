# Round 468: 1,735 more published guides, and a guide that warns of poison first

The owner asked for cards through the night of 2 January 2027 (UTC) and one review in the morning. The reviewer's reply 165 passes those of the eight sources already in use, with its changes; the owner said yes to their going live. The cards from twelve new sources wait for the reviewer's own reading and are not in this round.

| Source | Cards |
| --- | --- |
| San Marcos Growers | 833 |
| PROSEA Handbook | 244 |
| University of Florida, Gardening Solutions | 227 |
| PROTA Handbook | 164 |
| Iowa State University Extension | 120 |
| Henry Shaw Cactus and Succulent Society | 94 |
| Royal Horticultural Society | 49 |
| Chicago Botanic Garden | 4 |

- Each was written by one reader, an AI agent, and checked row by row against its page by another.
- **Every card was then read once more, each row alone** (reply 165): a row had lost its sense where a noun had gone ("hardy to 25 degrees F; rebounds after colder"), or a word stood for nothing on the card ("the same three"). 174 cards were mended for it, 41 live ones among them, each against its page where the card alone did not settle it.
- **Three rows at least, whoever the source,** "Poisonous" counted. Twenty cards had two. Most gained a row their page gives.
- **Use as a fish or arrow poison** is now said under "Poisonous", with the part where the page names it and never the method. The pages of the two tropical handbooks were searched by program for it. Twenty-two cards gained it, seven of which had said nothing of a danger; thirty now say it. Five more pages name an arrow poison whose cards already say the plant can kill, or is toxic in all its parts, and have no room for it (*Acokanthera oppositifolia*, *Ficus sur*, *Gloriosa superba*, *Gomphocarpus fruticosus*, *Sorghum bicolor*).
- **No row for a test on animals** with no warning to people (*Lepidium sativum*).
- **The US federal noxious weed list** (7 CFR 360.200, read on 2 January 2027) was compared with every card through Kew's synonyms. One live card is on a listed plant, *Melaleuca quinquenervia*, whose guide already says so second. *Ipomoea aquatica*, *Solanum torvum* and *Neyraudia reynaudiana* (listed by the state of Florida) are shown by the reviewer's ruling, each with its page's own warning second.

## Taken out

- *Daubenya* and *Massonia*, by Paul Cumbleton, live since round 462: the Scottish Rock Garden Club's site says nothing on it may be used without prior permission. A unit test refuses that site. Nineteen other sources were searched by program for words of that kind; none was found that bars any use of the site at all.
- *Fockea* (Hess, 2014), live since round 463: two rows, and its page has no more growing advice. Five cards meant for this round stayed out for the same reason.

## The code

- **Order.** A guide with a "Poisonous" row stands before the others, however old; then guides to the plant, then those to its genus, the newest first. /about/how says so in one sentence.
- **A closed guide says its warning** whole and in ink, on the first line under its name, before its mix and its water (Design's reply 46). Test 5b, and r462b 5 in the browser.
- **The line to a genus's guides counts only guides to the whole genus.** One about part of it alone (azaleas, garden salvias, one section) has `part` in its file and says what it covers; 51 of the 214 genus cards have it. It still stands on the species it names and on the genus's page.
- **Licences.** PROSEA's and PROTA's cards name CC BY-NC-SA 3.0 NL, with a link; a source whose terms ask for its own words of credit has them (`SOURCE_TERMS`).
- **Cards are read when a page asks for one.** They were all parsed and checked as the server started, which at 892 cards took 90 ms of every start on the PC; they are now held as text. The unit tests still check every card (`r468a-published-lazy.test.ts`).
- **Words.** On /about/how: nothing the searches find is read, quoted or counted; a published guide from one of those sites is separate. The species page says it takes nothing from the searches.
- The guides' browser test named *Copiapoa cinerea* as a plant with none; the test now looks for such a plant itself.

2,164 cards on 2,386 species' pages, 214 of them to a genus and 462 with a "Poisonous" row.

## Checks

- svelte-check: no error. Unit tests: 12,687 passed, 14 skipped, none failed.
- In the browser, in Chromium, WebKit and Firefox and their phones: 773 passed, 4 skipped, and one test failed in all five: the guides' spec looked for a plant of the test site with two guides that warn, and its five plants have none. It now puts the line as the page writes it into a guide that does not warn, and reads its colour; 21 of 21 passed after that, and the budgets (26 of 26 with the guides' spec) on the last build. Between the two builds only cards changed.
- On round 467's code the new tests fail as their words say: eleven unit tests and the browser test.
- Looked at as drawn on the real corpus, at 390 and 1280 px: *Setaria italica* (two guides, the older one warns, and stands first and open) and *Jatropha curcas* (two closed guides, each with its warning in ink).
- The species page's first download has 1,175 bytes to spare under its ceiling.
- What the checks found in the cards: one row a word over its limit, and one card left with two rows; both mended before the last run.

## GitHub's first check

On 1910b8dd one browser test failed, in Chromium and on the phone: `r106b 1` names the sections of *Copiapoa cinerea*'s page one by one, and the plant gained its first published guide in this round (*Copiapoa*, Watt, 2006), so its row now has "Published guides 1". `r87s2` names the same row and would have failed the same way. The page is right; both tests now expect the guide. The PC's run before the push had left them out, since neither names a guide. Before the second push every browser test that opens this plant's page was run.
