# Round 277: the ecoregions on the species page (UX-4's round 112)

The owner's decisions of 15 December, row 12: the coastal-cell fix first, then the floor, then the no-tenth sentence as
two. Rebuilding every page stays with the coordinator.

## What a reader sees

In "Where it grows wild", under the native range's sentence:

> Its wild records fall in 3 ecoregions, counted by the 37 places (cells of the climate grid) that hold a wild record:
> Atacama desert (31), and 2 more. 4 places fall outside the map's ecoregions. Biomes: Deserts & Xeric Shrublands (32),
> and 1 more.
> Ecoregions: RESOLVE Ecoregions 2017, CC BY 4.0; read 2026-12-15.

"and 2 more" opens in place (one fold, no script) on what is under the floor: "2 ecoregions hold under a tenth of its
places each (2 places in all)." Names under the floor are never given.

The facts list in What it is gets an Ecoregion row after Native to: the first name the section gives, then "and N more"
("Atacama desert and 2 more"), linked to the line. A page where no ecoregion holds a tenth reads "Spread across 58
ecoregions. None holds a tenth of its places, counted by…", and its row reads "spread across 58 ecoregions".

Ecoregion and Biome are glossary words (each a link to its entry), in the map's own sense. The verb is "fall in": the line says where
the records are, never that the plant prefers, needs or is adapted to a place.

## The rules

- **The unit** is the climate's own: a place is a cell of the climate grid that holds a wild record, counted once. The
  tally is taken from the same cells the habitat climate reads, so the counts add up to the climate's
  (`tallyEcoregions`, src/lib/climate/ecoregion-source.ts; stored as `climate.ecoregions` in the dossier).
- **The coastal fix** (row 12, first): a cell whose centre falls outside every ecoregion takes the one covering the
  largest part of it, sampled at 20 by 20 points (`largestCover`; scripts/ecoregion-grid.ts). Ties go to the lower id.
  Rock and Ice is used only where no ecoregion touches the cell, and the cell is outside only where nothing does.
- **The floor** (row 12, second): named only at a tenth of the places and at least two (`ECO_FLOOR`), three named
  (`ECO_NAMED`), then "and N more". An id the table does not hold is counted, never named.
- **The names and biomes** are the map's, letter for letter (src/lib/dossier/ecoregions.json, read from the map's
  Ecoregions2017.dbf, md5 5d568e0d7b25602a12bba18baf0b03ba).

## The coastal fix, counted

The grid (7200 by 3600, 0.05 degrees) has 8,667,655 cells in an ecoregion: 8,532,403 by their centre, as before, and
135,252 recovered by the largest part, 12,561 of those Rock and Ice only. Built in 9 s.

On the dry run's sample of 1,033 pages (the morning's sample, the same keys):

983 pages had a tally in both runs; no page's count of places changed (the fix moves places into an ecoregion and
adds none).

| | Before the fix | After |
|---|---:|---:|
| Places outside every ecoregion | 27,919 | 3,602 |
| Places recovered | | 24,317 |
| Median page's share of places outside | 3.8% | 0% |
| Pages with over a quarter of their places outside | 56 | 5 |
| Pages where no ecoregion holds a tenth | 38 | 29 |

9 of the 38 no-tenth pages gain a row (*Hibiscus syriacus*: Taiwan subtropical evergreen forests, 67% of its places);
158 pages' named rows change, the largest on islands and coasts (*Epipremnum aureum*: 53% Society Islands tropical
moist forests and 47% outside, then 100% in them).

Both dry runs asked GBIF's public occurrence search for the pages the bulk download leaves to the API path (about 533
anonymous requests each): `--offline` still asks for those, and a dry run keeps no answer. It was found after the runs
and reported to the coordinator.

## The species page's first download

The words are put together by the page's server (`ecoregionView` and `ecoregionWords`) and reach the page as data; the
page's script carries neither the 847-row table nor the words' code.

## Rock and Ice (decided 15 December, DECISIONS.md D14)

"Rock and Ice" (id 0 in the map's table, biome "N/A") is the map's class for land with no ecoregion, not one of the 846.
The tally (`tallyEcoregions`) keeps its places apart (`ice`, stored only where there are any) from the places in no
polygon (`outside`). They are never one of the N ecoregions and never a biome. Where they reach the floor, the line
says them in lower case: "4 places lie on rock and ice, which the map gives no ecoregion." Under the floor they count with
the places outside. The cover rule takes Rock and Ice for a cell only where no ecoregion touches it. So the 24,317 places
recovered by the coastal fix are all in real ecoregions; the reviewer's 12,561 counts grid cells filled with Rock and Ice
alone, not pages' places. How many pages reach the floor on rock and ice is known only after the rebuild. Tests: r277a 1
and r277b 7.

## The species page's first download, and what the server draws

Measured on round 276 as rebased onto round 280 (cc49e29f), whose page sent 296,839 B of the 296,960 B ceiling. Drawn as a Svelte component, the line took the
page to 297,267 B. So the server draws it: `ecoregionHtml` (src/lib/ui/ref/ecoregion-words.ts) returns the line as
markup, and the page puts it in place with one `{@html}`, inside `#ecoregions` (its styles in the page's own block; the
component is gone). The glossary words are drawn as Term draws them before the page starts, a link to the entry
(round 214), so `terms.ts`, in every page's script, gains no tip, and the facts row's "Ecoregion" is plain. The page
now sends **296,898 B** (+59 B on round 276, 62 B under the ceiling); the bytes came from the page's own markup for the
line, now built on the server. The reviewer's list moved more to the server: the facts row ("Ecoregion", drawn by
`ecoregionRowHtml`) and the line's wrapper are now in the markup, so the page holds one bare `{@html}` for each, and
the list's and the line's styles are `:global` under their parent's class.

