# Round 250: browse by conditions, step two (10 December 2026)

The second review's round 89 (REVIEW-2: "Build it when the owner asks"; the owner's go-ahead of 10 December). The
specification is REVIEW round 77's step two and its findings 77.10 and 77.12: ready-made views, "a species at random",
and Compare from browse, feeding the tray that exists.

## What changed

1. **Ready-made views** (/views; src/lib/browse/views.ts, src/routes/views). Eight browse addresses made by rule, each
   named with the browse engine's own `titleOf` (the words the browse page heads that address with, so a name never says
   more than its filters; rule 3) and counted as the address gives today:
   - cacti and succulents whose habitat's record low is −20 °C or colder, coldest first;
   - bulbs, tubers and caudices native to the Cape Provinces whose habitat's season is wet winters;
   - habitats with under 100 mm of rain a year; the season of little rain (fog); 2,000 mm or more a year;
   - the coldest month's mean night −10 °C or colder, coldest first;
   - orchids of wet, freezing winters; carnivorous plants.
   A filter on a habitat figure says how many of the view's species it cannot place ("Not counted: N with no record low
   in the index"); a view whose filter the index does not hold says "not in this index" and counts nothing (rule 2).
   Two of the review's examples are not here: "native to one region only" (no filter counts a species' regions; "only
   there" needs the regions ticked) and "added this week" (the index holds no day a species was added).
2. **A species at random** (/random): a redirect to any species of the index, each as likely as the next (a 32-bit draw
   from the platform's random source, modulo the count: a bias under one part in 40,000), kept by no cache.
3. **Compare from browse**: a browse list's rows (on /browse and every region, family, genus and care group page) and
   each tile of a species page's two related strips have Compare, CompareButton's new small form: a link-like button
   under the name, named with the species for a screen reader ("Compare Copiapoa humilis"), its tap area 44 px on a
   phone and held clear of the name and the tile above it. The compare tray is now drawn on those browse pages too (it
   was on species pages alone, round 84's P4: on pages that pick nothing).
4. The front page's Browse table gains "Ready-made views" (last, so the rows before keep their places) and "A species
   at random" beside "All N species"; the count of views comes from the server load, so the views list stays off the
   front page's script (check-bundle refused 239 kB against its 200 kB budget when the page imported it).
5. /about/how#ready-views states the views' rule and the random draw, and that list rows and related tiles have Compare
   (rule 5); /views is in the sitemap's fixed pages; /changes has the round.

## Tests

- tests/unit/r250a-views-random.test.ts: each view's address reads back as exactly its filters; /views names each as
  `titleOf` does, each filter in its words, counts what the address gives and says what a habitat filter cannot place;
  on an index written before the care groups and the night, those views say not held and count nothing; /random answers
  302, no-store, and over 200 draws sends every species of a five-species index. On 19899923: FAILED (no views, no
  routes).
- tests/e2e/r250b-views-compare.spec.ts (Chromium and the phone): /views, each held view's link heads the browse page
  with its name and count; /random; the front page's row and link; a list row's Compare and a related tile's Compare
  put the species in the tray. On 19899923: FAILED (no such pages or controls).
- r194b and r87l look 8 count the front page's Browse rows: one more, last.
- r214b 2 to 4 (scripts off) reads the page's own Compare as `a.btn` now, and a related tile's Compare as a link to its
  species.

## Gate a: ran to its end; a spec fix, then the changed spec and the smoke tier

Gate a ran to its end on 10 December 2026: 3,719 passed. r214b 2 to 4 failed both tries at both widths in all three
engines: with scripts off it read the page's Compare as the one link named Compare, and the related tiles now have
theirs (a strict-mode match of several). Its locator takes the page's own (`a.btn`) and it checks a tile's Compare is a
link to its species; a spec file alone, after a gate that ran to its end, so under the rule of 9 December: r214b in every
engine (21 passed) and the smoke tier (68 passed, first time in every engine). r83w weight 4 in WebKit passed on its
retry and then 20 of 20 (a first sighting, logged in docs/GATE-FAILURES.md).
