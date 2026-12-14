# The trials of 14 December 2026, for the owner

Run on the live index of the morning's daily run (70,372 species), from the worktree's code, nothing shown on a page.
The files are under bulk\size\r264, bulk\size\r264-try55040 and bulk\search\lift-trial (not in git).

## Size question 1: the synonym rule over every source

**It was not in the code.** Round 255 left out three names by hand (`SYNONYM_LEFT_OUT`); round 262's rule (homotypic
taken, heterotypic left out) was a recommendation you took, never built. It is built now:

- Kew's names file marks a homotypic synonym (`homotypic_synonym`, "T"); the table reads it.
- Every source's synonym match goes through it: TRY's global file, CactEcoDB, AusTraits, the e-Flora, PalmTraits, and
  TRY 55040's matches through GBIF's backbone.
- A name taken through a synonym needs every Kew row of it that leads to the page to be homotypic or a spelling Kew
  lists. Anything else is left out, with Kew's rows as the reason in size-refused.tsv.

**Round 255's 2,148 synonym rows:** 1,540 still taken; **607 now left out as heterotypic** (TRY 465, e-Flora 66,
AusTraits 60, CactEcoDB 16); 1 by your list (Pyrus caucasica). Rhododendron adansonii and Begonia semperflorens now
fall to the rule as well.

The most grown pages losing a figure: Rhododendron ponticum (TRY's R. adansonii), Begonia cucullata (B.
semperflorens), Picea laxa (TRY's Picea glauca, which Kew sinks into it), Sabdariffa gossypiifolia (Hibiscus
sabdariffa), Edgeworthia chrysantha (E. tomentosa), Solanum laxum (S. jasminoides), Cotoneaster coriaceus (C.
lacteus), Ulmus minor (U. canescens), Sorghum bicolor (S. arundinaceum), Rosa spinosissima (R. pimpinellifolia),
Matricaria chamomilla (Chamomilla recutita). Each is Kew's heterotypic placement; the rule follows Kew and guesses
nothing.

**The whole table with the rule:** 1,611 rows taken through a homotypic synonym or a spelling; 1,462 names left out
as heterotypic (TRY 869, AusTraits 225, e-Flora 199, PalmTraits 148, CactEcoDB 21).

**TRY 55040 (through GBIF), by name pair:** 1,640 taken (20 Kew's own name, 1,567 homotypic or a spelling Kew lists,
53 a spelling Kew does not list, below), 1,113 heterotypic left out, 196 left out because Kew holds no row of the name
leading to the page.

**The spellings Kew does not list (a refinement, built; your yes or no).** Robinia pseudacacia and Impatiens
wallerana, which you took on 12 December, are spellings Kew does not list, so a strict rule would leave them out. The
rule as built: where TRY files a name under a page's plant and Kew holds no row of that name at all, it is taken if it is
within two letters of the page's own name. 53 name pairs (49 names) are taken so, listed in
bulk\size\r264-try55040\spellings-taken.tsv. I read every one: gender endings (Trema orientalis/orientale,
Retrophyllum minor/minus, Lithocarpus glabra/glaber), old genus spellings (Evonymus, Gleditschia, Raphiolepis,
Symphoricarpus, Limnanthus, Doryalis), transliterations (Honkenya, Hyeronima, Befaria, Ribes dicuscha) and slips
(Medicosma cunnighamii, Thujopsis dolobrata). None is another plant. The rest of the 249 stay out (e.g. Melilotus alba
for M. officinalis, Rhamnus davurica for R. virgata). If you say no, those 53 go back out.

## Size question 2: a mean more than twice another source's stated maximum

**26 pages**, none with regional words to explain it. The maxima: AusTraits 19, PalmTraits 6 (stem), CactEcoDB 1.
Left out of the count, as the planned row words or hides them: 943 species whose AusTraits figure says "in
Australia" (native beyond it); 149 TRY 55040 maxima not shown (under half the mean, round 262's rule); quoted
sentences; palm leaf blades. No value was changed.

What each page would show (the row first, then "Also:"), the most grown first:

