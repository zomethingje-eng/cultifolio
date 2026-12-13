# Round 255: size in habitat, the table and its trial (no page changes)

The owner's size hand-off of 11 December 2026 (SIZE.md, its round 90) and its addendum of 12 December (SIZE-2.md, its
rounds 104 to 106). This round builds the table and reports the trial. **Nothing shows on a page before the owner has
read this record** (SIZE.md; SIZE-2: "Nothing shows before the owner has seen them"). The size row is a later round.

Code: scripts/size-table.ts (reads the sources, matches, writes the table and the trial), scripts/size/size-lib.ts (the
rules: whole-name matching through Kew's ids, the native rule, the e-Flora's sentence, the two checks below),
scripts/size/xlsx.ts. Test: tests/unit/r255a-size-table.test.ts (14). Run on 12 December 2026 against the index of the
day's corpus (68,372 species); the files it wrote are in bulk/size (not in git):
size-statements.tsv, size-refused.tsv, growth-forms.tsv, size-trial.json, size-unit-slips.tsv, size-disagreements.tsv.

## What was read

| Source | Read | Matched to a Kew species | With a page here | After the native rule | Rows | Through a synonym |
|---|---|---|---|---|---|---|
| TRY, species mean traits (CC BY) | 24,704 heights | 21,562 | 13,093 | 13,093 | 12,734 | 1,534 |
| CactEcoDB V1 (maximum, cm) | 937 | 914 | 846 | 846 | 830 | 98 |
| AusTraits 7.0.0 (a species' maximum, metres, not cultivated) | 22,591 taxa | 18,083 | 6,669 | 4,979 | 4,917 | 292 |
| e-Flora of South Africa v1.42 (the sentence, quoted) | 14,068 stating a height | 13,291 | 5,884 | 5,242 | 4,961 | 224 |

23,442 rows for 21,455 species (31% of the index); 1,933 species have two sources or more. 38,858 names were not taken,
each with its reason in size-refused.tsv (no Kew match, a name Kew leads to two species, no page here, not native where
the source describes it, a second name of one source for one page).

## Coverage

- The most grown: 238 of the 300 have a size; 718 of 1,000; 3,014 of 5,000.
- By family (species in the index, with a size): Cactaceae 1,629, 831 (51%); Proteaceae 89%; Myrtaceae 74%; Asphodelaceae
  53%; Fabaceae 44%; Aizoaceae 38%; Arecaceae 786, 165 (21%); Crassulaceae 23%.
- The gaps SIZE-2 106 names, measured: Orchidaceae 4,755, 343 (7%); Araceae 914, 47 (5%); Bromeliaceae 1,009, 11 (1%);
  Nepenthaceae 214, 5 (2%).
- Among the most grown 200, still none: Acer palmatum, Euphorbia milii, Catharanthus roseus, Aloe vera, Cordyline
  fruticosa, Dracaena trifasciata, Kalanchoe blossfeldiana, Epipremnum aureum, Monstera deliciosa, Anthurium andraeanum,
  Spathiphyllum wallisii and others: mostly house plants no trait set measures in the wild.

## For the owner to read: the synonym matches among the most grown 300 (16)

Each row is a source's name that Kew holds as a synonym of the page's species. The size row shows the source's figure
under the page's name and says "as <name> in <source>". Read them before the row ships (SIZE.md, round 91):

| Page | Source's name | Source |
|---|---|---|
| Kroenleinia grusonii | Echinocactus grusonii | CactEcoDB |
| Melaleuca viminalis | Callistemon viminalis | AusTraits |
| Melaleuca citrina | Callistemon citrinus | AusTraits, TRY |
| Callianthe picta | Abutilon pictum | TRY |
| Begonia cucullata | Begonia semperflorens (Kew holds two: Link & Otto a synonym, Hook. illegitimate) | TRY |
| Camphora officinarum | Cinnamomum camphora | TRY |
| Cosmos bipinnatus | Cosmea bipinnata | TRY |
| Chrysalidocarpus lutescens | Dypsis lutescens | TRY |
| Rhododendron indicum | Loiseleria indica | TRY |
| Solanum lycopersicum | Lycopersicon esculentum | TRY |
| **Pyrus communis** | **Pyrus caucasica** | TRY |
| **Rhododendron ponticum** | **Rhododendron adansonii** | TRY |
| Salvia rosmarinus | Rosmarinus officinalis | TRY |
| Heptapleurum arboricola | Schefflera arboricola | TRY |
| Tecomaria capensis | Tecoma capensis | TRY |

My reading (15 pages; Melaleuca citrina from two sources): twelve are the same plant under an older or moved name. Two (bold) are lumps: TRY measured a wild
Caucasian pear and a narrow rhododendron that Kew now sinks into the species, so the figure is of a part of it, not of
the species as the page means it. Begonia semperflorens is a garden name whose author TRY does not give. My
recommendation: a synonym match of the most grown is taken only where the source's name was not a separate wild
taxon (the two in bold, and the Begonia, left out); the full list of synonym matches (2,148) is in size-statements.tsv
(how = synonym) for any further reading.

## SIZE-2 105: the two checks (reported; no value changed, nothing chosen)

- **Unit slips: 29** pairs more than three times apart where one times 10, 100 or 1,000 lands within a quarter of the
  other (size-unit-slips.tsv). All 29 are an AusTraits maximum against a TRY mean. Most are a tall maximum beside a
  small mean (Flagellaria indica, a climber, 26 m against 2 m; Toona ciliata 45 m against 4 m), which a mean of young
  or measured-low plants can give without any slip. The clear slip is the other way: Bowenia spectabilis, a cycad, TRY's
  mean 19 m against AusTraits' maximum 2 m.
- **Disagreements: 382** (size-disagreements.tsv, the most grown first): 230 more than three times apart, 152 a
  maximum below a mean. 375 of 382 are AusTraits against TRY. The likely reason for most: AusTraits' maximum is of the
  plants measured in Australia, while TRY's mean is of the species wherever measured. Codiaeum variegatum (AusTraits
  5 m, TRY mean 6 m) and Combretum indicum (1 to 3 m, TRY 8 m) are widespread species whose Australian plants are a part.

