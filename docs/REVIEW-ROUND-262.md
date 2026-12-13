# Round 262: TRY request 55040, the trial (SIZE-3's round 107)

12 December 2026. Nothing is shown on a page. Round 108 (the size row's TRY lines) waits on the owner's reading of this.

The file was read as a stream out of its zip (`unzip -p`, never extracted): 18,086,062 rows in 50 seconds. Kept:
313,971 rows of plant height vegetative (trait 3106) after the cuts, and 30,034 of plant height generative (3107, kept
for later, not used). The cuts of the 983,432 vegetative rows: 645,304 duplicates, 12,152 with an error risk above 4
(counted after the duplicates, so lower than SIZE-3's 66,675, which counted every row), 10,039 with no value, and
1,966 from PalmTraits (read from its own file). SIZE-3 counted 315,937 left; 313,971 plus PalmTraits' 1,966 is that.

Code: scripts/size/try55040-extract.ts (the pass), scripts/size-try55040.ts (the trial),
scripts/size/try55040-lib.ts (the rules), scripts/size/try55040-datasets.ts (the datasets' classes),
tests/unit/r262a-try55040.test.ts. Output in bulk/size/try55040/ (not in git): a-stated.tsv, b-measured.tsv,
a-datasets.tsv, refused.tsv, unit-slips.tsv, disagreements.tsv, trial.json.

## How a row is matched

Through GBIF: `AccSpeciesName` to the backbone's species usages (an accepted usage wins over a synonym of the same
words: "Acer rubrum" is also a synonym of Acer saccharinum), then to the one page holding that key; where no page holds
it, a page whose name is the same words GBIF accepts. Then the contributor's own `SpeciesName` must lead to the same page.
This second test matters: TRY files "Abelia × grandiflora" under Abelia chinensis. Refused and logged: 5,339 rows of a
variety or subspecies, 384 of a hybrid, 181 that TRY moved to a species with its own page here, 4,060 whose own name GBIF
does not hold, and 74,340 rows of species with no page here (refused.tsv).

## 1. The floor (SIZE-3's table, against its rough count)

| Set | Species here | Not in the global file | SIZE-3's rough count |
|---|---|---|---|
| Any kept height row | 15,703 | 4,924 | 16,756 (5,299) |
| A. A stated maximum (or range) | 8,119 | 1,402 | 11,567 (2,463) |
| B. Single plants in the native range: one or more | 8,279 | 2,772 | 8,910 (2,704) |
| B. Five plants or more | 3,640 | 1,214 | 4,321 (1,263) |
| A, or B with five or more | 9,893 | 2,341 | 13,081 (3,409) |

Why lower: (a) the second name test and GBIF's keys refuse what an exact name match took; (b) A counts only datasets of
a class (16 of 47) and a regional one only for its natives: Pladias left 681 species out as not native to Czechia-
Slovakia, PLANTATT 384, Silva Sinica 325, LEDA 298; and a "minimum only" is no maximum (KEW African 442 species); (c)
SIZE-3's A counted a minimum alone; (d) B's plants must lie inside the native range (6 below). 1,955 species of the
global file have no kept row here. Among the most grown 300: A 158, B 64.

## 2. The datasets of class A (scripts/size/try55040-datasets.ts)

Used (16): worldwide, compiled from floras or a handbook: the FET database (Wirth and Lichstein), Moles et al. 2004,
Liu et al. 2019, Wagenführ's Holzatlas, Onstein et al.'s Annonaceae. Regional, each kept to species Kew gives as native
there: Silva Sinica (China), Pladias (Czechia-Slovakia, Kew's area), PLANTATT (Britain and Ireland), LEDA (north and
middle Europe), BIOPOP (Germany), the Italian alpine flora (Italy), BASECO (France), the Flora of Romania, Kew's African
traits (tropical and southern Africa), the Canary Islands flora (Barajas Barbosa et al.), the Cape's (Onstein et al.).

A rows by dataset: Silva Sinica 2,124; LEDA 1,890; FET 1,869; Italian Alps 1,599; Moles 1,474; Pladias 1,415; PLANTATT
1,114; BASECO 626; KEW African 527; Liu 511; Romania 322; Canary Islands 260; Wagenführ 113; BIOPOP 81; Cape 39;
Annonaceae 15. In all 13,979 rows for 8,119 species.

Not used (31): plants measured at the dataset's own sites (a site's tallest is not the species' maximum: the
Neotropical database's site means, Morocco's steppe, the Atlantic forest's upper percentile and others), one common-
garden experiment, three whose reference does not say where its maxima come from (Chinese Traits, the XFT database,
Koike's plots), and eight "unpub." datasets. The full table, with each dataset's rows, species and references, is
a-datasets.tsv.

A fault found and fixed before this count: Silva Sinica, Pladias and FET write their maxima as kind "Single" with the
name "Plant height maximum"; the first rule read them as single plants. The name now decides (r262a 1).

## 3. Matches through a synonym among the most grown 300 (the owner reads these)

Renamed, the same plant (recommended: taken): Salvia rosmarinus (Rosmarinus officinalis), Platycladus orientalis
(Thuja orientalis), Styphnolobium japonicum (Sophora japonica), Dasiphora fruticosa (Pentaphylloides fruticosa),
Feijoa sellowiana (Acca sellowiana), Eriobotrya japonica (TRY files it under Rhaphiolepis bibas; Kew keeps Eriobotrya),
and two spellings: Impatiens walleriana (wallerana), Robinia pseudoacacia (pseudacacia).

Another wild taxon sunk into the species (recommended: left out, as the owner decided for Pyrus caucasica and
Rhododendron adansonii in round 255): Malus domestica (Malus sieversii, the wild apple of Central Asia), Salix
babylonica (Salix capitata), Melia azedarach (Melia toosendan), Cryptomeria japonica (Cryptomeria fortunei, the Chinese
form), Pieris japonica (Pieris taiwanensis), Carissa macrocarpa (Carissa praetermissa).

Recommended as the rule, so it is not decided name by name: a homotypic synonym (the same type renamed, or a spelling)
is taken; a heterotypic one (a different taxon Kew sinks into the species) is left out. Kew's names file says which.

## 4. A's maximum beside the global file's mean

50 species with both, the most grown first, are in trial.json (check4). Every one where the maximum is below the mean:
1,132 rows. Most are close: 298 within a tenth; 470 under three quarters of the mean; 162 under half; 44 under a
quarter. The far ones are of three kinds: an aquatic's height above the water (Nymphaea alba 0.05 m, Trapa natans 0.03
m, LEDA), a regional flora's smaller trees (Pinus halepensis 4 m in BASECO against 17.7; Ternstroemia gymnanthera 5 m in
Silva Sinica against 30), and a compiled figure that reads wrong (Juniperus virginiana 4 m in Moles et al. against 22.4;
Castanea dentata 7 m against 34). By dataset: Moles 240, Silva Sinica 176,
LEDA 151, BASECO 120, FET 101, PLANTATT 95, Liu 94, others fewer.

Recommended for round 108: a stated maximum under half the global mean is not shown, and is listed (162 rows); one
closer is shown, as each source's own figure, never blended.

## 5. B's tallest beside A's maximum

50 species with both are in trial.json (check5). Every one where the measured plant is more than half again as tall as
the stated maximum: 220; 115 over twice, 44 over three times. The Tallo Database gives 141 of them (Murraya paniculata
10 m against Silva Sinica's 3; Magnolia figo 10 against 3; Cornus kousa 12.2 against FET's 7). Tallo's trees carry no
mark of planted or wild for most rows, and a street tree inside the native range passes the range test.

Recommended for round 108: where B's tallest is more than half again a stated maximum, B is not shown and is listed;
and Tallo's rows count toward B only with a second dataset among the five plants.

## 6. B's plants the native-range test left out, by dataset

The Tallo Database 5,270; Mediterranean herb layer, Sardinia 1,797; Tundra Trait Team 1,299; the Xylem/Phloem
Database 776; San Francisco Bay grasses 762; Pinnacle Reserve, ACT 730; north-eastern North America 692; TraitDunes 640;
California coastal grassland 433; New York old fields 392 (the rest in trial.json). B's other cuts: 23,054 single rows
with no coordinates, 8,300 grown in a garden or an experiment, 4,992 juvenile; 4,635 species had fewer than five plants.

## Round 105's two checks, on the same table

With rounds 255's rows: 147 possible unit slips and 3,465 disagreements that involve a TRY 55040 row
(unit-slips.tsv, disagreements.tsv). Reported; nothing changed.

## The rule checks

(1) Every row has its dataset's reference (column 26, as written), "TRY 7.0, request 55040" and the day read. (2) No row
says wild; B's words are "measured in its native range". (3) Unstated rows are kept and nothing is inferred from them.
(4) The two citations for /about/data: Kattge et al. 2020, Global Change Biology 26(1), 119-188, doi:10.1111/gcb.14904,
and each dataset's reference; licence CC BY.

## For the owner

Read 2 (the datasets), 3 (the synonym rule), 4 and 5 (what is held back) before round 108.
