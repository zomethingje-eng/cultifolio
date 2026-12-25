# Round 396: the front page, search, Settings and Compare (24 December 2026)

From the three outside reviews of 24 December 2026, each item checked in the code of af98cffc first.

## Search

**What was wrong.** An everyday name was matched word by word, so "snakeplant" found only a page whose name is written so: *Nassauvia serpens*, recorded in cultivation once. A misspelt name was ranked by the letters, not by the name meant: "spidr plant" put a second *Chlorophytum* before the spider plant. "peace lilly" was read as a misspelt genus and answered as "Peuce lilly", which nobody typed. "lilac" gave *Melia azedarach*, headed "Lilac", before *Syringa vulgaris*, headed "Common Lilac".

**Now.**
- A name typed closed up, or with a space its name does not have, is that name: the whole name and the whole query, six letters or more. No new key file: the words closed up begin with the name's first word, whose file the corpus already has.
- A similar spelling is ordered as the name nearest to it is, the species most recorded in cultivation first.
- "Common X" as a page's headline is X.
- An everyday name a letter out is not read as a genus.
- A one-word name a species shows below its headline gives way to a genus with three headlines that end with it: "airplant" stays a *Tillandsia*.
- An older name that two or more listed species share says so in the box, and Enter opens the list, not the first of them.

**Measured** with the route itself over the live corpus aa32041e4090b35b (73,372 species), before and after. 248 queries: 34 have another first answer; 4 keep the species and no longer say a wrong reading ("peace lilly" as "Peuce lilly"); both are below, with 33 that are the same. A wider run over 1,492 everyday names, spaced and closed up: 457 changed. Four of them are not closed up: "lilac"; "peony", now *Paeonia officinalis*; "morning glory", now *Ipomoea purpurea*; and "milkweed", now *Asclepias syriaca* ("Common Milkweed", 4,110) where it was *A. tuberosa* ("Butterfly milkweed", 8,858). Files read for the 248: 2,265 before, 2,017 after; for the 1,492: 31,410 and 8,667. A misspelt name can read up to 15 files more than before; the most any query reads fell from 187 to 48.

