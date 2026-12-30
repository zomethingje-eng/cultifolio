# Round 442: what three outside reviews of 29 December found on the site itself

29 December 2026. Jonathan's yes to both updates from the reviews (D321). The plant-data rules are round 444. It goes in one push with round 444.

Each finding was read in the code before it was changed. What was left, and why, is at the end.

## A. Light and the import

1. **A light reading keeps its amount when its unit changes.** The space's form opened in µmol/m²/s; choosing lux left the figure in the box as it was, and a box whose digits were the same was not written. 185 µmol retyped as 185 lux stayed 185 µmol, some 54 times too much. The figure is converted now, an untouched one keeps its stored value, and a typed one is written whatever its digits.
2. **No day's total without hours.** The Light card worked out a total from an assumed 12 hours. It shows the reading, with a way to add the hours.
3. **An import asks about plants typed in by hand.** Only plants an earlier import added were compared, so a sheet holding two hand-typed plants added both again.
4. **An import asks where only the supplier agrees.** Two undated seedlings of one supplier were read as one plant and the second left out. A line is left out by itself only where name, date and source are all given and all match a plant an import added.
5. **"Same plant" is kept with the plant** (`importKeySame`), so the same sheet does not ask again.
6. **An unfinished review is kept on the device** (the record `importDraft`), encrypted where the collection is, with Resume on the import page.
7. **The log's "Acquired from" follows the plant's source** however it is changed: in bulk, by a sheet, by a fill, and by the Undo of each.

## B. Words on where the cold is read

A page whose spot lies outside Kew's words for the range said so in one place and "a typical spot in the range" in others. Compare, the year chart, the plant's own page and "How we know" now agree with the note. A plant's page changes after the next index step, as its sheet holds the words.

"16 of 41 wild spots, inside Kew's native range" read as if 25 lay outside. It says "16 of the 41 wild spots in Kew's native range" (19,323 pages have such a line).

The comparison with a space names which night the habitat's mark is: its coldest, or its typical one.

## C. Reports, Today and loading

- A batch's report says "not covered" of nobody: an unticked box writes nothing, and an old `false` prints nothing.
- One plant's list of reports is titled by its everyday name, leads to its page and opens with those from records first.
- A resumed draft names what the plant's record has gained or changed since, each with a way to leave it out. A draft kept before this round says nothing of it.
- Growers has a box to find your plant by number or name, at more than eight plants.
- Today sets the forecast's highest day beside the hottest day in 100 at the habitats of the plants outside: two figures, no advice. We have measured the direction of error of nights alone on part-sea cells, so none is said of days.
- A page that lost a script opens itself up to three times in a minute, not once, and the 500 page has a button. With one script in ten lost for three seconds, 9 of 12 openings stood before and 12 of 12 now.
- After "I have it now" the species page says "In your plants". The problem form numbers a photograph as the opened one does. A red message goes when the entry is valid.

## D. The search, and small slips

- "Corn" gave the genus Cornus and "orange" the Orange Free State before any plant called so. A row that only begins with the letters goes under a species that has the word for a name.
- "Orange" offered Philadelphus, whose names are "mock-orange".
- "Geranium" offers Pelargonium under the genus Geranium. The rule: another genus whose names end with the word, five or more and 15% of all that do, recorded in cultivation as often as the genus typed or more. It gives Tropaeolum for "nasturtium" and Symphyotrichum for "aster".
- An older genus typed alone, such as Notocactus: Enter opens the list, the genus its plants are in now is a row, and each row's older name is the one with the plant's own epithet.
- The group "Ferns and mosses" holds eight fern families and no moss. It is "Ferns".
- Corrections lists the seagrasses' land climate and the four pages with another plant's photographs.
- A small country that is one region is named once.
- The privacy page says what the link under an opened photograph sends (nothing), and that the time of a report is kept.

## What the checks found

- An answer in an import's review was lost where the page was reloaded in the moment it was being written: the browser asks first until it is kept.
- "In your plants" came wider than "Add to wanted" and moved the buttons beside it when the collection opened. Both have the wider one's room from the first paint.
- In WebKit a second opening that was only slow was opened a third time. A later opening now waits five seconds and looks again before it goes.
- The browser run's filter "r442" matched the folder's own name and ran every WebKit test, over an hour, before it was stopped. Filters name the letter too (`r442[ac]-`).
- How it is made was 168 bytes under its ceiling: eight lines that said only what the screen shows are shorter or gone. The front page loads its one-line photographs offer when it is shown.

Before the push, with round 444 on top: the house rules and the type check; 214 tests in WebKit and 881 in Chromium, none on a retry.

## Left

- Rounding by Red List category, a currency for prices: decided before.
- A measured windowsill: one study of one city, whose glass is not known.
- "Sow seed" on a parasitic plant: it bears seed.

**Live** on 30 December 2026, 02:33 UTC (29 December, 9:33 pm Eastern), rounds 442 and 444 together: main 7c465cb3, version f43f7a92-c3e4-4646-9dc7-4b26f6b5d5e8, live check 27 of 27. GitHub's full check passed on the first run, nothing on a retry. The reviewer read both live (entry 131): they stand, with one mend, in round 443.