What follows for the size row (round 91's order puts AusTraits before TRY): where AusTraits and TRY disagree, the row
shows AusTraits' figure, says it is of plants in Australia, and lists TRY's beside it. I recommend the row say "in
Australia" whenever the AusTraits figure is shown for a species native beyond Australia.

## SIZE-2 104: PalmTraits 1.0 and the aquatic plant height set: not fetched

Both are on Dryad, both CC0 by Dryad's own records (read 12 December 2026): PalmTraits 1.0, doi:10.5061/dryad.ts45225
(confirmed: "Data from: PalmTraits 1.0, a species-level functional trait database for palms worldwide", published 9
September 2019, its file PalmTraits_1.0.txt, 380,096 bytes); the aquatic set, doi:10.5061/dryad.m37pvmdcv (published 7
April 2026, a README.md and nine sheets). Dryad's API now answers a file download "Unauthorized, must have current bearer
token" (401), and its public download link answers 403 to a script. A key needs a Dryad account, the owner's step; the
block is not worked around. Palms stay at 21% until then.

**For the owner:** download the two files in a browser and put them in bulk\size\dryad\ (PalmTraits_1.0.txt and
README_for_PalmTraits_1.0.docx from the first; README.md and the Data_S sheets from the second), or make a Dryad account
and its API key for the PC. Either way the next trial run reads them.

## SIZE-2 106: the label count: stopped, as the hand-off asks

The GBIF download on the PC is a SQL download with fixed columns: no occurrenceRemarks, fieldNotes, dynamicProperties
or habitat field, and no MeasurementOrFact extension. Getting them is a new download under the owner's GBIF account,
his step. Nothing counted, nothing stored.

## What waits for the owner

1. The synonym matches above (and the recommendation on the two lumps and the Begonia).
2. The "in Australia" wording when an AusTraits maximum is shown for a species native beyond Australia.
3. The two Dryad files (SIZE-2 104), and whether a new GBIF download with note fields is wanted (SIZE-2 106).

The size row (SIZE.md 91, with SIZE-2's words) is built after he has read this.

## The owner's decisions (12 December 2026: "Go with your recommendations on the size trial")

1. The synonym matches: the twelve that are the same plant under an older or moved name are taken. Three are left out,
   each named with its reason in the table's refusals: Pyrus caucasica (TRY) for Pyrus communis and Rhododendron
   adansonii (TRY) for Rhododendron ponticum, wild taxa Kew now sinks into the species, so the figure is of a part of
   it; Begonia semperflorens (TRY) for Begonia cucullata, a garden name with no author given. The rule is by name, not
   by judgement on the day: `SYNONYM_LEFT_OUT` in scripts/size/size-lib.ts, read by the table.
2. Where the size row shows an AusTraits figure for a species whose native range goes beyond Australia, it says "in
   Australia". Built with the size row.
3. The two Dryad sources wait for the owner's download (or a Dryad key); the size row ships without them, and palms
   stay at 21% until then. The label count (SIZE-2 106) waits for a new GBIF download, his step.

The size row (SIZE 91 with SIZE-2's words) follows round 258 in the queue, as planned.

