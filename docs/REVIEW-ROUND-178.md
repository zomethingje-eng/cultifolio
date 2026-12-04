# Round 178: every cold figure is the habitat's, and says what it rests on

Built on track B on 3 December 2026, from the review hand-off's round 69 (batch 4; findings 69.1 to 69.16). Each finding
was read against the code at ac7a199 first. Most of what this round changes is read when a page is served (the species
page, its title and description, the Cold card, the record's lines), so a deploy corrects every page. Two parts change
what the pipeline writes: the CITES order (the sources fill) and the artificial-hybrid rule (the cultigens fill). Both
are steps of the batch's one rebuild plan (see "Pages" below).

## What was done, in REVIEW's order

### The labels (69.4, 69.6, 69.12, 69.15)

1. **"Habitat zone 8a".** The header chip reads "Habitat zone" (`HABITAT_ZONE`, `src/lib/ui/ref/cold-words.ts`), never
   "USDA zone" under the plant's name. The CSV's `record_low_c` note already said "the record low of the habitat": left.
   The share card draws no zone today, and the compare page shows none: nothing to change there.
2. **The RHS chip leaves the header.** The band stays in "How cold it gets" with the night and year it rests on ("from
   one night, −4.2 °C, in 1991", `#rhs-night`), and a sentence saying the band rests on that one night of a coarse
   weather model while the USDA zone rests on the mean of every year's lowest (`#record-low`).
3. **"USDA zone: not derived"** where the zone chip would be, on a page with a habitat climate and no daily extremes. It
   opens `#zone-why`, a short "How cold it gets" that gives that page's own reason (`notDerived`): records placed only to
   within 30 km; a weather cell that is mostly sea, with its land share; the weather cell too far above or below the
   typical spot (the lapse rule's own words); NASA POWER not answering (said as not checked, not none, rule 2). Never one
   fixed sentence. The "How cold" tab is drawn for these pages too, so the section is never absent without a trace (69.13).
4. **The title.** REVIEW leaves the template to this round, inside one rule: "hardiness zone" never follows the plant's
   name without "habitat" between. **Proposed:** `<name> (<English name>): habitat hardiness zone and climate`, or
   `habitat climate and coldest night` where the page has nights and no zone; the English name is left out where the
   whole would pass 70 characters (`coldTitle`, `TITLE_FIT`). Acer palmatum: "Acer palmatum (Japanese maple): habitat
   hardiness zone and climate", 66 characters. `og:title` is the same. The description says "habitat zone 8a" (or
   "habitat RHS H5", or "no hardiness zone derived"). The template is the owner's to change: two strings in
   `src/lib/ui/ref/brief.ts`.
5. **A space's "floor" is "Coldest it gets"** everywhere a grower's space is named: the label, the pill, the edit note,
   the empty state ("Nothing recorded here yet: how cold it gets, light, watering or audit."), its button, the risk
   labels, a plant's page, the payoff line and the frost line ("Forecast colder than the bench gets"). "Held at" when a
   heater holds it, as before. "Cold floor" is kept for the habitat alone.

### The Cold card and the brief (69.5, 69.8, 69.11, 69.14)

6. **The card leads with the mean of the yearly lowest nights** (`yearLowsOf`), the figure a zone is built on, labelled
   "yearly lowest, mean". The record low and its year are beside it in the panel and the long label; the 1-in-100 night
   stays third, named "cold floor: 1 night in 100 is colder". A page whose nights are not read keeps the coldest month's
   mean night, labelled "coldest month's mean night, not the lowest".
7. **The brief** says the coldest night of the year "averaging X at a typical spot (place), over N years", then "The
   lowest was Y, in YEAR; the next lowest Z, in W", then "One night in 100 is colder than P, the cold floor." "Rarely" is
   gone. The record low's year is found by matching the record in the yearly lows (within 0.05 °C, `lowYear`); where
   none matches, no year is said (rule 3).
8. **The typical spot carries its place and elevation** on every page with one, in the brief and the panel. Where the
   coldest month's nights across the range span 15 °C or more, one sentence says one spot cannot stand for the whole
   range (`#cold-wide`).
9. **Thin pages.** "Read from only N records in M cells." and "Read from records placed only to within 30 km." are
   clauses in the brief, and tags on the card row ("From N records in M cells.", "Placed to 30 km.").
10. **The land share** is printed on the card and in the brief where the weather cell is under 80% land ("Weather cell
    56% land.").

### The Outdoors comparison (69.1)

11. "Compare with: Outdoors" opens like for like: "Your coldest month's average night, X: N warmer (or cooler) than its
    coolest month's average night (Y)." Then: "Its cold floor is X: 1 night in 100 is colder. Your site's coldest
    nights are not read, so nothing is set against it or its record low." Reading the site's own daily extremes from an
    outside service is not built (it would send the reader's position to a third party). Where the comparison sits is
    round 80's.

### The record (69.7, 69.9, 69.16)

12. **The risk line.** Where Kew's file marks the species as assessed, the line leads with "Assessed by the IUCN Red
    List: read the assessment there" (linking IUCN's page by the page's IUCN id), and Kew's model's line is folded under
    it (`details#risk-model`). No category is copied (IUCN's terms; rule 4). "The model is confident of this class" is
    now "its 95% interval does not cross the model's threshold", which is what it means.
13. **CITES** (`src/lib/dossier/cites.ts`): the family listing is tried before a synonym's genus. Where both are
    listed, the family's listing is given, "at least" where the genus is in a stricter Appendix, and whether the genus
    listing applies is said as not decided: peyote reads "Listed in Appendix II at least of CITES … As CACTACEAE spp.,
    a family listing. Whether Ariocarpus spp. (Appendix I) applies is not decided: …". "Succulent species only" now
    reads "CITES lists the succulent species of Euphorbia (Euphorbia spp., Appendix II); Kew describes this one as
    "succulent subshrub"; which species CITES counts as succulent is in its own checklist, which is not read here".
    Where only a synonym's genus is listed, the line leads with "its accepted name, its genus and its family are not in
    the Appendices" and gives the synonym's genus as the caveat (zebra haworthia through Aloe spp., Heliamphora nutans
    through Sarracenia spp., the waterwheel plant through Anacampseros spp.). The five pages are test cases.
14. **A pointer under the quoted summary**, where a page holds a prediction or a CITES line: "On its conservation
    status, see The record: the IUCN Red List's assessment, Kew's prediction and CITES." It names only what the page
    holds and judges none.

### The climate layer (69.2, 69.3, 69.10)

15. **Artificial hybrids.** Kew's area text holding "artificial hybrid" ("as a naturalised artificial hybrid", the
    garden strawberry) is read as a cultigen is (`ARTIFICIAL`, `artificialOnly`, `src/lib/core/cultigen.ts`): no habitat
    climate, Kew's words quoted, the regions named "(as an artificial hybrid)", the map's caption saying so. The test is
    Kew's words, never the × alone. The cultigens fill (`--fill cultigens`) reads the new rule from Kew's file; the
    builder reads it at every build.
16. **Kew's bracketed place beside the typical spot.** Where Kew's range names a place in brackets ("Korea (Jejudo)")
    and the typical spot is elsewhere, the page gives both side by side (`#kew-spot`): "Kew names Jejudo; the typical
    spot the habitat's figures are read at is in South Chungcheong." Nothing is re-derived from Kew's prose.
17. **Any other hybrid with a habitat climate** says that some records inside Kew's range may be of planted plants
    (`#hybrid-planted`).

## Rule 5

/about/how says: the chips, the title (`#title-cold`), the Cold card and the brief (`#brief-cold`), the record low's
year (`#record-low-year`), a page with no zone (`#not-derived`), the Outdoors lines, the space's "coldest it gets", the
risk line's lead and fold and what the interval means, the pointer (`#conserve-pointer`), CITES's order and words
(`#cites-at-least`), artificial hybrids (`#artificial-hybrid`), hybrids' planted records (`#hybrid-planted`) and Kew's
bracketed place (`#kew-spot`). Found while doing it and fixed: round 176 left /about/how's photographs switch saying
"wild"; it now says "those iNaturalist does not mark cultivated".

## Pushed back, or left

- **Prefer the nearest cell at least 80% land, and set aside extremes within about 3 °C of the coldest month's night
  outside the tropics** (69.3). The land share is printed (item 10). Choosing another cell moves the typical spot and
  asks NASA POWER again for each page moved: a climate rebuild of every page on a 50 to 80% land cell, which needs a
  dry run of real pages to count first. Not done in this batch's rebuild; put to the coordinator for a later plan. The
  3 °C set-aside is a new rule over every page's cold figures; it should be measured on the same dry run before it is
  applied, so it is left with that step.
- **Flowering by hemisphere** (69.10). The fix is a new GBIF download with the latitude's sign in the SQL's GROUP BY; a
  new download changes the DOI the page prints (rule 1), and asks GBIF for a download under the owner's account. Left
  for a pipeline round of its own, with the owner's go-ahead.
- **The share card's "Habitat zone"**: the card draws no zone today. Nothing to change.
- **The Outdoors chart's legend and its blue blocks**: round 80's, where the comparison moves.
- **A hand list for the famous cultivated cases until the rules land** (69.2): the rules landed in this round; no hand
  entry was needed.

## Pages

Read at serve, no rebuild: the chips, the title and description, the Cold card, the brief, "How cold it gets", the
not-derived reason, the Outdoors lines, the space words, the risk line, the pointer, the hybrid and bracketed-place
lines. Pipeline, in the batch's rebuild plan: `--fill sources` (the CITES order and words), `--fill cultigens` (the
artificial-hybrid rule), then `--index`.

## Tests

- `tests/unit/r178a-cold-record.test.ts`: the title template and its 70-character rule; the not-derived reasons, each
  its own; the yearly lows' mean, record and next with their years, and the record's year found or not said; CITES for
  peyote, its sister, Euphorbia obesa, zebra haworthia, Heliamphora nutans and the waterwheel plant; the risk line's
  words; the artificial-hybrid rule (a cultigen stays one, a wild area is not one); /about/how's anchors.
- `tests/e2e/r178b-cold-record.spec.ts`: on Copiapoa cinerea, the chip "Habitat zone", no RHS chip, the title; the
  IUCN lead, the model folded, the pointer under the summary.
- Moved: r103d 6 and r114c 1 (the title and the brief's opening), r107a and r107b (the payoff's words), r82d's two (the frost bar's), r126a and r126b (the Outdoors lines), r114b
  (the brief, title and description), smoke-1, smoke-2 and smoke-3 (the space's words; titles unchanged, so the smoke
  tier's lines still match), r69p's list (`details#risk-model`).

On ac7a199: r178a FAILED (no cold-words module, no `coldTitle` or `lowYear`; peyote not decided through Ariocarpus;
"the model is confident of this class"; "as a naturalised artificial hybrid" read as a wild range; /about/how had none of
the anchors); r178b FAILED (the chip "USDA zone 11a" beside "RHS H2", the old title; the prediction leading the risk
line, no pointer).

## The gate

svelte-check 0 errors in 2,100 files; the smoke gate: 6,877 unit tests, 73 smoke browser tests, every test first time in
every engine ("the deploy may go ahead"). Run besides it in Chromium, each first time: r178b, r87s2, r69p, r103d, r107b,
r114c, r123b, r126b, r127b, r130b, r138b, r142b, r144b, r148b, r156b, r61w, r81a, r82d, r84e and r85e (98 tests).

## After the whole gate on main

The coordinator's app gate on 54a2c29 failed tests this round had changed on purpose and outside the smoke tier; they
were moved, with one code fix, in the fix commit on 54a2c29: see docs/REVIEW-ROUND-184.md, "The whole gate on main, and
its fix".
