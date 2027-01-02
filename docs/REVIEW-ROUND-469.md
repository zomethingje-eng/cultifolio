# Round 469: 1,557 published guides, from 23 more sources, the line on poison, and guides elsewhere

The reviewer read all 321 sample cards of the twelve sources, checked 21 against their pages, and passed the sources in reply 166 with six fixes, each to be searched for in the whole set. The owner said yes to their going live once the fixes are made and GitHub passes, and to the new words of the line on poison (2 January 2027).

| Source | Cards |
| --- | --- |
| Clemson University Extension | 259 |
| Australian National Botanic Gardens | 253 |
| University of Wisconsin Extension | 213 |
| Pacific Bulb Society | 117 |
| Ontario Rock Garden & Hardy Plant Society | 115 |
| Orchid Societies Council of Victoria | 68 |
| Ruth Bancroft Garden & Nursery | 66 |
| Hardy Fern Foundation | 43 |
| Vermont Hoyas | 37 |
| International Carnivorous Plant Society | 29 |
| Cyclamen Society | 15 |
| Bromeliad Society/Houston | 7 |

The other 335 came in the same round, to save a second gate: the first 30 (or fewer) of each of eleven sources, passed in reply 167 once its fixes were made, and the owner's yes to them of the same day.

| Source | Cards |
| --- | --- |
| The Institute for Regional Conservation | 30 |
| Department of Conservation (New Zealand) | 30 |
| Australian Plants Society NSW | 30 |
| Prairie Moon Nursery | 30 |
| Western Forbs | 30 |
| The Fritillaria Group | 30 |
| Auckland Botanic Gardens | 30 |
| Sinningia and Friends | 30 |
| Tropical Forages | 29 |
| World Agroforestry | 29 |
| Georgeson Botanical Garden | 29 |
| Royal Horticultural Society, for a warning another source's guide lacks | 5 |
| Held before for want of a Water or Mix row (two Australian, one PROSEA) | 3 |

## The reviewer's fixes to the eleven (reply 167)

- **What the soil must offer is not feeding.** 28 cards of the Institute for Regional Conservation: the words moved into the soil row.
- **Seed guides say so.** 29 of the Department of Conservation's cards say "Covers: growing from seed".
- **The Fairbanks trial.** 26 cards say it is one, and that each plant was watched for five years between 1989 and 1998; the paper does not say which five.
- **A wound is no poison.** The piercing seeds of *Heteropogon contortus* and the thorns of *Neltuma juliflora* stand under "What can go wrong". *Vachellia nilotica*'s row leads with the pods, and says the sheet does not name the animal.
- **The genus card for *Sinningia*** stands on all sixteen species it names, and says which could not be kept alive and which are growing again.
- **Three rows of advice, and a Water or Mix row where the page has one.** Six cards held for want of one are in. A closed guide with neither shows its first two rows.
- **A source silent on poison.** Where another source already used has a page that warns, its guide is written: *Helleborus orientalis*, *Lathyrus odoratus*, *Leucojum aestivum*, *Wisteria frutescens* and the genus *Euphorbia*, from the RHS. No page that warns was found for *Prunus serotina*.
- **The US federal noxious weed list** was matched against every card: *Cenchrus clandestinus* (kikuyu) and *Vachellia nilotica* are on it, and both cards have the warning second.

## The reviewer's fixes

- **A word said of some, given for all; an exception dropped; whose poison.** Every card to a genus and every card with a "Poisonous" row was read again against its page for these three: 298 cards, of which 33 were mended, most for an exception the page names. The row on *Gossypium sturtianum* gives both what the page says of the genus and how this species differs; that on the alliums stands, since the page says "hardy" of the genus.
- **Advice on buying, or on not collecting from the wild, is no warning against the plant.** It stands in its usual place: 18 of these cards, and 12 of those already on the site, where the same had been done.
- **A Water row that speaks only of the pot** is under "Mix and pot": two *Hoya* cards, of 37 read.
- **A capital at the start of every row.** The page has always given one; the files the reviewer read printed the words as they are held. Looking at it found that a row begun with "pH" was shown as "PH": mended.

## The code

- **The line on poison.** Where no guide on a page warns, and a guide to the genus or to another plant of it does, the page says so over its guides: "A guide to another plant of this genus warns that it is poisonous: *name*. No guide to this plant says either way." With several, the plant most seen in cultivation is named and the rest are counted. On a page with no guide to the plant the second sentence is left out, since there is none to say anything (the reviewer's reply 167), and the line stands under "Written for the whole genus, so not all of it may suit this plant.", which over it read as a doubt on the warning (reply 167 and Design's reply 49). A warning of pollen, dust, a use as medicine or a wound stays on its own card (`harm`). The list of plants is `warned.json`, written by `scripts/dev/published-warned.mjs`; r469b holds it to the cards.
- **More growing guides elsewhere.** Signed guides this site links to and has not shortened, last in the section, in no count: 30 to begin with, from The Adenium Pages, The Peony Society, the Cactus and Succulent Review and Andrea Cattabriga's papers. Ten more found were left out: some on plants Kew does not hold by that name, some on sites that refuse programs.
- **"Soil"** in place of "Mix and pot" on a guide written for plants on land.
- A card from New Zealand's Department of Conservation that speaks of sowing alone may have fewer than three rows.

## Postal codes, and two lines out of the menu

The owner, 2 January 2027: a ZIP code was the first thing typed into "Native where you live", and the box knew only states and countries.

- **The place search** (`src/lib/weather/place.ts`, `/api/place`) reads a postal code as one: the same code stands in several countries, so up to twenty answers are asked for, the codes alone are kept, and they are listed by country in the alphabet's order. None is guessed to be the reader's. The place is called by its town ("Tucson"), not by the code. With a country after it ("3000, Australia") a code gives one answer.
- **The town boxes** (A climate like yours, Native plants in flower, Settings, Today, "Where you grow" on a species page) say "A town or postal code". A space's form has one now; it had latitude and longitude alone.
- **"Native where you live"** takes a town or a postal code. A state or a country is matched in the browser as before. Another word is looked up only when Go is pressed, and each place found is offered, its own name first, with Kew's region it is in, worked out on the device. By a border the state in the place's name is taken over the point, which is two kilometres coarse. One place found opens its region. Without scripts the box takes states and countries, and says so.
- **The search at the top** leads a postal code to those two pages.
- **/about/privacy** says what each box sends, and when.
- **The menu and the front page's "More ways"** no longer hold "Native plants in flower" and "Houseplants", at the owner's word. The first page stands, and a region's page leads to it.
- **The Houseplants page is deleted**, with its list, its search row, its line in the sitemap and the script that made it (rounds 443 and 444), at the owner's word of the same day: it held the 136 species whose Wikipedia summary uses the word, which is no list of what is grown indoors. Its address leads to Browse. The search still offers no similar spelling for "houseplants" or "indoor plants", and none for a postal code.

## Checks

On this PC, 2 January 2027: svelte-check with no error; every card's file against the rules the tests hold it to (`faults`); the unit files on the guides, the place search and the house rules, 60 of 60 (the whole unit suite runs at the push); in Chrome's, Safari's and Firefox's engines, a desktop's width and a phone's, the specs of this round, of the guides, the menu and "Native where you live", and the pages' weight, 123 of 123; and, *Hesperocyparis lusitanica* having its first guide and being one of the five plants the test site holds, every spec that opens its page, 298 of 298 in Chromium. The species page's first download is 289 kB of its 290.
