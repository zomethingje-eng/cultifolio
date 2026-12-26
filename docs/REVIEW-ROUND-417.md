# Round 417: a white page and plain labels, and the reviewer's mends to "Native where you live"

26 December 2026. Design's hand-off of the day (approved by the owner: a white page, plain-case labels, no stripe on the six cards)
and the reviewer's reply 114. One round, one push, on top of round 416. No figure changes and no page is built again.

## The look (light theme; the dark theme's colours are as they were)

1. **The page is white.** `--bg` #ffffff (was #faf8f3), `--sunk` #f4f4f3, `--rule` #dcdddb, `--rule2` #e8e9e7, `--kbd` #cdcecb, `--edge`
   #8a8c89, as Design tried them. With it the phone browser's bar, the installed app's ground and the loading page's bar.
2. **Capitals are for a label of one or two words.** Every label of 60 pages was read at 390 and 1,280 px with the folds open. One
   choice was made here: labels read together go one way, so a form, a row of tiles or a page's heads with one long label among them is
   plain throughout ("Medium" beside "What your record holds"). Still in capitals: a page's kicker, the six figures' names, a family, the
   months, small tags, and heads of one-word columns. No word changed.
3. **The six figures' cards** have the page's one-pixel border on all four sides; the names keep their colours. After Design's look (its reply
   27) the tiles of "How cold it gets" and a figure's sheet opened in the page have the same border, without their coloured edge.
4. **No cream is left.** A chip, a count and a growers' prompt had a pale cream ground and take `--sunk`. "From growers" on a species page
   stood on a cream band between two grey ones; in grey it would run into both, so its band is white. A report keeps the rule at its left:
   it marks a grower's own words.

First screens, before and after: the front page's plant card begins at 543 px on a phone (543), 84 px on a computer (84); a species
page's six figures at 588 and 469 (the same); Ohio's first row of names ends at 762 px
(786 in round 416): the longer sentences take one more line where a region's name is long, so the head's table and link give back 24 px on
a phone.

## "Native where you live" (reply 114)

1. **Kew's number** leaves out the species Kew marks extinct or doubtful in a region, and the page now says so: "Kew lists 2,032 species
   still native there", with the rule and the hybrids at the page's foot. Counted from Kew's file: Hawaii 1,326 native, 88 extinct there,
   1,238 on the page; the Cape Provinces 15,915 and 15,792; Great Britain 2,991 and 2,948, 483 of those hybrids.
2. "Native somewhere in Ohio, not necessarily near you", since some species are native in all of a region; "in this area" on a page above
   Kew's regions. A region with no species of Kew's (Bouvet I.) says that alone.
3. **A region larger than the place typed is not opened for the reader.** "Scotland", "Hong Kong", "Monaco" and "Czechia" give a row that
   says what takes them in; one press opens it.
4. **"United Kingdom" gives Great Britain, "without Northern Ireland", and Ireland, which "takes in Northern Ireland".** Reply 115
   showed where the parts are: the `also` of the site's own countries' table. Eighteen countries have such a part (Italy's Sicily, Spain's
   Ceuta and Melilla, Taiwan's Kinmen and Matsu); each part has its words (`PARTED`) or is named as left out (`PART_LEFT`: Clipperton, the
   Channel Islands, the U.S. outlying islands), and a test holds both to the table. Pakistan's places are named and no more.
5. A country and one of its regions of the same name (Spain, France, Japan and 20 others) were two rows alike; the region's says what it is
   without.
6. **/about/privacy** had a line on the box, inside the full detail; the page's own list now has one too, and both say the server does not
   keep the word. Read against the code: request logs are off, the page is counted by address alone, and its copy is the browser's.

7. **A region whose country is disputed is in neither side's total** (reply 115; the owner on Crimea: "neither country's total and keeps its
   own row and page"). The countries' table came from Natural Earth's borders, which give each to the side that holds it, so "Russia, the
   whole of it" counted Crimea. Found with it and done alike: Western Sahara in Morocco's total, now its own row alone, and the South China
   Sea's islands in China's. A record's position is read as before.
8. **"The whole country"** is said where Kew's regions of it are its own; "every region Kew counts it in" where they take in a neighbour's land
   (Solomon Islands, with Bougainville); and for India, Indonesia and Papua New Guinea, each without one region, "all but one of the regions Kew
   counts it in: without Bougainville" (reply 116), the number written from the count.
9. **"Kew counts it as"** only where the region is that country alone under another name (Tajikistan, Tadzhikistan). Jordan, Moldova, Malta,
   Bhutan and every other country of a shared region are "in" it: the table had given "as" to the country with the most provinces there
   (reply 116). No shared region's own row names one of its countries: Ukraine's said "Moldova", Palestine's "Jordan". "Lebanon" and "South
   Sudan" opened their region with no word of what else it holds; each is now a row that says so.
10. **A care group's page** says "The list is the site's reading of growers' practice, and the words are Kew's. Neither says what a plant needs."
    About 2,500 plants have their group from Kew's words since round 416.

## The e-Flora of South Africa's rights (the reviewer's reply 117)

Round 255's trial table quoted 4,983 of its sentences, and `size-lib.ts` said each citation was marked [CC BY]. 4,246 are; 708 are marked
"All rights reserved" and 29 have another mark or none. The trial's table is on the PC alone. Every sentence was looked for in the repository's
4,402 text files, in its species' page file and in that species' file of the Zenodo deposit of 24 December: none is in any. The reader now refuses a text whose own
citation is not marked [CC BY], and the line says so. No page changes.

## What GitHub's machines found (8407a44d, not a pass)

r360b 6 and r69p P4 in WebKit: out of capitals, the line over the front page's headline was one line in the web face and two before it
arrived, and what follows moved 17 px. On a phone it is held to 17rem, two lines in every face, as it was. The PC's run had not had these
two files in WebKit.

## A test that passed on its retry

r163a 2 waits for a report on the front page. r161a 3 ended by taking down every report on *Copiapoa cinerea*, that one too, so with the two
files side by side it failed each time (four fresh starts of four). r161a now takes down what it posted and no more. The site was right.

## Tests

r417a (unit: what sets capitals; the cream gone), r417b (browser: the walk, the cards, both themes); r415a and r415b widened; r87l, r190a,
r87u, r91a and r179a hold the new colours.
