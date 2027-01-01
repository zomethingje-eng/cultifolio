# Round 462: published guides under Cultivation, on the ten test plants

The reviewer's reply 156 of 1 January 2027; the owner's yes to the design, the words, the list of sources and the ten plants the same day. The reviewer's reply 157 and Design's replies 43 and 44 are built in, and Design has nothing against it. The owner has passed all ten cards, and said yes to it going live once the changes were in.

## What it does

- A section "Published guides" under the growers' own, on a plant's page that has one, and "Published guides to <genus>" on a genus's page for those written about the genus. A page with none has no section.
- A card is a file, `published/<id>.json`: author, source, year, address, licence, which pages, the day read, and its rows in a grower's card's order and words, with Sowing and Temperature, and "What can go wrong" for "What went wrong". A cut may not drop "can", "may", "tolerates", a time limit, a season or a condition (reply 157): every row was held to that rule, and five were mended. `faults` (src/lib/published/guide.ts) refuses a field it does not know, a row over 24 words, a card over 110, the name of a product that kills, and a page shown in full without an open licence.
- The section is drawn by the server (src/lib/published/html.ts), so a reader's first download carries no script for it: with a component of its own the species page was 1 kB over its ceiling.
- Order: guides to the species, then to the genus, each marked; the newest first, one with no year last. The first is open, the others closed; past four, "Show all".
- The card as Design's reply 43 has it: the source and its year head every guide, open or closed; a closed one gives its mix and its water whole, each on its own line, and says so where its seasons are southern. Open, a genus guide says whose it is above its rows, and that it does not name the species where it does not. At its foot: "Cut short from its own words", since a few joining words are ours.
- Once over both kinds, which follow each other, the reader's own notes after them: "Any growing advice here comes from growers and named sources, never generated." The same sentence stands for "The site gives no care advice of its own" at the top of a plant's page, on the front page and on /growers, since most pages have no guide.
- The growers' own section keeps the owner's order of round 149, nearest the reader's conditions, and opens newest first where the device holds none (it was from logs first). One guide is open and the others closed in the same shape; a guide of a plant that died is not the open one while another can be, and its closed line says the plant died.
- Other words, as reply 157 rules them: the front page's second paragraph, /about and its question on care advice, the houseplants list, and /about/how on published guides, on the order and on the line.

## What was read, and what was not

Read on 1 January 2027: the Henry Shaw Cactus and Succulent Society (nine guides, 2003 to 2019; eight are used, as one was by a beginner with the plant) and Wisley's Alpine Log on the Scottish Rock Garden Club's site (2007).

Left alone, as the sites refuse automated reading: the British Cactus & Succulent Society, and SANBI's PlantZAfrica. The UC Davis conservatory's server refuses programs too; the owner opened its *Welwitschia* page himself on 1 January 2027 and gave its text, from which that card's rows were taken. Its year, 2025, is the reviewer's reading of the page. Not fetched: Ursem 2004 in Sibbaldia, a file of 1.9 MB, which the owner is asked for first.

Ten cards, on six plants and five genera. The guide to *Othonna* stands on the genus's page alone: it does not name *Othonna clavifolia*, which Kew files in *Crassothonna*. The links of pages a program may not read are looked at by the owner himself, not by the twice-yearly check. None on Fenestraria rhopalophylla, Kumara haemanthifolia or Whitesloanea crassa; the last has no page on the site.

The sentence behind each row is kept outside the repository.

## Checks

On the PC: svelte-check, no error; the house rules; the plant page 1,006 bytes under its script's ceiling. 42 browser specs in Chromium and WebKit and nine in Firefox: all passed but one test of this round's own, 2b, which asked for *Welwitschia*'s genus page; a genus of one species sends its reader to the species' page, where the section stands. A unit test, r462a 2c, holds the rule in its place.

On c0a5672c, r462a has no module to read, and r462b 1 and 2 find no section.
