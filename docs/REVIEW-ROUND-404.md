# Round 404: the doubt beside the number (25 December 2026)

Section 2 of what the two second-round outside reviews found, five things, each confirmed in the code. Rounds 398 and 401 had said that a low read in a weather cell part sea, or from fewer than 12 records, has no rank and "reads warm"; five places did not follow.

- **"Coldest record low first"** put a species read from three records at the head of Angola's list, with a low read in Rostov. The lows with no rank now follow the others, coldest first among themselves, and the species with none follow those. The pages of a long list, the CSV and the genus sheet are in the same order, and "Jump to" goes to the ranked lows. A line by the list, in that order alone, says a low is read at one typical spot in the species' range, that the spot can be outside the region (named on a region's page), and how many follow. The order by the coldest month's night is CHELSA's, across the range, and is as it was.
- **"Reads warm" beside the low** in the four places on a species page that left it out: the list of sections, the closed line of "How cold it gets", "Habitat in brief" and the one chart. One function gives the words (round 398's), with "from 3 records" where that holds. In the brief the records are a sentence of their own, two sentences on, and are not said twice. The chart's label takes the longest form that fits its panel; its key names the mark and its source. Two more of the same were found and mended: the low beside growers' tiles, and the Outdoors comparison's cold floor.
- **No rank for any of the six under 12 records,** and such a species is counted in none: 8,543 species. A weather cell part sea takes the cold rank alone, as before. The words say what is counted, "species with a habitat climate from 12 or more records". The page says in the bars' place "No bar under these figures: 3 records are too few to rank them among other species."
- **Compare** says "not marked: one of these reads warm" in a cold row it would have marked. A row that would not have been marked says nothing.
- **A half's share of the rain** is "59% of the twelve typical months' rain": it is worked from the months, not from the page's yearly figure. The season sentence on a plant's own page and the rule in the Rain sheet had the same fault, and say it the same way.

The species page's script stood 140 bytes under its ceiling before the round. The bars' words are now made by the page's server and sent as text, so the script carries none of them, and the page is under the ceiling again.

## What is left

- **The place's name on each row** of a list needs a field in the index (the typical spot's place, `climate.place`). It is not in this round.
- **The table of ranks** (`positions.json`) is made by the index step. Until that runs, a page with 12 records or more is ranked by the table as it was, which counted every species, and its words say so ("with a habitat climate here"). The table now says the fewest records it counted (`least`), and the words follow it. A page under 12 records draws no bar from either.

## Tests

`tests/unit/r404a-low-order.test.ts` (six), `r404b-low-words.test.ts` (nine), `r404c-ranks.test.ts` (six) and `tests/e2e/r404d-doubt.spec.ts` (two, on a phone too). `r401a` 5, `r361b` and the seven files that read "of the year's rain" read the new words. On a0e3518d, read from its code and not run there: each new test fails.

## For /changes

- In a list ordered by the coldest record low, species whose low reads warm or rests on fewer than 12 records come after the others, and a line says where a low is read.
- A species read from fewer than 12 records has no rank among other species for any of its six figures. Until now it had none for cold alone. 8,543 species.
- "Reads warm" now stands beside the record low everywhere a species page prints it out of sight of the warning, and Compare says why it leaves a cold row unmarked.
- "59% of the year's rain" now says what it is a share of: the twelve typical months, not the page's yearly figure.

Live 25 December 2026, 19:49 UTC, with rounds 402 to 405: commit 3975987c, version d8807c9b-5b4d-4356-9074-cc589700ad4f, corpus 21e0746c5f955fb3; live check 27 of 27.
