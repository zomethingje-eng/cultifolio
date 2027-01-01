# Round 465: another 152 published guides, from five more sources

The reviewer's reply 162 of 1 January 2027, on the first cards of each source. The owner said yes to their going live.

## The cards

| Source | Pages read | Cards |
| --- | --- | --- |
| Royal Horticultural Society | 30 | 30 |
| Iowa State University Extension | 30 | 31 |
| San Marcos Growers | 30 | 30 |
| Chicago Botanic Garden, Plant Evaluation Notes | 13 reports | 32 |
| PROSEA Handbook, Plant Resources of South-East Asia | 30 | 29 |

- Each was written by one reader, an AI agent, and checked row by row against its page by another. The RHS cards were all read a third time.
- **The RHS:** at most 500 cards in all, only for species with no other guide. A card has three rows or more, "Poisonous" counted, and its water or soil comes from a sentence of the page and not from its ticked boxes alone. One was dropped for that.
- **Iowa State:** a species grown as several crops has a card for each, headed by our page's name and then the crop. Its page on rhubarb gives no Latin name; the card stands on *Rheum rhabarbarum*, the page called "Garden rhubarb". Pawpaw and winter squash gave no card.
- **San Marcos Growers** is closed. Its pages stay up, so its links go first in the check made twice a year.
- **Chicago:** the cards say what care the trial gave, and the winter losses with the trial's years. Species only, never a cultivar's result as the species'. Two reports are by Mark R. Rudy and the rest by Richard Hawke. The report on *Rudbeckia* is a scan with no text and gave none.
- The five meadow rues Chicago collected in the wild have a card of their own, which opens with the report's words that none is recommended for gardens. *Thalictrum appendiculatum* is on neither card, since the report files it under *T. minus*.
- **PROSEA** is CC BY-NC-SA, so its cards are short facts and a link, on the editor's list of non-commercial sources. Each names its chapter's authors, its volume and its year. No yield, planting density, fertiliser amount, medicine or dose; a danger stays. A row on plants in pots says so, and so does the "Written for" line. The olive's card is written for Mediterranean climates, as its page is; the one on *Citrus* × *aurantium* is headed "bitter orange", since our page may be read as sweet orange too. Yarrow gave no card.
- **Autumn anemones** stand on *Eriocapitella*, where Kew files them; the card says they are named *Anemone* there.

## The rules

- **Invasive in a named place** stands second, straight after "Poisonous", with the places named, whoever the advice was written for (*Nandina domestica*, *Spathodea campanulata*, *Schinus molle*, *Melia azedarach*). The sunflower's page says it of weedy forms and not of the crop, so it stays below. Spreading in a garden bed stays under "What can go wrong". Every card's page was searched for such a warning the card left out, but UC Davis's, which no program may read: none was found.
- **A genus's card on species its rows do not fit.** All 42 genus cards were read again. 13 had a row true of only some of the species the card stands on, and now say which. *Dorstenia contrajerva* and *D. psilurus* come off the genus's card: its page names them for their uses alone, and its advice is for the succulent kinds. They have the link to the genus instead. *Agave attenuata*, *A. decipiens*, *Capsicum chinense* and *C. frutescens*, which their pages name, are added.

273 cards on 372 species' pages, 42 of them to a genus.

## Checks

- svelte-check: no error. Unit tests: 12,675 passed, 14 skipped. `r462a-published` 2j holds the crops' headings, the RHS's three to four rows and its limit of 500, and the place of a warning that a plant is invasive.
- In the browser, in Chromium, WebKit and Firefox: 767 passed, 4 skipped, none failed: the guides' spec, the budgets, offline, the first screens, and every spec that opens /about/how.
- The species page's first download has 1,073 bytes to spare under its ceiling.
- Pictures of the real pages read: *Brassica oleracea* (five crops), *Melia azedarach*, *Thalictrum minus* at 390 px, and the genus *Kniphofia* at 1280 px.
