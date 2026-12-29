# Round 441: rain on the high plain of the Andes, on both sides of Chile's border

29 December 2026. The reviewer's replies 141 to 143. Not live.

## The gauges

At all 35 rain gauges read on the high plain, at 3,400 m or higher from 16.5 to 22.1° S, CHELSA gives more than the gauge averages over 1981 to 2010, each gauge with 15 years or more behind every month.

- **Chile, 30**, from round 414's table (CR2), CHELSA over the gauge: Visviri 1.8, Villa Industrial (Tacora) 1.4, Humapalca 1.5, Alcerreca 2.2, Caquena 1.5, Pacollo 2.2, Cotacotani 1.6, Putre 2.7, Parinacota Ex Endesa 1.9, Chucuyo Reten 1.7, Chungara Ajata 1.8, Chungara Reten 2.4, Guallatire 2.3, Chilcaya 1.8, Enquelca (Ex Caraguano) 3.4, Colchane (T. Isluga) 2.7, Chuzmiza 2.9, Cancosa 2.3, Lagunillas (Pampa Lirima) 2.5, Huaytani 3.0, Coyacagua 2.3, Coposa 2.7, Copaquire 4.1, Ujina 2.5, Ollague 3.8, Cebollar 4.1, Ascotan 5.0, Conchi Viejo 2.7, Ojos San Pedro 5.1, Inacaliri 3.0.
- **Bolivia and Argentina, 5**, from NOAA's GHCN-Monthly v4, read on 29 December 2026: El Alto 1.5 (659 mm; CHELSA 1,014), Potosí 1.7 (386; 644), Oruro 2.0 (408; 812), the centre of La Paz 1.8 (557; 1,013), La Quiaca 1.5 (356; 550).

Reply 142 read the five with nine of Chile's, those under twice. They had been picked by their answer: five more on the same stretch read 2.2 to 2.7 times. So the sheet gives all 35.

## The rule (`src/lib/climate/rain-gauges.ts`)

A cell over the border counts with the cells of Chile's strip (round 414) where all four hold, and a page with half or more of its cells so is marked:

1. It lies at 3,400 m or higher, from 16.5 to 22.1° S, in Bolivia or north-west Argentina. Not in Peru, whose gauges we have not read.
2. It lies in the Central Andean dry puna, puna or wet puna on the map of ecoregions. All 35 gauges do. Height alone also took cells in the dry forests and Yungas to the east, where no gauge at this height stands and two lower ones disagree (Sucre 1.07 times, Cochabamba 2.14).
3. Both sides of the border are counted together. Cells in the strip's stretch with no gauge are not counted for it.
4. The page's year is not over 1,330 mm. The most CHELSA gives at a gauge there is 1,014 mm, and at a cell touching one 1,330.

A page the strip marks alone keeps its mark and its words. A page marked by the plain carries `climate.gaugePlain`, and has the plain's words on its card, on its sheet and in Compare. The builder asks the rule of the cells it reads; without the ecoregion map it says nothing of the plain. No figure is changed.

## The pages

541 pages could meet the rule: those native to Bolivia or north-west Argentina whose cells' middle height is 3,300 m or more, or that also grow in the north of Chile. Their records were read again from the GBIF files; 537 gave a climate, and the other four are plants of low ground nearly everywhere (*Lepidium didymum*, *Triglochin palustris*, *Juncus bufonius*, *Avenella flexuosa*).

**17 pages are marked:** *Aa weddelliana*, *Adesmia spinosissima*, *Aylostera steinmannii*, *Azorella compacta*, *Baccharis tola*, *Chenopodium pallidicaule*, *Cumulopuntia ignescens*, *Cumulopuntia rossiana*, *Echinopsis pentlandii*, *Echinopsis tarijensis*, *Junellia minima*, *Leucostele atacamensis*, *Mutisia ledifolia*, *Neowerdermannia vorwerkii*, *Nicotiana undulata*, *Parastrephia quadrangularis*, *Salicornia pulvinata*. All 17 came out as the page has them. *Oenothera elongata* and *Leucostele tunariensis*, at 1,803 mm, are left out by the limit. Chile's marks are as they were.

24 pages read with other records than the page was built on, and none of them is marked. Five of those lie near the line (*Aylostera pygmaea*, *Cumulopuntia subterranea*, *Echinopsis ferox*, *Echinopsis pugionacantha*, *Hemionitis pruinata*). The quick reading had kept records filed under names Kew gives to another plant, which the builder leaves out. Read again without those, all five came out exactly as their pages have them, and none is marked. The marks go up with the first upload after this round is live.

`scripts/dev/r441-plain.ts` writes the two fields on pages already built, by the builder's own reading of their own records, and nothing else.

**Tests:** r441a (its head says what failed before); r414a holds Chile's pages as they were; r439c's line on How it is made has the new words.

**Round 440** went live on 29 December 2026, 13:22 UTC (8:22 am Eastern): main c6169eb4, version e1d293c3-64fb-4056-917d-27beaf210a2f, live check 27 of 27. GitHub's first run of this round stopped on one test's own fault (docs/GATE-FAILURES.md).