Every name and figure in that markup is escaped on the server, by `esc` in src/lib/ui/ref/server-markup.ts (`&`, `<`,
`>`, `"` and `'` as entities), applied to each piece of text as it is joined: the lead, the fold's words, the places
outside, the biome and the map's line; the two glossary links are built by `termLink` from a fixed anchor, escaped too.
Nothing from the table or the tally reaches `{@html}` unescaped. r277b 6 draws a page whose ecoregion names hold `<`,
`&` and a script tag and finds each as entities, never as markup.


## The reviewer's list of 15 December

- **The fold in a p.** The lead was a `<p>` holding the `<details>` fold; a details may not stand in a p, so a parser
  closed the p before it, and the fold and the sentences after it fell outside the line's style ("and 2 more." on a
  line of its own). The lead is now a div. r277b 6 finds no p holding the fold in the markup, and r277c 1 finds the fold
  inside the lead's element on the page.
- **The day.** The line's "read <day>" came from the names table, not from the grid that made the tally. The grid's
  loader now puts the day the map was read onto the grid (its `built`) in the tally's `map`, and the line takes it from
  there; a tally from before takes the names table's (r277b 8).
- **The dry run's file**, dry-run-ecoregions.jsonl in the working folder, is removed when a dry run starts; it was only
  ever appended to. It is written again only where a page's ecoregions are derived, so a dry run with no grid leaves
  nothing (r86r). A dry run sends nothing: --offline-ask is refused with it (round 279).
- **The grid's day** is taken by a match, not cut from the time with `slice(0, 10)` (r84u's rule).
- **The link to the line.** "ecoregions" is one of Where it grows wild's anchors, so a phone opening #ecoregions opens
  the fold first.
- The schema's comment counts `ice` in the sum.

## Pushed back

- **The CSV.** The CSV is written from the index, not the dossiers, and the index holds no tally. A column means a new
  index field and an index rebuild: left for a later round, with the coordinator.
- **Every page's rebuild** is the coordinator's: the tally is written when a page's climate is derived, so pages show
  the line as they are rebuilt with `--ecoregions <dir>` (the new grid, bulk/ux4/eco-coast/) or with the grid copied to
  bulk/ecoregions/ once the daily run has ended.

## For the coordinator: putting it live

1. Once the daily run has ended, copy bulk/ux4/eco-coast/ecoregions-005.u16 and .json over bulk/ecoregions/ (or pass
   `--ecoregions bulk/ux4/eco-coast` to the build), and src/lib/dossier/ecoregions.json is this round's.
2. Rebuild the pages (their climates are derived again with the tally); the index and the upload as for any rebuild.

## Tests

- tests/unit/r277a-ecoregion-tally.test.ts: the tally in the climate's unit, its order, the provider's envelope, the
  names table letter for letter, and `largestCover` (5, new with the coastal fix).
- tests/unit/r277b-ecoregion-words.test.ts: the names and counts, the floor, the no-tenth sentence, the facts row, no
  line without a tally, never about the plant, the line and the row as the server draws them (every word escaped, no p
  holding the fold), Rock and Ice, and the grid's day.
- tests/e2e/r277c-ecoregions.spec.ts: the line on the fixture page Copiapoa humilis (a made-up tally on its fixture
  dossier: 31 places in the Atacama desert, one each in Chilean Matorral and the Sechura desert, four outside), the
  fold, the facts row, no line on a page with no tally, and no sideways scroll at 320 px with the map's longest name.
- The fold is pressed by r277c 1 alone: r69p-disclosure and its list walk the .svelte files, and this fold is drawn by
  the server, so they do not see it (an earlier draft of this record said they did; they are unchanged).
- tests/unit/r198a and tests/e2e/r198b: the glossary's two new words (57 entries). terms.ts and r103b are unchanged:
  the two words are drawn as links, with no tip.
- tests/unit/r87p-about and r67p-about-seams: RESOLVE Ecoregions 2017 is a source in /about/how's table, its opening
  list, /about's sentence (src/routes/about/sources.ts) and the footer, with its licence.
- tests/unit/r74-spaces.test.ts: "places" here is the climate's unit, a cell of the grid, never a grower's space.
