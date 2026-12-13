# Round 257: what the site says about its figures (the outside review's 99, 103, 100 and 101)

12 December 2026. The owner's outside-review hand-off of 12 December (its rounds 99 to 103; 102 is round 261). No figure
changes in any of it: it is all in what the site says about its figures and what the tracker records. Checked against
the code before building: every item held.

## 99: the reference stops naming a growing season (rule 3)

The rain rule's sentences on a species page (`s`, `short`, `lead` in src/lib/core/sheet.ts), the season strip's shading
(src/lib/ui/ref/season.ts) and the corpus export's licence note (scripts/export-corpus-lib.ts) say the wet season, its
months and whether they are warmer or cooler than the year, and stop there: "Wet summers: the rain comes May to
September, warmer than the year." The frozen, flat and under-120 mm cases keep their facts and drop the clause about a
growing season ("Wet winters: the rain comes November to March, with nights below freezing."). A plant's own setting
keeps the name "Growing season": that one is the grower's.

The sentences are made when a page is drawn (`cultivationSheet`), not stored in the dossiers, so every page already built
prints the new words with no rebuild.

## 103: a plant's season is offered as months, not named (board 21; rule 3)

- `suggestSeason` (src/lib/core/season.ts) offers months only where the rain rule reads wet winters or wet summers. It
  offers nothing under 120 mm a year (99's item 2: the temperature rule's cooler half is the habitat's, not the plant's)
  and nothing for rain spread over eight months or more (item 3).
- The plant page's row (src/lib/ui/grow/GrowingSeason.svelte): "**Not set.** At its habitat 70% of the year's rain falls
  in May to September, here: wet summers, by the rain rule of its page." Under it: "That is the habitat's rain, not this
  plant. If you rest it outside those months, October to April, Today does not count it as due then." The buttons:
  "Rest it October to April" (what Confirm did) and "Set my own" (what Set another did). With nothing to offer, the
  row says why in the habitat's terms and offers only "Set my own".
- A season set from the offer is said as what the grower did (`seasonSetWords`, `restReason`): "Resting October to April,
  as you set it from its habitat's rain". The surfaces that print it: the plant page's row and its folded state line,
  Today's resting line (`restReason`), and the grower's report at /plants/report (`seasonSetWords`). The exports (the
  backup's plants.csv "growing season" column, the CSV) write the stored values, winter, summer or none, unchanged.
  "A winter-grower", "a summer-grower" and "no rest" stay the words for a season chosen under "Set my own".
- Seasons already on plants are the grower's and are not changed (item 5): a season confirmed from the temperature rule
  or spread rain before this round reads "as you set it from its habitat's cooler six months" or "spread rain", and
  rests in the same months.
- /about/how#season says the page offers months and the grower sets the season, and says that suggestions made before
  12 December 2026 were the site's reading of the habitat (rule 6); /about/formats says what `seasonFrom`'s values now
  mean; /changes says it for a reader.

## 100: the front page's figure says what it is

- The headline: "The coldest night on record at a typical spot where *Welwitschia mirabilis* grows wild". /about/how's
  quotation of it follows, with the day of the change.
- The temperature line ends with the day its figures were read (`powerDay` in src/lib/ui/ref/lead-figure.ts, the same
  record-of-sources day the species page's "read" gives NASA POWER).
- "Wild record" has a glossary entry and a term tip (src/lib/ui/ref/terms.ts, /glossary#term-wild-record), and the front
  page's "wild records" carries it. Its last sentence, "The tests leave out a garden plant its source marks, and cannot
  see one it does not.", is on /about/how#records too (a rule in the list: the section's summary keeps its three
  sentences).

## 101: three sentences that said slightly more, or less, than is true

1. The Ground card's source line names the median's own source: "ETOPO 2022 across 6 cells · read …". The typical
   cell's elevation is said under "The grid cell and the correction" in How cold it gets, as that cell's.
2. When a withdrawn report's text goes: one shared sentence (`WITHDRAWN_TEXT_WORDS`, src/lib/growers/limits.ts) on the
   posting terms and /about/how, the second reading (on the first post, withdrawal or visit to the editor's desk once 30
   days have passed). No scheduled sweep: it would need a cron in wrangler.jsonc.
3. "Loses nothing": one sentence, word for word on /about/how and /about/formats (r257c holds the two the same; written into each page rather than imported, as a module of its own cost /about/how bytes over its ceiling): every
   change is kept in the log; where two devices changed the same field, the page shows the later one; the earlier value
   stays in the log, which a backup holds whole in its changes.json.

## /about/how at its ceiling

/about/how's first download was 57 bytes under its 220 kB ceiling as deployed (0606252e), and this round's words took it
over (225,469 bytes, brotli, against 225,280). The ceiling is not raised. The round's own sentences on the page were
made shorter (the season rules, the merge and withdrawal sentences), one sentence that repeated the section's summary
("No growing season is named", which "None of it says when the plant grows" already says) went, and the front-page
figure's rule line was tightened: 225,166 bytes, 114 under. The merge sentence is written into /about/how and
/about/formats rather than imported (a module of its own cost bytes; r257c holds the two the same). The next round that
adds to /about/how needs the ceiling's own remedy first: its live parts as small components and its prose as plain HTML.

## The gates

- Gate a (12 December, 16:50 to 19:05 UTC): 3,669 passed; r198b 2 (the glossary's 54th term) in every engine and r69p P4
  in Chromium failed on both tries. r69p P4: the longer headline ("at a typical spot") took four lines at 390 px in a
  wider face and three in the others; at 1.5625rem it is three in every face and engine (measured from 1.375 to
  1.625rem in Chromium, WebKit and Firefox), and the proof's own phone size is that too.
- Gate b (19:30 to 21:29 UTC): 3,656 and 349 passed; three WebKit tests passed only on their retry. r189b 4, its second
  sighting: the loss offer waited on ./moments loaded on demand, and said "no plant of it" meanwhile; lossAnswered is
  now its own module, the box says "Reading your record…" until the collection is open, and r257d guards it. r64f 7,
  its fifth: WebKit held its first worker installing past 120 s under the load, beyond the install's own 45 s end; the
  strict question held and stays strict, the worker's state is recorded in WebKit. r70x P need 2, its first: the base
  read before the page settled; 20 of 20 after. docs/GATE-FAILURES.md has each.

## Tests

- tests/unit/r257b-season-words.test.ts: the five leads, no "growing season" in any row, the offer only for wet summers
  or winters, the words for a season set.
- tests/e2e/r257a-season-offer.spec.ts: the offer on a plant's page (a fixture sheet served with a summer-rain year),
  its button and what it sets; Today's lines for a season set from the rain and one from the cooler half.
- tests/e2e/r257d-loss-offer-at-once.spec.ts: the loss offer drawn while the chunk holding ./moments is held 20 s.
- tests/e2e/r257c-what-it-says.spec.ts: the front page's headline, day and term; the headline at 390 px; a species page
  with no "growing season" and its Ground source; the withdrawal and merge sentences the same on both pages.
- Unit tests that read the old words now read the new: sheet, note, r60x-arch, r60x-pages, r61h-sheet-lead, r72f-about,
  r72f-season, r87t3-log, r182a, r225a, r87l, r103b (twelve terms), r198a (54 entries). Browser specs: r87t3 2.2 (Copiapoa
  cinerea is under 120 mm, so it now reads why nothing is offered and sets a season of the grower's own), r87l, r102a and
  smoke-1 (the headline; r87l the temperature line's day).
