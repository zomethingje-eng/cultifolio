# Round 451

Two finding pages and one line, the owner's asks of 31 December 2026 (UTC). The rules are the reviewer's (replies 146 to 148), the shape Design's (replies 37 and 38).

**1. "A climate like yours" (`/climate-like-yours`).** Species whose wild habitat has winter nights, summer days and yearly rain close to a town's.

- The rule is `src/lib/climate/like.ts`. Group A: the middle of the habitat's range is like the town (nights within 2 °C, days within 3 °C, rain between three quarters and four thirds, or within 50 mm). Group B: the town falls within the range, by the 10th to 90th percentiles widened to A's limits, from 12 wild spots or more.
- The town and the habitats are read from one grid (CHELSA V2.1, 1981 to 2010). The town's figures stand over the list in its own columns and stay in sight as it scrolls, each plant's in its row.
- Order: rain in the town's season first, then the most seen in cultivation. The same season is the same word on the page, or at least half of the habitat's rainy months. **Decided here:** that half is not asked where either side has rain through the year, since a town with nine rainy months would share half of any habitat's; and it is read six months on across the equator.
- **Mended on reply 148.** "Rainy season" names no season, so the word alone never matches; it goes by the months. Months are not read from both sides of the equator (8,841 of the 59,252 pages have wild spots on both), nor for a habitat of even warmth. **Decided here:** a town of even warmth is compared with habitats of even warmth on its own side, months as they stand. Three plants that stood wrongly among San Diego's first 20 are gone from them.
- A row carries its page's own cautions: rain that reads high, a cold that reads warm, some records outside Kew's words for the range, few wild spots, records that may be of planted ones.
- A row says native (Kew), naturalised or invasive (GloNAF 2.02) for the town's region. **Decided here:** GloNAF holds "invasive" by region, so the row says it, in place of a sentence that this site does not hold it. GloNAF has a list for 340 of Kew's areas, and for 29 of them no list names the invasive plants (Washington, Oregon, Colorado and Ontario among them): the page says so there, and says where there is no list at all. A row that says neither can still spread, and the page says so.
- The town and its position stay on the device. The square of its climate is asked for as Outdoors asks; the list is asked for by three figures, a season, its months and a region's code.

**2. "Native plants in flower" (`/flowering`, `/flowering/<region>?month=april`).** From a GBIF download made on 31 December 2026 (DOI 10.15468/dl.y38da4): iNaturalist's research-grade observations marked as in flower, by month and first-level area.

- Each area is placed in the region of Kew's where most of its observations fall (`scripts/flowering-areas.ts`). Nothing finer than the region is on a page or in its file.
- Listed: Kew gives the plant as native to the region; 10 or more observations there; two or more, and one in twenty, in the month. Cone-bearing plants and ferns are left out.
- Each kind of none has its own sentence: no plant with enough records, none recorded often enough in the month.

**3. A species page, with a location set,** says after "Native to" whether the reader's region is one of Kew's. The region is found on the device (`src/lib/where`, from Kew's outlines; a square of a degree with one region is a code, one with several has a fiftieth of a degree).

**Files.** The index step writes `climate-like.json` and `flowering-regions.json`, both optional: a corpus without them has pages that say the table is not read, never that there is nothing. The lists step writes `marks.json` beside each read: the food note and GloNAF's areas, from the same entries the species pages draw.

**Also.** *Trillium grandiflorum* is headed by White trillium again: "Trille blanc" is set back on the hand list. Six more regions say what Kew's name for them means (Kriti, Corse, Sardegna, Sicilia, Baleares, Føroyar), as Krym does.

**Crawlers.** A region's plants in flower are one page to a search engine: robots.txt keeps `/flowering/<region>?month=` out and the page says noindex with a month, as the filtered lists do (rounds 169 and 254; r254b failed on it before the push). The line is among those for crawlers alone, since readers press the months.

**Tests.** r451a and r451b, unit and browser. New pages, so every one failed on 2f23036b.
