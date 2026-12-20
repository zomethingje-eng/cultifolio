# Round 346: the first wave of list cards, shown

19 December 2026. The data hand-off's first wave, L1, as the waves plan of 19 December gives it and the coordinator
accepted: six of round 297's seven list cards shown, the owner having read their lines (D53, with O3 recorded as read
and GRIN's licence words in D147). The branch stands on main c73c5249. GloNAF waits for round 313's area names, and
GRIN's common names card stays unshown (the search reads those names another way).

## What a reader sees

- A species page a card takes gains the card's row in its spot: growth form (8,796 pages), storage organ (2,093),
  seed dormancy (7,570), GRIN's recorded uses (4,966), Flora e Funga do Brasil (5,381) and EIVE's indicator values
  (5,677), counted on the trial read below.
- "Lists asked for this page" gains six lines on every page, each in the closed list's own words.
- /about/data gains the six cards' rows from the cards' own files (round 333's rule). GRIN's uses take a row of their
  own beside the written row of GRIN's names: the same file, drawn for two parts.
- The footer's count reads 30: 21 written rows in use, and nine of the ten cards shown. GRIN's uses add no source,
  since their source is the written row's own (below).
- /about/how's brief names the five new sources in a sentence of their own: "Its lists also come from Taseski et al.
  2019, Howard et al. 2019, Rosbakh et al. 2023, Flora e Funga do Brasil and EIVE." The brief's sentence of sources is
  at sixty words already, r84a's limit. Its table gains five rows, and GRIN's row says it also gives the uses.
- /glossary gains "Seed dormancy", word for word as the reviewer's reply 16 (part 5) accepted it on 17 December, its
  source linking the list's note on the data page. It ships with the row, since it says "the page shows the class".

## What changed

- `src/lib/dossier/list-cards.ts`: six cards `shown: true`; the header comment; GRIN's uses cite D147 for their
  licence words; `DORMANCY_GLOSSARY`, the glossary entry's term and markup.
- `src/routes/about/data/licences.ts`: a written row may name the cards whose source is its own (`cards`); GRIN's
  names row names `grin-uses` and `grin-names`.
- `src/routes/about/data/source-count.ts`: `sourceCount` leaves out a shown card a written row names, so one source
  drawn in two rows counts once. Without it the footer would say 31 for 30 sources.
- `src/lib/ui/source-count.json`: n 30, written by `npx tsx scripts/source-count.ts`.
- `src/routes/about/how/+page.svelte`, `src/routes/about/sources.ts`: the five names, rows and licences.
- `src/routes/glossary/+page.svelte`: the term.
- Tests: r291a 2, r297a 1, r297d 4 and r333a 1 hold the ten cards shown; r333a 1 the count of 30 and the rule that
  only GRIN's two cards are a written row's; r87p the five rows and their names on /about/data; r67p the brief's two
  sentences; r198a 60 entries and the term word for word; r198b 2 the glossary's 60.
- r74-growers: /about/how's storage organ row names Howard et al.'s four classes, bulb among them: a fact of the
  source, allowed as the other sources' words are.
- /changes gains no entry, as rounds 323 to 326 gained none for their cards.

## The species page's first download

Measured before anything else, as asked: a site build of c73c5249 and one of the round's first commit (1fc04cf6),
each weighed by scripts/check-bundle.mjs at the wire's compression.

| Page | c73c5249 | Round 346 | Ceiling |
|---|---:|---:|---:|
| `src/routes/species/[slug]/+page.svelte` | 269,171 B | 269,157 B | 296,960 B |
| `src/routes/about/how/+page.svelte` | 217,591 B | 218,095 B | 225,280 B |

The list rows are the server's markup and add no script to the species page: the cards' names reach two client
chunks only, /about's and /about/how's. Its 14 B less are not traced further; other pages' chunks changed their
names, which the router carries. /about/how gains 504 B for its five rows, 7,185 B under its ceiling.

## The trial read

```
npx tsx scripts/list-build.ts <bulk> <corpus\s\v3> <out> --ground bulk\data1-counts\ground\ground-tally-2026-12-17.jsonl
```

The trial read 2026-12-19-b48c817f, in bulk\data1-counts\r346-trial, was built for the counts and the pictures and is
not for upload. The read to upload is built from main after round 343's read is uploaded, with that read's tally and
flags, after the reviewer reads the pictures; the upload is the coordinator's step.

| Card | Taken | No entry | Not matched | Not shown | Not asked |
|---|---:|---:|---:|---:|---:|
| Growth form | 8,796 | 31,233 | 1,194 | 32,144 | 5 |
| Storage organ | 2,093 | 14,130 | 148 | 2,308 | 54,693 |
| Seed dormancy | 7,570 | 65,552 | 245 | 0 | 5 |
| GRIN's uses | 4,966 | 61,325 | 296 | 6,780 | 5 |
| Flora e Funga do Brasil | 5,381 | 410 | 204 | 4,233 | 63,144 |
| EIVE | 5,677 | 2,257 | 187 | 80 | 65,171 |

- The four ground cards' counts are round 326's exactly: soil 38,023 taken, USGS 6,644, EGDI 5,118, ultramafic 200.
- The read holds 257 files and 19,927,192 B of shards (round 326's: 13,664,899 B), the largest 102,277 B.
- Every page that draws a row draws "Lists asked for this page" with it: 47,764 of 47,764.
- No row of the six is over 600 B: the heaviest is EIVE's, 596 B on Launaea nudicaulis. The 3,099 rows over are
  USGS's, live since round 325.

## The page's budget: 15 pages over

Reply 11's budget holds one page's rows under 3,000 B. With the four ground cards alone no page could reach it (their
heaviest rows add to about 2,300 B). With the six, 15 pages of 73,372 are at or over it, by 8 to 390 B. Each draws
seven or eight rows, and every one draws the soil row, both rock maps' rows and EIVE's: plants native both in the
United States and in Europe.

| Page | B | Rows |
|---|---:|---:|
| Bolboschoenus maritimus | 3,390 | 8 |
| Lemna gibba | 3,309 | 8 |
| Potamogeton nodosus | 3,204 | 8 |
| Heteropogon contortus | 3,190 | 7 |
| Zostera marina | 3,181 | 8 |
| Drosera intermedia | 3,179 | 7 |
| Potamogeton pusillus | 3,171 | 8 |
| Ruppia maritima | 3,152 | 8 |
| Isolepis cernua | 3,139 | 7 |
| Cyperus esculentus | 3,116 | 7 |
| Cladium mariscus | 3,114 | 7 |
| Juncus acutus | 3,058 | 7 |
| Carex aquatilis | 3,036 | 7 |
| Koeleria macrantha | 3,021 | 7 |
| Carex vesicaria | 3,008 | 7 |

Each of these pages' EIVE row is 594 B, its soil row about 555 B and its USGS row 589 to 668 B. Nothing in the
code enforces the page's budget: scripts/dev/r297-lines.ts counts it and ends with code 1. The reviewer is asked
whether these 15 stand (below).

## Offline install

This round adds no file to the offline install: the cards are data, read by the page's server.

## The checks before the push

On the rebased tip (main cc06c6d7 with rounds 340 to 343), on the PC under its lease, at the gate's workers
(PW_WORKERS=2, PW_WEBKIT_WORKERS=1), from one build, on 19 December 2026. No pass in any run was on a retry.

- The house-rule tests: 35 of 35. svelte-check: 0 errors, 6 warnings (none in this round's files).
- The whole unit suite: one failure, r74-growers (the storage organ row's "bulb"), mended above; the file then passed.
- The round's 26 specs: round 323's 25 (BUDGET_SPECS; the list specs r291c, r297c, r297s, r305b; r69p-disclosure;
  r155a, r87p-pages, r67p-pages, r63v-visitor; the about specs r84a, r85a, r196b; the footer and first-screen specs
  r87l-look, r87s2u-review, r136b-page-length, r271b-front-page, r316a-sheet-held) and r198b-finding, the one spec
  changed.
  - Chromium and phone: 293 passed, 1 skipped.
  - WebKit and phone-WebKit: 271 passed, 3 skipped.
  - Firefox: not run. r198b's change is its count of entries; it resizes nothing, opens no context and rests on no
    engine. GitHub's gate runs every engine.
- The species-page specs read the fixture's cards (fixtures/lists.json), not the cards' `shown`, so the round changes
  nothing they draw.

## The reviewer's reply 56 (second commit, not pushed: it rides the next train)

Round 346 is yes: the rows, /about/how, /about/data, the glossary and "Sources: 30". Three asks before the read.

- **The page's ceiling.** The 15 pages stand. `LIST_BUDGET.page` is 3,450 B (the heaviest page, 3,390 B, plus a
  margin). scripts/list-build.ts now refuses a read with a page over it, before anything is written
  (`pagesOverCeiling`, every card of the read as shown, the growth form at its longest). r346a 1 holds the figure
  and the refusal; r297b 12 the figure; scripts/dev/r297-lines.ts counts a page over the ceiling, not at it.
- **(1) Aloe vera's seed dormancy.** It is the species' own row in the dataset. The file ("dat", 11 columns: order,
  family, species, the two coordinates, DormancyShort, DormancyBinary, ND, PD, MD, PY) has no column saying a class
  was given at another rank. Aloe vera's rows, the coordinates left out, read under two families with one class:

  | order | family | species | DormancyShort | DormancyBinary | ND | PD | MD | PY |
  |---|---|---|---|---:|---:|---:|---:|---:|
  | Asparagales | Asphodelaceae | Aloe_vera | M(P)D | 1 | 0 | 0 | 1 | 0 |
  | Liliales | Liliaceae | Aloe_vera | M(P)D | 1 | 0 | 0 | 1 | 0 |

  No genus or family fill shows: Aloe ferox is PD in the same file, and Asphodelaceae's 29 species are 17 M(P)D,
  11 PD and 1 ND. The file cannot show how the authors came by each species' class; its flags say morphological alone
  (MD 1, PD 0). The line stands, as the reply allows.
- **(2) The Brazil row's "and N more".** The entry now holds every vegetation type, and the card's row draws four,
  then "and N more." as a plain details that opens the rest in place, as the ecoregions' "and N more" does (no
  script); where three or fewer are left, all are listed (`ListRowSpec.fold`, `foldedHtml`; lists.css styles it).
  r346a 2 holds both; r297a's reader test now expects every type.
- **(3) "not shown: the list gives it as free-standing".** Left: the owner read these words in D53's five pages, and
  reply 12 set them.

## D154: the two ceilings (third commit, not pushed)

On main with round 343 in, the build refused the read: round 343's sentence on the rock rows put Bolboschoenus
maritimus at 3,540 B and Lemna gibba at 3,461 B (24 pages over 3,000 B, 15 before). With the Brazil row holding every
vegetation type, 185 of its rows pass 600 B, the heaviest 869 B (Scoparia dulcis). The coordinator decided under the
reviewer's own rule (the heaviest plus a margin, no words cut), D154, with no new reply needed since no words change:

- `LIST_BUDGET.page` is 3,600 B.
- `LIST_ROW_CEILING` gives the Brazil row a ceiling of its own, 900 B, as round 343's GROUND_ROW_BYTES does the rock
  rows. The build refuses a read with a row over it (`rowsOverCeiling`), before anything is written.
- r346a 1 holds both figures and both refusals; r297b 12 the page's figure.

## The read-back counts each row against its own ceiling (fourth commit, not pushed)

scripts/dev/r297-lines.ts counted every row against reply 11's 600 B, so a read the build passes exited 1 on rows held
by ceilings of their own (3,727 USGS, 2 EGDI and 185 Brazil rows in 2026-12-19-d783fcc3). It now counts a row against
`rowCeiling` (lists.ts): the card's `LIST_ROW_CEILING` (Brazil 900), else the ceiling its builder holds it to
(GROUND_ROW_BYTES: USGS 800, EGDI 620, passed in, since ground.ts reads lists.ts), else 600. The row table names each
row's ceiling. r346a 1 holds the three. A clean read now exits 0.