| Page | Grown | The row | Also | Mean / max |
|---|---|---|---|---|
| Chamaedorea seifrizii | 493 | stem to 0.25 m · PalmTraits | 0.8 m, TRY species mean | 3.2 |
| Opuntia polyacantha | 416 | 15 cm · CactEcoDB | 0.6 m, TRY mean | 4.0 |
| Licuala spinosa | 174 | stem to 5 m · PalmTraits | 13.6 m, TRY mean | 2.7 |
| Alchornea ilicifolia | 82 | to 7 m · AusTraits | 18 m, TRY mean | 2.6 |
| Xanthorrhoea johnsonii | 36 | to 5 m · AusTraits | 15.1 m, TRY mean | 3.0 |
| Santalum acuminatum | 34 | to 8 m · AusTraits | 8.5 m tallest of 19 plants (granite outcrops, SW Australia); 25 m, TRY mean | 3.1 |
| Bowenia spectabilis | 26 | to 2 m · AusTraits | 19 m, TRY mean | 9.5 |
| Commelina cyanea | 25 | to 0.1 m · AusTraits | 1.5 m, TRY mean | 14.9 |
| Arenga micrantha | 11 | stem to 2 m · PalmTraits | to 8 m, Silva Sinica via TRY; 8 m, TRY mean | 4.0 |
| Cymbidium canaliculatum | 11 | 0.03 to 0.07 m · AusTraits | 1 m, TRY mean | 14.3 |
| Anopterus glandulosus | 10 | to 10 m · AusTraits | 22 m, TRY mean | 2.2 |
| Mackinlaya macrosciadea | 7 | to 5 m · AusTraits | 18 m, TRY mean | 3.6 |
| Laccospadix australasicus | 6 | stem to 8 m · PalmTraits | to 12 m, AusTraits; 19 m, TRY mean | 2.4 |
| Grevillea manglesii | 5 | 1 to 5 m · AusTraits | 13 m, TRY mean | 2.6 |
| Guihaia argyrata | 4 | stem to 0.5 m · PalmTraits | to 1.2 m, Silva Sinica via TRY; 1.2 m, TRY mean | 2.4 |
| Goodenia decurrens | 2 | to 0.8 m · AusTraits | 2 m, TRY mean | 2.5 |
| Jacksonia sternbergiana | 2 | 1.5 to 5 m · AusTraits | 15 m, TRY mean | 3.0 |
| Calamus thysanolepis | 1 | stem to 5 m · PalmTraits | 20 m, TRY mean | 4.0 |
| Dasypogon hookeri | 1 | to 3 m · AusTraits | 15 m, TRY mean | 5.0 |
| Eucalyptus cunninghamii | 1 | to 3 m · AusTraits | 30 m, TRY mean | 10.0 |
| Eucalyptus cylindriflora | 1 | 1.5 to 6 m · AusTraits | 13 m, TRY mean | 2.2 |
| Gonocarpus mezianus | 1 | 0.2 to 0.3 m · AusTraits | 0.65 m, TRY mean | 2.2 |
| Gompholobium ecostatum | 1 | to 0.5 m · AusTraits | 1.5 m, TRY mean | 3.0 |
| Leucopogon verticillatus | 1 | 0.8 to 4 m · AusTraits | 11.6 m, TRY mean | 2.9 |
| Dianella intermedia | 0 | to 0.4 m · AusTraits | 1.8 m, TRY mean | 4.5 |
| Melaleuca laxiflora | 0 | 0.5 to 2 m · AusTraits | 12 m, TRY mean | 6.0 |

What I read in it (no value changed; your decision): on the 19 AusTraits pages the TRY mean looks the figure that
is off, against floras' figures for an Australian endemic's whole range (Commelina cyanea, a groundcover, 1.5 m; Cymbidium canaliculatum, an epiphytic
orchid, 1 m; Eucalyptus cunninghamii, a mallee to 3 m, 30 m; Bowenia, a cycad, 19 m). Four palms are a stem against
a whole-plant mean (Chamaedorea, Licuala, Arenga, Guihaia: the crown adds to the stem). Opuntia polyacantha is a
low, spreading cactus; 15 cm is right for its height. One option to put to you: where the global mean is more than
twice a stated maximum of another source, the mean is not shown and is listed, as round 262 does for TRY 55040's
maxima. Also: the TRY figures are as the file writes them (13.608184230000001); round 91 rounds them for the page.

## 110 A: the search order (lift the much-grown plant a name means)

5,244 searches: the English names of the 1,000 most grown species, and the hand-off's cases. Files in
bulk\search\lift-trial (changed-any.tsv, changed-scan10.tsv: each search whose first result changes, before and
after, with growers' counts and headline names).

**The rule as trialled** (lift the most grown result holding the words, if grown 1,000+ and 100 times every result
above it): 128 first results change, and **it fixes none of the hand-off's own cases** on the real index. Pothos stays
Pothos chinensis (Epipremnum pinnatum, 468, sits above E. aureum, 25,705: 55 times, not 100); redwood stays Acaciella
glauca (Sequoia, 13,142, above Metasequoia, the pick); christmas cactus stays S. kautskyi (Cylindropuntia, 383, above
S. truncata, 6,802). The unit tests passed because their fixtures lacked those near-misses.

**A looser rule** (the first holder grown 1,000+ and ten times everything above): pothos → Epipremnum aureum and
christmas cactus → Schlumbergera truncata, as the hand-off asks; redwood still not; but **291 first results change**, and
many are wrong: China-rose → Hibiscus rosa-sinensis, Star cactus → Aloe vera, Black sage → Lantana, Billygoat weed →
Madagascar periwinkle, Silver vine → Devil's ivy, Bowstring hemp → Snake plant.

**Why no count rule works:** the wrong lifts are where the typed name is the first result's own real name (Billygoat
weed is Ageratum conyzoides; Silver vine is Actinidia polygama) and a much-grown plant carries it as a loose alias in a
source. Growers' counts cannot tell an alias from a name; any threshold that lifts pothos also lifts these.