"rose of sharon" is unchanged, as asked (the owner's list). "willow" is right in neither: no page is headed "Willow".

| Typed | First answer before | First answer after |
|---|---|---|
| snakeplant | Nassauvia serpens (Snakeplant; 1) | Dracaena trifasciata (Snake plant; 28506) |
| spidr plant | Chlorophytum krookianum (Giant Chlorophytum; 8) | Chlorophytum comosum (Spider plant; 17428) |
| spiderplant | Cleome houtteana (Pink queen; 5328) | Chlorophytum comosum (Spider plant; 17428) |
| peace lilly | Spathiphyllum wallisii (Peace Lily; 14115), read as "Peuce lilly" | Spathiphyllum wallisii (Peace Lily; 14115) |
| peacelily | Prunus persica (Peach; 17723), read as "peac" | Spathiphyllum wallisii (Peace Lily; 14115) |
| lilac | Melia azedarach (Lilac; 11272) | Syringa vulgaris (Common Lilac; 31762) |
| christmascactus | Christia obcordata (Swallowtail plant; 45), read as "chri" | Schlumbergera truncata (False Christmas cactus; 6802) |
| prayer plant | Pleiostachya pruinosa (Prayer plant; 16) | Maranta leuconeura (Prayerplant; 3638) |
| nerve plant | Moehringia trinervia (Three-nerved Sandwort; 8) | Fittonia albivenis (Mosaic-plant; 2007) |
| zzplant | nothing | Zamioculcas zamiifolia (ZZ Plant; 9812) |
| moneytree | Pachira glabra (French-peanut; 1453) | Pachira aquatica (Guiana-chestnut; 4098) |
| rubberplant | Cryptostegia grandiflora (Rubber Vine; 385) | Ficus elastica (India Rubber Fig; 13108) |
| aloevera | Aloe vera (Aloe; 40042), read as "aloe" | Aloe vera (Aloe; 40042) |
| birdofparadise | Strelitzia reginae (Bird-of-paradise; 18332), read as "bird" | Strelitzia reginae (Bird-of-paradise; 18332) |
| stringofpearls | Striga asiatica (Asiatic witchweed; 12), read as "stri" | Curio rowleyanus (String-of-beads; 1765) |
| lavander | Lavandula pedunculata (Spanish lavender; 580) | Lavandula angustifolia (Garden Lavender; 20228) |
| sun flower | Clerodendrum paniculatum (Pagoda-flower; 1922) | Helianthus annuus (Common sunflower; 18327) |
| daffodill | Narcissus × incomparabilis (Nonesuch daffodil; 163) | Narcissus pseudonarcissus (Daffodil; 11677) |
| japanese mapel | Premna microphylla (Japanese premna; 32) | Acer palmatum (Smooth Japanese maple; 54118) |
| gralic | Crateva adansonii (Sacred Garlic Pear; 393) | Allium sativum (Garlic; 1710) |
| rasberry | Rubus illecebrosus (Strawberry raspberry; 130) | Rubus idaeus (Raspberry; 4226) |
| bannana | Musa ornata (Flowering banana; 753) | Musa acuminata (Edible banana; 7206) |
| avacado | Persea caerulea (Wild avocado; 32) | Persea americana (Avocado; 14991) |
| africian violet | Streptocarpus saxorum (False African-violet; 419) | Streptocarpus ionanthus (African violet; 2178) |
| venusflytrap | Strobilanthes auriculata (1925), read as "venu" | Dionaea muscipula (Venus flytrap; 3792) |
| crownofthorns | Nothoscordum bivalve (Crow-poison; 97), read as "crow" | Euphorbia milii (Christ plant; 40973) |
| fox glove | Dalea leporina (Foxtail dalea; 11) | Digitalis purpurea (Common Foxglove; 6406) |
| snap dragon | Paulownia kawakamii (Sapphire Dragon Tree; 13) | Antirrhinum majus (Snapdragon; 11105) |
| dragontree | Paulownia fortunei (Dragontree; 54) | Dracaena draco (Dragon tree; 3697) |
| umbrela tree | Ficus umbellata (Umbrella Tree Fig; 26) | Magnolia tripetala (Umbrella Magnolia; 1169) |
| sagauro | Euphorbia aeruginosa (Miniature Saguaro; 65) | Carnegiea gigantea (Saguaro; 30093) |
| joshuatree | Yucca brevifolia (Joshua tree; 167), read as "josh" | Yucca brevifolia (Joshua tree; 167) |
| desertrose | Thamnosma montana (Mohave desertrue; 7), read as "desertr" | Adenium obesum (Desert-rose; 17337) |
| calla lilly | Zantedeschia elliottiana (Golden arum-lily; 162) | Zantedeschia aethiopica (Calla lily; 13079) |
| waterlilly | Nymphaea ampla (Dotleaf waterlily; 356) | Nymphaea alba (European white water-lily; 2269) |
| lilly of the valley | Convallaria pseudomajalis (American lily of the valley; 63) | Convallaria majalis (Lily of the valley; 4553) |
| boxwood | Schaefferia frutescens (Boxwood; 12) | Buxus microphylla (Littleleaf boxwood; 6789) |
| willow | Salix magnifica (19) | Salix schwerinii (Common willow; 40) |
| snake plant | Dracaena trifasciata (Snake plant; 28506) | the same |
| spider plant | Chlorophytum comosum (Spider plant; 17428) | the same |
| peace lily | Spathiphyllum wallisii (Peace Lily; 14115) | the same |
| pathos | Epipremnum aureum (Devil's ivy; 25705), read as "Pothos" | the same |
| pothos | Epipremnum aureum (Devil's ivy; 25705) | the same |
| tomato | Solanum lycopersicum (Tomato; 28223) | the same |
| Welwitschia | Welwitschia mirabilis (Angolan Welwitschia; 260) | the same |
| Welwitscha mirablis | Welwitschia mirabilis (Angolan Welwitschia; 260), read as "Welwitschia mirablis" | the same |
| mamilaria | Mammillaria elongata (Golden star cactus; 2021), read as "Mammillaria" | the same |
| sansevera | Dracaena trifasciata (Snake plant; 28506), read as "Sansevieria" | the same |
| christmas cactus | Schlumbergera truncata (False Christmas cactus; 6802) | the same |
| Notocactus leninghausii | Parodia lenninghausii (716) | the same |
| rose of sharon | Hypericum calycinum (Rose-of-Sharon; 3568) | the same |
| jade plant | Crassula ovata (Jade plant; 25270) | the same |
| money tree | Pachira aquatica (Guiana-chestnut; 4098) | the same |
| airplant | Tillandsia stricta (Upright airplant; 106) | the same |
| air plant | Kalanchoe pinnata (Cathedral bells; 2768) | the same |
| aloe verra | Aloe vera (Aloe; 40042) | the same |
| copiapoa cinera | Copiapoa cinerascens (3) | the same |
| lithops lesleyi | Lithops lesliei (88), read as "lithops lesl" | the same |
| Senecio rowleyanus | Curio rowleyanus (String-of-beads; 1765) | the same |
| Aloe variegata | Gonialoe variegata (Partridge breast aloe; 136) | the same |
| fiddle leaf fgi | Ficus lyrata (Fiddle-leaf Fig; 7350), read as "fiddle leaf" | the same |
| hens and chicks | Sempervivum tectorum (House-leek; 4912) | the same |
| monstera | Monstera deliciosa (Swiss cheese plant; 14641) | the same |
| monstera delicosa | Monstera deliciosa (Swiss cheese plant; 14641) | the same |
| swiss cheese plant | Monstera deliciosa (Swiss cheese plant; 14641) | the same |
| sunflower | Helianthus annuus (Common sunflower; 18327) | the same |
| daffodil | Narcissus pseudonarcissus (Daffodil; 11677) | the same |
| fuschia | Halleria lucida (Tree Fuschia; 236) | the same |
| cofee | Coffea arabica (Arabica Coffee; 6919) | the same |
| venus fly trap | Dionaea muscipula (Venus flytrap; 3792) | the same |
| desert rose | Adenium obesum (Desert-rose; 17337) | the same |

## The front page

- "Look up a plant" puts the cursor in the search box; without scripts it is a link to it.
- The rows of the box name their sources, on a phone too, and so do the two tiles that draw figures (a phone's tiles draw none): "Lows NASA POWER · rain CHELSA". A row's rain says "of rain a year".
- While no grower's report is published, one clause under the box says "Growers' reports are just opening." It goes with the first.
- Back keeps the words typed. A line that said the last words matched nothing goes as soon as others are typed.
- The plant card's record low says which night, over how many years, at one typical spot, and NASA POWER.
- The headline is one step smaller from 1,000 to 1,099 px, and a little smaller again from 900 to 999, where it ran under the card.

## Settings

A town comes first; the coordinates are in a fold. The answer stands beside the button pressed: "Set: Melbourne, Victoria, Australia (southern hemisphere)". With a location set, the hemisphere is a sentence that says what the location gave, with a way to clear it; without one, the three choices stand as before. The town's region and country are kept on the device with the name.

## Compare

- Rain by month under the temperatures, each habitat's own months, one mark a plant as well as a colour, with its table.
- Two rows: the height where the plant grows, and the records its climate is read from ("from 127 records", and "few records" under the page's line).
- "Fog, dew and shade are not measured."
- Compare shows no zone, so nothing is withheld under twelve records.
- The pine pair is *Pinus caribaea* and *P. sibirica*. The Canary pine's weather cell is part sea. The rule now asks for a cell read as land at all 25 points tested, and /about/how says so. The calliandras pass it. *Copiapoa cinerea* on the front page has a cell read as 0.64 land; its pair is told by rain (CHELSA), which does not use the cell.

## The about pages

- Wind left the list of what is not measured, and fog and dew joined it. Units follow the browser's language, or the choice in Settings.
- /about/privacy names Cloudflare's check beside "no third-party scripts", says which views this site asks it for, and that Cloudflare "may also check a browser it takes for a program on another page".
- The fade at the edge of the pages' row no longer lies over a link once the row is scrolled.

## Two more places that read a name

- The import offers the species of an everyday name, and of an older name a letter out. It files nothing by either.
- /species/tomato says "tomato" is an English name of *Solanum lycopersicum*, not a genus the reference lacks.

## Left

**Back from Settings (item 7).** The plant's page is asked again because its answer depends on the units and hemisphere cookies (`vary: cookie`), and one of them has just changed. Showing the kept copy would show the old units. The bar at the top and `aria-busy` already mark a wait over 150 ms. No change.

**/about/how is close to its ceiling.** Its first download may be 225,280 bytes; af98cffc built 224,684. The search box grew on every page, and the new words took it over. The day of Kew's file now stands in a file of its own (kew-day.ts), so the page no longer brings every source's sentence with it: 224,550.

**The index step.** The stored best answers of the most common words are made by the same ranking when the index is built. They change at the next index step, not before; none is needed for this round.

**Tests:** r396a (search and the not-found page, 9), r396b (words, figures, import, pairs, 7), r396c (seven in the browser). On this round's code: 2,913 unit tests of the files that name what changed passed, 8 skipped; svelte-check 0 errors; r396c passed in Chromium, the phone, WebKit and Firefox.

## After the reviewer's reply 100 and Design's reply 18

- **No example rests on few records.** *Astrophytum asterias*, whose climate is read from 7 records, stood in the front page's pair and in Compare's first. *Rhipsalis baccifera* takes its place: 749 records in 741 grid cells, a weather cell that is all land, 1,969 mm of rain in an average year. Three of the front page's fifty stood on 3, 5 and 8 records (*Hibiscus syriacus*, *Aloe vera*, *Delonix regia*). The rule that makes the fifty now asks for 12, and r396d holds the pairs, the fifty and the search's examples to it.
- **A program is told why there is no zone.** `/api/dossier` gives `hardiness.usdaWhy` where the climate rests on under 12 records or the weather cell is under 80% land; `hardiness` was absent for both. /about/data says how to apply the rule to the Zenodo file.
- **Words.** "No grower's report is published yet." for "are just opening"; /about/how says lower ground was measured at coastal stations only, for the average coldest night only; Questions gives the coastal stations' result beside the mountains'; /changes gives the search's rule as it is.
- **Compare:** each chart's twelve months stand closed under "The figures drawn", both alike.
- **The month table on a phone** slides a column at a time, so no heading is cut through where it rests. The table never slid the page: r395c 3 now holds that, and the picture 513 px wide was the table's box captured whole.
- **The page slid 8 px in a narrow window.** Looking for the table's slide found another: with a scrollbar in the window, a species page's photograph, tabs and bands were as wide as the window and the scrollbar together. They reach the page's own margin now, at every width from 320 to 1,280 px (r395c 6).
- **Today says when it has no cold figure (the reviewer's reply 101).** Under the forecast it lists the plants whose habitat's coldest night is above the night to come. A plant whose species has no such figure was left out without a word whenever another plant was listed, and 422 species lose theirs with round 391. It is named now, "No cold figure for this species", with the reason one press away (r396e).
- **"No longer held…" keeps the focus.** Reached from Record, the box did not have it 2 times in 30, and 10 in 40 on a busy PC: it was drawn up to a quarter of a second after the press, and the focus had looked for it once and given up. `focusNext` now waits for what it is to focus, a second at most.
- **On the list:** "umbrela tree" gives a magnolia where most mean *Heptapleurum*.

## For /changes

- Search finds a plant by its everyday name typed as one word: snakeplant, foxglove as two words, stringofpearls.
- A misspelt or one-word everyday name now leads to the plant that has that name. Where several do, one called “Common” comes first, then the most often grown.
- An older name two species share says so, and Enter opens the list.
- Search rows and front page tiles name the sources of their figures.
- Settings takes a town first, and says which hemisphere it gives.
- Compare shows rain by month, the height where each plant grows, and how many records its climate is read from.
- The import offers a species for an everyday name, and still files nothing by itself.
- The privacy page says where Cloudflare's check may appear.

## After the first gate (25 December 2026)

GitHub's run on 9ff1c4a6 failed eight tests. Six held words the rounds had changed on purpose (r87 look 9, r98c 1, r106c,
r188b 1, r219b 5, r372a 5) and now hold the new ones. One found a promise not kept: Questions must say its answer as the
page it links does, and /about/how said the coastal result in other words (r196b 4); it says the same sentence now. Two
found a page that had grown:

- **The front page on a phone** had three lines where it had two ("No grower's report is published yet." came in front),
  5 px past the first screen's room (r379a 1). While no report is published a phone leaves out "Information to grow by, not
  instructions." there; the heading below the figures says it.
- **The trail at 360 px** ran to a third line beside a grower's report chip ("2 species in *Copiapoa*"; r364a 1, where another
  test's report was on the shared server). Beside a chip, that one or "You grow", a phone's trail is the names alone. No page
  has a report today.
