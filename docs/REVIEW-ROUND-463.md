# Round 463: thirty more published guides, a warning row, and what Claude does said plainly

The reviewer's replies 158 and 159 of 1 January 2027. The owner approved the sources, the change from approving each card to approving each source, and the new words about Claude. The reviewer read all thirty cards, eleven of them against their pages, and passed them once the changes below were in.

## The cards

- Fifteen from the Henry Shaw Cactus and Succulent Society and fifteen from the University of Florida's Gardening Solutions. Each was written by one reader, an AI agent, and checked row by row against its page by another; the check changed eleven. The cards recut after reply 159 were checked again.
- One is left out: a guide to *Pachypodium succulentum* whose page contradicts itself on water in winter. *Ibervillea tenuisecta* takes its place.
- Every plant is Kew's accepted name with no second record of the same spelling. Two guides titled for a species give advice for the genus (*Adenium*, *Uebelmannia*) and are genus cards, on the genus's page and on the one species each names.

## What a card now holds

- "Poisonous", first, in the source's words: a warning, never a treatment. On *Aesculus pavia*, *Philodendron hederaceum*, both *Adenium* cards and *Cyphostemma* (its berries). /about/how says a card gives the warnings its source gives, and that no warning does not mean a plant is safe.
- Where its advice was written for ("Written for Florida.") or, where the page does not say, where its source is ("A source in St. Louis, Missouri."). `faults` holds a card to exactly one of the two. "Listed there as ..." where the page's name is not ours.
- "Propagation" for "Sowing", since the row holds cuttings, offsets and division too.
- From a page with no open licence: seven rows at most, about eighty words, two phrases to a row, "Poisonous" left out of the count. `faults` refuses more than 7 rows, 85 words or 2 phrases.
- "Drawn from other guides, which the page lists." where a page lists its sources: *Operculicarya*, *Ariocarpus* and *Sinocrassula*. Pages that only point to other sites for more reading are not marked.
- No hearsay from unnamed websites.
- UC Davis's card on *Welwitschia*, live with eight rows, has seven: its tip is out (reply 160).

## What the site says about Claude

- The front page: it also finds and shortens the facts in published guides, which are checked against their pages. A line on a plant's page is one of four things, no longer three; the fourth, a row from a guide, is shown from the day's plant where it has one. /about says the same, in the paragraph on who makes the site too, and its list of what the site does not do says that published guides are shortened from their sources, not written (reply 160).
- /about/how: Claude picks each row and cuts it short, and a second pass, also by Claude, checks it against the page.
- The three sentences that said nothing about a species is written for its page "apart from credited quotations" now name the rows of published guides too. On a plant's page only where it has one.
- The reviewer asked that "gives no care advice of its own" be taken out of /about/how. Round 462 took out the last of it; it stands nowhere on the site, looked for on this commit.

## The terms of the two sources

The University of Florida's Gardening Solutions has no page of terms for copying, and its robots.txt bars nothing. The Henry Shaw society's pages were read in round 462. Short facts and a link, as for any page that is all rights reserved.

## Checks

On the PC: svelte-check, no error; every unit test on the last text, 5,677 passed and 7 skipped. The plant's page 1,117 bytes under its script's ceiling.

In the browser, 922 specs in Chromium, WebKit and a phone of each, and the front page's and the growers' in Firefox. One failed in all four Chromium and WebKit projects: r462b 4 read the first large paragraph of the front page, which belongs to another section. The test was at fault and reads its own section's now; it passed in every engine, 16 of 16. The specs that open /about and /about/how were run again on the last build.

On 7a13e882, r462a 2d, 2e and 2f have no such rules to read, and r462b 4 finds three boxes and no row.