**Recommendation: do not reorder.** Keep the order as it is (the name's own holder first) and add one line above the
results when a species grown 10 times more than the first also carries the name: "Most grown under this name:
Epipremnum aureum (Devil's ivy), 25,705 growers' records" with its link. It says what the data says, never puts the
wrong plant first, and gives pothos, christmas cactus and redwood their plant one tap away. Nothing is built until you
say; round 264 then gates the size row alone or with this line.

## What waits on you

1. The spelling rule (53 name pairs): yes or no.
2. The 26 pages where a mean is over twice a stated maximum: **decided 14 December (the owner handed it to Claude):
   the mean is not shown there.** The rule is general, not a list of 26: wherever TRY's global mean is more than twice a
   maximum another source states for the plant, with no regional words to explain it, the mean is left out and the
   page's record says so ("TRY's mean, N m, not shown: over twice <source>'s stated maximum"), as round 262 does for
   TRY 55040's maxima. The row and the other figures show as in the table. Why: two sources contradicting outright is
   not something the site can settle by rule, and rule 3 leaves out what is not matched by rule; on 19 of the 26 the
   mean is the figure that is off, and on the four palms the two measure different things (a stem against a whole
   plant), so neither is wrong but they cannot stand side by side unexplained. Built with round 264, its own unit test.
3. 110 A: the line above the results, or the lift, or neither.
4. No TRY figure goes on a page until you have read this.

## The owner's answers of 14 December (afternoon), replacing the morning's

1. **The 26 pages:** the decision stands, its reason source order (in an outright contradiction the lower-ranked
   source's figure is hidden and listed). **Stopped on the check asked for:** the planned row's order is CactEcoDB and
   PalmTraits; the e-Flora; AusTraits; TRY 55040's stated maxima (A); the tallest measured (B); the global mean. Round
   262's rule hides A, the higher-ranked, where it is under half the global mean: the opposite principle. Put to the
   owner; nothing built.
2. **Chamaedorea seifrizii's PalmTraits stem (0.25 m; RBG Victoria's HortFlora gives trunks to 3 m, UF/IFAS 4 to 12
   feet):** the Corrections record cannot keep a figure off a page. corrections.json is a public list shown at
   /about/corrections; the builder and the size table do not read it. What it would take is set out for the owner.
3. **The 53 spellings: yes.** The 53 pairs read are the allow-list (bulk\size\r264-try55040\spellings-taken.tsv, to be
   copied into the repo as the list the rule reads); a pair within two letters that is not among them is reported in
   size-refused.tsv, not taken.
4. **110 A: no reorder; the line above the results.** Its count carries the label the site already gives the figure
   (the iNaturalist count of records in cultivation), never "growers' records". The trial counts how many of the 5,244
   searches show the line.
5. **Lazy photographs: yes,** with the tests named in MEASURE-UX3-110B and one more: a printed species page still has
   its photographs. A round of its own after 265.
6. **The day-long page hold: not built.** Privacy checked against the hour's sample (below, in the reply).

**Item 1 decided (the owner, 14 December, 16:35 UTC: "Your rec"):** TRY 55040's stated maxima rank below the global
mean. The order: CactEcoDB and PalmTraits; the e-Flora; AusTraits; the global mean; TRY 55040's stated maxima (A);
the tallest measured (B). One rule then covers both cases: in an outright contradiction (over twice, no regional
words), the lower-ranked source's figure is hidden and listed. Round 262's rule (A hidden where under half the mean)
becomes that rule, not an exception; the 26 pages' means stay hidden, as every row source above them outranks the mean.
Built with round 264; the trial's count of pages that change is run again and reported.

**Item 2 decided (the owner, 14 December: "If that is your rec then do it"):** the Corrections record gains an entry
that keeps one source's figure off one page: `done: "withheld"`, with the page, the source, the figure, the reason and
the sources that contradict it by name. The size table reads it and leaves the figure out; /about/corrections shows it;
a unit test refuses an entry that does not hold and checks the figure is gone. First entry: Chamaedorea seifrizii,
PalmTraits 1.0's stem maximum 0.25 m, against RBG Victoria's HortFlora (trunks to 3 m) and UF/IFAS (4 to 12 feet).
Built with round 264.
