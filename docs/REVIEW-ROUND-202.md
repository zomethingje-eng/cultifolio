# Round 202: browse by the kind of plant, and the coldest month's night

The review hand-off's round 77, "Browse by conditions", step one: the rest after round 200. Also a fix from the
coordinator's note of 5 December 2026, after the common dandelion was rebuilt. Track B, built on 1242ad0 (round 200).

## What was done

**The rail, as mock 11 draws it.**
- The filters on the habitat and the kind of plant now come first in the rail, before Native to, under two heads:
  - Habitat: record low, coldest month's night, rain a year, season;
  - Kind of plant: care group, Kew's life form.
- Each filter's own head is an h3 under its group's h2. Round 200's three moved there from after "Show only".
- The record low and rain stay as ticked bands, not the drawing's two number boxes, because REVIEW.md asks for "a count
  beside each choice" and REVIEW.md is right where the two differ. The bands are ranges, each with its count.
- The mock calls the groups "Growers' group". The site already calls them care groups (/about/how#archetypes), and
  REVIEW.md says "the site's care group", so the rail, the pages and the CSV say "care group".

**The coldest month's mean night (77.3).**
- A second cold figure: the lowest of the habitat's twelve monthly mean nights (CHELSA's), as the species page's chart
  gives it.
- It is its own filter (`night=`, six bands from −10 °C or colder to above 10 °C), its own order ("coldest month's night
  first") and its own list column. It is never merged with the record low (NASA POWER's): two figures, two sources.
- Where a page has no record low (every Lithops, whose records are placed only to 30 km), the record low's note says how
  many it cannot place and links "Use the coldest month's night instead". A tile with no record low shows the night in
  its place, labelled as the night.

**The care group and Kew's life form (77.2).**
- The care group (`group=`) is the site's own table (`$core/arch`), unchanged, taken only where Kew's description agrees,
  as on the species page. A species in no group is counted as in none, never left out in silence.
- Kew's life form (`life=`) offers the words Kew's descriptions use, counted in this table ("annual or perennial" is
  "annual" and "perennial"; "or", "and" and the like set aside), the most used first. The first twelve are shown, with
  "All N of Kew's words". The words are quoted as Kew's and matched whole, never guessed.
- Each care group has a page beside region, family and genus: `/group/<slug>` (for example /group/carnivorous-plants),
  listed at /group with how many species are in none. The pages are in the sitemap where the index holds the groups.
  An address in capitals moves with a 301, as a family's does.
- The search offers a group's page for its words: "carnivorous" now gives "Carnivorous plants · care group · N species"
  first, where it gave Carnegiea, the saguaro. A word of Kew's typed whole ("geophyte") offers the species Kew describes
  so, as "Kew's life form “geophyte”".

**The orders and a long list (77.1, 77.11).**
- In an order by the record low or the night, a line under the tools says "N of these have no record low in the index
  and follow, A to Z" (or no coldest month's night).
- A list of more than one page can be jumped within. A to Z by first letter, a cold order by band, each link to the page
  that holds it.

**The index and the CSV (rule 1).**
- The index entry gains `night`, `group` and `life`. The builder writes them through `kindOf` (`$dossier/index-entry`),
  which reads the dossier as the species page does, and counts each in its log line (rule 6).
- The browse table gains `night`, `grp` (one letter a species) and `lifes`/`life`. A table written before has none and
  offers no such filter: the rail says "Not in this build of the index; each species page gives its own".
- The CSV gains coldest_month_night_c, care_group and kew_life_form. The second file gives each one's meaning, source
  and day. The foot of a browse page names the three sources where the index holds them.

**/about/how and /about/formats (rule 5).**
- /about/how's browse section states the six filters, the two cold figures never merged, what a species without a figure
  counts as, the orders and the jumps (round 200 had not said its filters there).
- /about/how#archetypes says the groups are a filter with pages at /group.
- /about/formats names the index entry's three new fields.

**A hand key said as one (the coordinator's note).**
- A page whose GBIF key comes from the hand list (round 192; the common dandelion) said in its record's lead clause that
  its records were read "under GBIF's keys for the names Kew's file holds as this plant". Kew's file does not hold
  Taraxacum officinale as this plant.
- The record's detail (`kewKeysWords`) now leads with "a GBIF key the hand list gives this page, matched by hand, not by
  the rule". The page's own sentence (`kewKeysSentence`, #kew-keys-records) says the same, and no longer says "No name
  was matched to GBIF" of a key matched by hand.
- Keys of Kew's synonymy or of a merged page beside a hand key are each said as what they are. Pages with no hand key
  keep their words.

## Not done here, with the reason

- **Step two** of round 77 (ready-made views, "a species at random", Compare from browse) and the round's "Also" items:
  each its own round, now that the filters are in.
- **The USDA zone and the Köppen class** as filters (77.1's second step): neither is in the index, and the mean of the
  yearly lowest nights is not either.

## Tests

- `tests/unit/r202a-kind-filters.test.ts`:
  - the three fields from a test-corpus dossier (`kindOf`);
  - the table's columns, and a table of before offering no filter;
  - a chain of all six filters, every choice's count what ticking it gives;
  - Kew's words;
  - Lithops: no record low, placed by the night, and the rail's link to the night;
  - the cold orders' count and the jumps;
  - "carnivorous" and "geophyte" in the search;
  - the CSV's three columns and filtered rows;
  - the group pages with and without groups in the index;
  - the words, never "hardy", and /about/how.
  - FAILED on 1242ad0.
- `tests/unit/r202a-hand-key-words.test.ts`: the record's detail and the page's sentence for a hand key, mixed keys, and
  the words of before unchanged. FAILED on 1242ad0 (the lead clause).
- `tests/e2e/r202b-kind-filters.spec.ts`, as served on the test corpus, which holds none of the three:
  - Habitat and Kind of plant first in the rail;
  - the three said as not held;
  - /group and a group's page saying so and listing none; a 404 for no group; the 301 for capitals;
  - an address asking for them keeps its spelling and claims nothing.
  - FAILED on 1242ad0.
- Moved:
  - r200b 1 (the filters' heads are h3 now);
  - r87c's unit test (the CSV row's three empty cells) and r87c-browse 5 (the CSV's header);
  - r109a (a group page's preview image, a tile's medium, which rowWanted already asks);
  - r74-growers (the care groups' names in the CSV's column and their search words, as facts);
  - /about/how's "cannot place" reworded (r74-spaces keeps "place" for a grower's space).

## Rebuilds

- **No dossier is rebuilt.** The three fields come from what every dossier already holds: Kew's description since round
  81, the monthly means since the climate was first built.
- **The index must be written again** for the filters to be offered. Until then the live index has none of the three
  and the rail says so. The daily plan's `index` step writes them, and browse.json with them, in its usual pass:
  - the next daily run after this round is deployed does it (`node scripts\corpus-step.mjs --plan
    scripts\corpus-plan-daily.txt`), or an index step alone;
  - the step's log line then counts the entries with each field.
- **The hand key's words:**
  - the page's sentence is right as soon as this round is deployed, since it is worded when the page is served;
  - the record's detail (upstream "gbif.occurrences".detail) is written by a build, so the common dandelion (k2916959)
    shows the new lead clause at its next build.

## Gate (5 December 2026, on 1242ad0 with this round)

- svelte-check: 0 errors in 2,252 files (2 warnings, as before).
- The unit tests: 7,262 passed, 12 skipped, in 798 files.
- The touched browser files in chromium and phone, no retry:
  - the browse, search and predeploy files with r200b, r202b and r198b: 55 of 56. r87c 5 failed on the CSV's header,
    which this round moves (three columns); moved, and r87c-browse again 10 of 10;
  - the about pages, the search, the page walks, the CSP, the weight, the look and the smoke files: 213 of 213.
- webkit and phone-webkit, no retry: r202b, r200b, r87b, r87c, r87c-search, r87s2u, r87pd, r84a and r196b, 60 passed
  and 2 skipped (phone-only tests).
- The whole Chromium suite on d4ebe50 (rounds 198, 200 and 202), in the coordinator's slot of 5 December 2026:
  1,364 passed and 7 skipped in 14.8 minutes, no retry.

## After merge5's whole gate (5 December 2026): r73p keys 1 in Firefox

- r73p keys 1 failed once in Firefox and passed on its retry: after the click on a genus page's tile, the address stayed
  /genus/copiapoa for 5 s.
- The trace shows the cause:
  - the press reached the tile, and SvelteKit's preload asked for the species page's data;
  - the collection lens's section was then drawn above the tiles, once the index entries of the test's growing plants
    came back, after the collection had opened;
  - the release met the lens, so no click landed.
- This is round 87's lens, the same move round 79 met in WebKit. It is not this round's rail or jumps, and nothing in the
  list moves on its own.
- The fix is in the test: it waits for the lens it caused before the click. No other test adds growing plants and then
  clicks a tile.
- For the page, left open: a lens that arrives above the results moves them for a grower who clicks in the first second.
  Holding its room needs its height before the entries come; a design question.
- Also seen, older than this round: every hydrated page warns of a hydration mismatch. It comes from the layout's
  `{#if !browser}` font preload in the head (live on cultifolio.com too); it touches the head only.
- The run: r73p, r200b, r202b, r87b, r87c and r87s2u in chromium, firefox and webkit, --repeat-each=3, no retry:
  216 passed and 12 skipped.
