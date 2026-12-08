# Round 240: the plant everyone means is found by its English name (8 December 2026)

The second review's round 87. Round 192 matched the common dandelion by hand: Kew's Taraxacum sect. Taraxacum reads its
records and photographs under GBIF's Taraxacum officinale (5394163). The page still had no English name
("wikidata.names: none"; GBIF's names "skipped"), its title named none, and `/api/search?q=dandelion` gave 43 rows
without it.

## What changed

1. **A hand key's names** (src/lib/dossier/build-kew.ts, `handNames`). A Kew page asked GBIF for no common names under
   any key. A key the hand list gives the page is its plant by the owner's match, so GBIF's common names under that key
   are now read, as a GBIF page reads its own and as a page merged here lends its names (`extraNames`). None is written
   by hand (rule 3). A binomial this reference holds as another species is dropped and said, as on a GBIF page. A key
   that does not answer is said as not answered (rule 2), and the page keeps the names it has. A page whose keys come
   from Kew's synonymy asks for nothing, as before: those keys are other names Kew files under the plant, and their
   names stay theirs. GBIF holds 15 English spellings under 5394163, read 8 December 2026: "Common Dandelion",
   "Dandelion", "Blowball", "Lion's Tooth" and others. Under the index's rule the page is headed "Common dandelion".
2. **A name in another script never heads a page** (src/lib/dossier/index-entry.ts, `preferredInLead`). Round 176 let a
   name a source marks preferred, in any language, head the page where the Wikipedia lead uses it (Peyote). Camellia
   sasanqua was headed "サザンカ", GreenList's preferred Japanese name, which the lead quotes in brackets. The rule now
   takes only a name in the Latin script, as Wikidata's names are taken (round eighty). The page is headed "Sasanqua
   camellia", which three sources give.
3. **"Turk's cap" finds its plant** (src/lib/core/search-files.ts). In a phrase, each plural word was read under its
   singular's start (round eighty-one, "hens and chicks"). "turks cap" read "turk" (turkestanica, turkmenica, ...) and
   "cap" (capensis, ...), both too common to read, and the live search answered nothing. The whole index's search put
   Malvaviscus arboreus first. Where every word's start is too common, a plural is now read as typed: "turks" alone is
   light. A name that holds only the singular is then not among the candidates, where before nothing was.

## The 1,000 most grown species, by a source's English name

On the live site on 8 December 2026: the 1,000 species the growers' list counts most, each searched by its heading's
English name, or failing one, the English name the most sources give in its record
(scratchpad r240/top1000.py, top1000-before.json).

- 968 on the first screen (the search box shows six species rows).
- 2 not found: Malvaviscus arboreus by "Turk's-cap" (3 above), and Camellia sasanqua by its heading "サザンカ" (2 above;
  "sasanqua camellia" finds it first).
- 30 with no English name from any source in their record. Ixora coccinea, loquat (Eriobotrya japonica), Clivia
  miniata, Eucalyptus camaldulensis and 26 more. Each has a GBIF key under which GBIF gives no English name. A page with
  a GBIF key was never asked Wikidata's names: `--fill wikidata-names --keyed`, built in round eighty and left off then
  by the owner's decision. The rule is the one every page without a key has been read by since; round 176 added the
  generic-noun, shared-name and debris rules that answered round eighty's worry (29 of 69 would have shown "Pitcher
  plant"). Its dry run's count, and whether the fill is run, are recorded below once the lock is free.
  Several of the 30 are found by their names already through the Wikipedia title ("loquat" finds Eriobotrya japonica
  first), so the count of species not found is smaller than 30.

## Tests

- r240a (new): `handNames` reads the hand key's names and says how many and from which key; drops a held binomial and
  says so; a refusal is "not answered" with no rows; none is "none". With GBIF's English rows for 5394163 (fixture of 8
  December 2026), the index's rule heads the page "Common dandelion" and keeps "dandelion". The Kew builder, run with a
  hand key, asks for the names once and holds them; run with a key from Kew's synonymy, it asks nothing and says
  gbif.vernacular skipped. FAILED on efc2527 (no `handNames`; the builder skipped gbif.vernacular for every Kew page).
- r240b (new): Camellia sasanqua's names and lead give "Sasanqua camellia", and Peyote still heads Lophophora
  williamsii. Over an index where more than `SEARCH_CAP` entries begin "turk" and as many begin "cap", the key files
  answer "turks cap", "Turk's-cap" and "turk's cap" with Malvaviscus arboreus first, as the whole index does. FAILED on
  efc2527, 4 of 5 (the two files set back for one run).
- The review's cases, through the key files built in memory from the live index of 8 December 2026 with this round's
  code (scratchpad r240/zz-f.ts, the reader the Worker uses, `grown` included): "loquat" Eriobotrya japonica first,
  "almond" Prunus amygdalus first, "peyote" Lophophora williamsii first, "Indian-dope" and "wax begonia" each their page
  (Lophophora williamsii, Begonia cucullata). "dandelion" with the dandelion's entry given the names this round's builder
  reads (`indexNames` of the fixture: "Common dandelion", then "Dandelion" and five more): Taraxacum sect. Taraxacum
  first, and first for "common dandelion" too. The live check after the corpus step asks the live search.

## Corpus

The dandelion page is rebuilt with this round's builder and the index made again after the deploy. Neither the heading
nor the search changes on the live site before then.

Done 8 December 2026 (docs/REVIEW-ROUND-242.md, its corpus step): the first rebuild stopped on Wikidata's timeout and
was put back from its backup, and showed the build's names mark writing over this round's words (fixed in round 242);
the second kept its item and the words. Live: "dandelion" gives the page first, headed "Common dandelion". The --keyed
fill was decided and run in round 242 (999 pages given English names).
