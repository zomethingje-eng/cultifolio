# Round 201: a line of links to where growers already write

Built on track A on 4 December 2026, on track-a at d13bcc2, from the review hand-off's round 81 (decision 10; finding
81.1), moved to this track from track B. The finding was read against the code first: "Elsewhere" lists 28 Wikidata
registers and floras and one horticultural source (Missouri Plant Finder); no species page links a site growers write on.

## What was done

Under Cultivation, after the sheet and outside its conditions, so a page with no habitat climate has it too:
"**Where growers write about this species:** search the Pacific Bulb Society's wiki · search PlantZAfrica (South
Africa's National Biodiversity Institute). Searches of other sites for this name; what they hold is theirs, and this
page takes nothing from them (which sites, and why)." It sits before From growers and is in no count of reports or
guides (rule 7).

No source the site reads gives an address on any of these sites (Wikidata holds no identifier read for them), so every
link is a search of that site for the name and says so (rule 2). The table is `src/lib/ui/ref/growers-sites.ts`. Each
site has a fixed rule on what the page already holds (rule 3), an example name, and the day its search was opened in a
browser and answered with results for it:

| Site, as it names its writer | Search | Picked when | Example, 4 December 2026 |
|---|---|---|---|
| The Pacific Bulb Society's wiki | `pbswiki/index.php?action=search&q=` | Kew's life form says bulb, corm, tuber or geophyte (a pseudobulb is not) | Haemanthus coccineus: 10 pages, its own among them |
| PlantZAfrica (SANBI) | `pza.sanbi.org/search?s=` | the native range includes a southern African region (CPP, NAT, TVL, OFS, LES, SWZ, NAM, BOT) | Haemanthus coccineus: 25 results |
| Trees and Shrubs Online (the International Dendrology Society) | `search/search-results/?atitle=` | Kew's life form says tree, shrub or phanerophyte, not succulent, and its climate temperate, subalpine or boreal | Acer griseum: 1 result, its article |
| The American Orchid Society | `aos.org/search-results?s=` | Kew's family is Orchidaceae | Cattleya labiata: species articles of the genus |
| The International Carnivorous Plant Society | `carnivorousplants.org/search/node?keys=` | Kew's family is one of the eight carnivorous families | Drosera capensis, Nepenthes rajah: articles naming them |

This is the first table, for the owner to read; a site is added by a line with its rule, example and day.

## Rule 5

`/about/how`, #ids's rules in full, one item added (`#where-growers-write`), folded: "Under Cultivation, "Where growers
write about this species" links searches of other sites for the name, each labelled by who writes it, chosen by a fixed
rule (the table, with each search checked on its day): the Pacific Bulb Society's wiki where Kew describes a bulb, corm,
tuber or geophyte; PlantZAfrica where the native range includes southern Africa; Trees and Shrubs Online for a temperate
tree or shrub; the American Orchid Society for an orchid; the International Carnivorous Plant Society for its eight
families. Nothing on them is read, quoted or counted, what they hold is not checked, and they are not this site's
growers. A group none of them covers, cacti and other succulents for now, has no line." r85a's visible words: 7,243,
unchanged.

## Pushed back, or left

- **LLIFLE (cacti and succulents).** The site most growers name has no search a link can carry (no form, no query read),
  and its species addresses carry a number of its own (`/Encyclopedia/SUCCULENTS/Family/<family>/<number>/<name>`). A
  link needs its index of names read once, with its day, and matched by name, as the finding proposes: a read of an
  outside site and a new file kept by the build, a corpus step. The coordinator decides it after reading LLIFLE's terms
  and robots.txt (4 December). Until then cacti and
  succulents have no line, and /about/how says so.
- **CactiGuide.** Its addresses are made from the name, but every request meets a bot check; a link a reader's browser
  may be stopped at, and that this site cannot check, is left out. Kept out (the coordinator, 4 December: the owner asked
  for nothing CactiGuide-specific).
- **IOSPE and OrchidRoots.** No search address found that answers with the name; the American Orchid Society's covers
  orchids for now.
- **The Florida Council of Bromeliad Societies.** Its photograph index is by genus, with numbered records and no search
  by name; and its index page carries two links to unrelated pharmacy sites. Left out.
- **The Baker sheets.** Not a site with an address per name.

## For the owner

- **Whether a list of links counts as a new source** (the finding's question). Built here as decided in REVIEW.md's
  decision 10: links only, no figure and no text taken, so "the data sources stay as they are" holds. If he reads it
  otherwise, the line is one `{#if}` to remove.

## Found by the Chromium suite (4 December, on 941092c)

- r84e 7 counts "not checked" on a page of refusals, where it means a source that did not answer (rule 2). The line's
  "has not checked what they hold" was a fifth. It reads "what they hold is theirs, and this page takes nothing from
  them": the page never asks those sites, so "not checked" was the wrong state as well as one too many (and the test
  bars "not read" too).

## Tests

- `tests/unit/r201a-growers-sites.test.ts`: the rules (a cactus picks none, an orchid the AOS, a sundew the ICPS, a Cape
  bulb both bulb sites, a temperate tree Trees and Shrubs Online, a subtropical one none, Welwitschia PlantZAfrica, a
  succulent shrub not Trees and Shrubs Online, a pseudobulb not a bulb); each search on its site's host over https with
  the name as `+`-joined words, an example and a day; /about/how naming each site and rule. On 8ad255b + d13bcc2: FAILED,
  each. 4 of 4.
- `tests/e2e/r201b-growers-sites.spec.ts`: Welwitschia mirabilis (Namibia; no habitat climate on its fixture) links one
  search, PlantZAfrica's, under Cultivation, outside From growers, with its words and its link to /about/how; Copiapoa
  cinerea has no line and no site link. On 8ad255b + d13bcc2: 1 FAILED, 2 passed (it guards the rule's other side).
- "Every link in the table answers": each search was opened in a browser on 4 December 2026 and answered with results
  for its example (the table above). A test cannot open them: the browser suite runs offline, and PlantZAfrica refuses a
  request that is not a browser's (403).
