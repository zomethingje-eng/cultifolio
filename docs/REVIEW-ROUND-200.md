# Round 200: browse by the habitat's figures

The review hand-off's round 77, "Browse by conditions", step one, in part. This round does the three filters on habitat
figures, which the browse table already holds. Track B, built on 7a3ddf0 (round 198, on dc33561).

## What was done

**Three filters (decision 8), in the rail and the address.**
- `$lib/browse/habitat-filters` holds the bands, so no species is in two:
  - the habitat's record low (`cold=`), in six bands: −20 °C or colder; above −20 °C, to −10 °C; above −10 °C, to
    −5 °C; above −5 °C, to 0 °C; above 0 °C, to 5 °C; above 5 °C;
  - rain a year (`rain=`), in six bands: under 100 mm; 100 to under 250 mm; 250 to under 500; 500 to under 1,000;
    1,000 to under 2,000; 2,000 mm or more;
  - season (`season=`), in the species page's seven heads (`SEASON_HEAD`). "Rainy season" holds the two keys the page
    gives that head.
- The rail draws them after "Show only", one section each (`#bv-filter-cold`, `-rain`, `-season`), headed "Habitat's record low", "Habitat's rain a year" and
  "Habitat's season". The bands are in the reader's units (°F and inches for US units).
- Ticks within one filter are any of. The filters together are all of, as the others are.
- The address reads a filter's ticks in the filter's own order and leaves out unknown ones. `queryString` writes them
  after `only=`, so the one spelling holds and `canonicalSearch` keeps an asked address as it is.
- The family, genus and region pages pass the reader's units too, so their rails say the bands the same way.

**A count beside each choice.** It is what ticking the choice gives, as the other filters' counts are (r200a 2 checks
every choice across a chain of filters).

**What a filter cannot place is counted (rule 2).**
- A species with no record low, rain or season in the index is in no band. The page says "N species have no record
  low in the index: not counted here", and "and left out" once a tick is on.
- Ticking "above 5 °C" does not take a species with no record low as warm.
- An index built before a column, such as the test corpus of before round 87, offers no such filter. The rail says
  "Not in this build of the index; each species page gives its own." with no tick and no count, and a tick asked of it
  in an address is not applied, so the title and pills claim nothing.
- A filter that leaves nothing offers "Any habitat's record low" (rain a year, season) among the ways to loosen it.

**Named as the habitat's figure (rule 3).** The title and pills say "habitat's record low −20 °C or colder", never
"hardy to".

**Rain and season on tiles and list rows.** A tile's line gains the rain a year and the season. The list gains "Rain a
year" and "Season" columns, which say "not in this index" where the index holds neither.

**The CSV (rule 1).** The CSV holds only the filtered rows (`allRows` applies the new filters). Its rain_mm_year and
rain_season columns, with their meaning, source and day in the second file, were already there (round 180).

## Not done here, with the reason

These need new index fields and an `--index` rebuild, which track B does not run. They are left for round 202, with the
index step for the coordinator or the owner:
- **The care group and Kew's life form** as filters, each care group's entrance page, and the group words as Browse
  rows in the search ("carnivorous").
- **The coldest month's mean night,** the second cold column, offered as its own order and filter. Without it the record
  low leaves out every *Lithops* (placed only to 30 km). Until then the cold filter counts them as not placed, and says
  so.
- **A way to jump within a long ordered list.**

Step two (ready-made views, "a species at random", compare from browse) and the round's "Also" items follow once the
filters are in.

## Tests

- `tests/unit/r200a-habitat-filters.test.ts`: the address and its one spelling; the bands cover every figure once, and
  the seasons every key the index writes; a chain of filters, each count what ticking it gives; a species with no
  figure counted as not placed and never taken as warm or dry; a table without the column offers no filter and does not
  apply one; the title and pills in the habitat's words and the reader's units; the CSV's rows filtered. FAILED on
  dc33561.
- `tests/e2e/r200b-habitat-filters.spec.ts`: as served on the test corpus, which holds none of the three, the rail names
  the filters and says them not held, with no tick (chromium and phone); an address asking for them keeps its spelling,
  shows the whole view, and claims no filter in the title or pills; the list's rain and season columns say "not in this
  index". FAILED on dc33561.

## Rebuilds

None. The three columns are in the live index already: the record low since round 87, the rain a year and the season
since round 104's index step. Nothing here reads or writes the corpus.

## Gate (5 December 2026, on 7a3ddf0 with this round)

- svelte-check: 0 errors in 2,241 files. The 2 warnings in src/routes/plants/[acc] were there before.
- Unit tests, first run: 7,233 passed and 1 failed. The failure was r87s2u 4, and it was right. The rail's bands had
  been worded on the server in the cookie's units, while the list words its figures in the page's units, so a page
  seeded with US units said "°C" in the rail. The rail now words its bands in the component, from the page's units, as
  the list does.
- Unit tests after the fix: 795 files, 7,234 passed, 12 skipped, none failed.
- The browse browser files in Chromium and phone, no retry (r200b, r87b, r87c, r87s2u, r87pd): 38 of 38.
- The same files in WebKit and phone-WebKit, no retry: 35 passed, 2 skipped (the specs' own skips), none failed.
- The whole Chromium suite waits for the coordinator's slot, after the dandelion rebuild.
