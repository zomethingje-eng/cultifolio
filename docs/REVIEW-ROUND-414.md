# Round 414: rain in the north of Chile, beside its weather stations (26 December 2026)

The reviewer's replies 109 and 110. The rain a page prints is CHELSA's. On the driest coast on earth it is far too high, and the stations say so.

## The table

Every station of two Chilean sources from Arica to Illapel, beside the CHELSA cell it stands in. Both are averages for 1981 to 2010; each gauge has all 30 years.

| Station | Latitude | Height, m | Gauge, mm a year | CHELSA, mm | CHELSA over gauge |
|---|---|---|---|---|---|
| Putre | 18.20° S | 3,545 | 169.5 | 478 | 2.8 |
| Arica (Chacalluta) | 18.35° S | 63 | 1.6 | 31 | 19 |
| Azapa | 18.52° S | 365 | 0.7 | 48 | 70 |
| Codpa | 18.83° S | 1,870 | 14.4 | 170 | 12 |
| Lagunillas | 19.93° S | 4,020 | 133.1 | 337 | 2.5 |
| Coyacagua | 20.05° S | 4,013 | 127.2 | 289 | 2.3 |
| Iquique (Diego Aracena) | 20.54° S | 52 | 1.0 | 24 | 24 |
| Chiu Chiu | 22.34° S | 2,524 | 5.6 | 53 | 9.4 |
| Calama | 22.50° S | 2,272 | 5.9 | 31 | 5.2 |
| Antofagasta (Cerro Moreno) | 23.45° S | 113 | 2.5 | 26 | 10 |
| Peine | 23.68° S | 2,460 | 18.3 | 109 | 5.9 |
| *no station read* | | | | | |
| Copiapó | 27.30° S | 291 | 17.8 | 23 | 1.3 |
| Lautaro | 27.98° S | 1,110 | 42.2 | 148 | 3.5 |
| Santa Juana | 28.67° S | 560 | 52.3 | 81 | 1.5 |
| El Trapiche | 29.37° S | 300 | 49.3 | 105 | 2.1 |
| La Serena | 29.92° S | 142 | 86.7 | 131 | 1.5 |
| Ovalle | 30.60° S | 220 | 106.1 | 197 | 1.9 |
| Paloma | 30.70° S | 356 | 136.2 | 240 | 1.8 |
| Illapel | 31.65° S | 280 | 178.6 | 414 | 2.3 |

The sources: the Ministerio del Medio Ambiente's "Normales climatológicas" (December 2016), its volumes for Arica y Parinacota, Tarapacá, Antofagasta, Atacama and Coquimbo, and the Dirección Meteorológica de Chile's WMO normals for 1981 to 2010, held by NOAA's NCEI. All were read on 26 December 2026 with the owner's yes. Where both give a station they agree. The ministry's tables print each month of 1980 to 2015; the 1981 to 2010 mean is worked from those months.

## The rule (`src/lib/climate/rain-gauges.ts`)

- A page is marked **high** where half or more of the cells its climate rests on lie in Chile North (the map's own region) and north of 23.9° S. That is where CHELSA gives more than twice the gauge at all 11 stations.
- It is **none** where half or more lie from 23.9° to 27.3° S, where no gauge read stands. A strip never crosses ground with no gauge: it ends at the last station that agrees.
- South of Copiapó the ratio runs from 1.3 to 3.5 and nothing is said. Nothing is said of Peru.
- No figure is changed. How much less rain falls at a page's own places is not known.

## What the pages say

- **High** (24 pages): "reads high" after the year's rain wherever it is printed. On the Rain card: "Reads high: gauges in the north of Chile catch less". Its sheet has the reviewer's sentences, with the sources and the day. The page has no bar for its rain and is not counted in others' bars.
- **None** (25 pages): one paragraph on the Rain sheet, no mark.
- "Reads high" stands in: the six cards, "Habitat in brief", the descriptions a search engine prints, the shared card, the year's chart, the season's sentences, a search row, Related, browse (tiles, table, rows), the spreadsheet (a column, `rain_reads_high`), a genus's sheet, Compare (the row, its chart and its opening pairs), "Another species", the reader's own location, a hybrid's parents, From growers, a plant's page and Today's habitat months, and the front page.
- The month-by-month figures carry it once, at the head of the rain chart, not at each month.
- /about/how has the rule, the stations and the limits (`#rain-gauges`).

The 24: Atriplex atacamensis, Calceolaria stellariifolia, Chersodoma candida, Chuquiraga atacamensis, Cortaderia atacamensis, Diplostephium meyenii, Ephedra breana, Festuca chrysophylla, Haageocereus fascicularis, Haplopappus rigidus, Hoffmannseggia aphylla, Hoffmannseggia doellii, Maihueniopsis atacamensis, M. camachoi, M. conoidea, Mutisia hamata, Myrica pavonis, Neltuma alba, Oreocereus leucotrichus, Polylepis tarapacana, Portulaca philippii, Solanum chilense, S. lycopersicoides, Strombocarpa burkartii. They are the same 24 a border drawn by hand gave before: with the map's own shape no page moved.

The 25: Cleome chilensis, Copiapoa cinerascens, C. cinerea, C. desertorum, C. gigantea, C. longistaminea, C. marginata, Cristaria andicola, Croton chilensis, Deuterocohnia chrysantha, Dicliptera paposana, Eremocharis fruticosa, Eriosyce paucicostata, E. rodentiophila, E. taltalensis, Eulychnia iquiquensis, Euphorbia lactiflua, Heliotropium pycnophyllum, Huidobria chilensis, Leucheria fusca, Lycium leiostemum, Maihueniopsis colorea, Nicotiana solanifolia, Puya boliviensis, Senna paposana.

## How a page gets it

The builder asks it of the cells it reads (`envelope`, `climate.gauges`). The pages already built got the one field from `scripts/dev/r414-gauges.ts`, which reads each page's own records again with the builder's own reader and writes nothing else. 48 of the 49 came out exactly as the page has them. Eulychnia iquiquensis was built again on 25 December from fewer records than the list the script reads (57 cells, not 75). 52 of the 75 stand where no gauge is, so at least 34 of its 57 do, and it is marked none by name. The index carries it as `wet`.

## Tests

- `tests/unit/r414a-rain-gauges.test.ts`: the rule, the map's region with towns on both sides of the border, every sentence, every list, the pages drawn. On 7af2fb4f there was no such rule.
- `tests/e2e/r414b-rain-high.spec.ts`: the card and its sheet at three widths, the page with no gauge, a genus and Compare.

## Not in this round

- Stations in the stretch with none: the Center for Climate and Resilience Research (CR2) lists six there with half or more of the days of 1981 to 2010. Its file has not been asked for yet.
