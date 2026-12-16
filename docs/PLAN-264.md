# Plan: round 264, the size table's answers and the line above the search results

**Shipped without the line (the owner, 16 December): see "The decision: the line held" below. What follows describes
the line as built; it is kept on the branch `round-264-line`.**

Round 264 was first built on 14 December 2026, before the owner's answers. This is the round rebuilt to match them
(docs/TRIALS-264.md, "The owner's answers of 14 December (afternoon)" and the two items decided after). Nothing on a
species page shows a size yet. What a reader sees change: the line above the search results, the first entry on
/about/corrections, and one rule on /about/how.

## What the round does

1. **The spellings (answer 3).** The 53 name pairs read in the trial (49 distinct) are the allow-list,
   scripts/size/spellings-taken.tsv, copied from bulk\size\r264-try55040 with a header line naming the owner's yes of 14
   December 2026. `synonymRule` (scripts/size/size-lib.ts) still finds a spelling Kew does not list by `editWithin` (two
   letters), and takes it only if the pair is on the list. A pair within two letters that is not on it is refused, and
   the reason names the list. TRY 55040's refusals go to its own refused.tsv (scripts/size-try55040.ts), which now
   counts them apart. The size table's own sources (TRY's global file, CactEcoDB, AusTraits, the e-Flora, PalmTraits)
   match through Kew's rows (`matchName`) and never reach the spelling branch.
2. **The order and the one rule (item 1, decided).** `ROW_ORDER` in size-lib: CactEcoDB and PalmTraits; the e-Flora;
   AusTraits; TRY's global mean; TRY 55040's stated maxima (A); the tallest measured (B). `sizeRule` goes down the order
   and holds a figure that contradicts one shown above it from a higher-ranked source. An outright contradiction is a
   figure more than twice a maximum another source states, with no regional words on either. A stated maximum is a
   ceiling: a mean, another maximum or a measured plant over twice it cannot both stand. A maximum over twice a mean is
   no contradiction. A quoted sentence and a palm's leaf blade are not heights and are never compared. The record's
   words: "TRY's mean, 19 m, not shown: over twice AusTraits' stated maximum". Round 262's rule (A not shown where under
   half the mean) is now this rule: A ranks below the mean. Before, the order and round 262's rule lived only in
   scripts/size-mean-check.ts; that script now reads them from size-lib and counts what changes.
3. **Withheld (item 2, decided).** corrections/corrections.json takes `done: "withheld"`: the page, the source, the
   figure (`withheld`: the size table's source, the figure as written, its unit and what it is), the reason, and the
   sources that contradict it by name (`against`). src/lib/corrections.ts refuses an entry missing any of them, naming
   the field. /about/corrections shows it as "PalmTraits 1.0's figure · kept off the page: ..." (a withheld figure is
   the source's figure, not called its error) and still says that what is not yet checked is not on the list.
   scripts/size-table.ts reads it, leaves the figure out of size-statements.tsv and lists it in size-refused.tsv. An
   entry whose figure is not that source's row on that page stops the table (`applyWithheld`). First entry: Chamaedorea
   seifrizii, PalmTraits 1.0's stem maximum 0.25 m, against RBG Victoria's HortFlora (trunks to 3 m) and UF/IFAS (4 to
   12 feet). With it withheld, TRY's mean (0.8 m) is no longer contradicted there and is shown.
4. **110 A: no reorder, one line (answer 4).** The lift (liftGrown, setLiftRule, withoutLift) is gone and
   src/lib/core/search.ts is main's but for `mostGrownUnder`. Over the ranked results, it names the most grown species
   after the first that holds every word typed, as whole words, in one of its English names, grown ten times the first
   or more and 1,000 times or more (`GROWN_AMONG_NAMES`, the search's figure for "much grown" since round 176). The
   server computes it over every ranked result, not only the rows sent (src/lib/core/search-files.ts `hitsOf`,
   src/lib/server/dossiers.ts `paged`), and sends it as `most` and `x-search-most` on an answer to the words as typed,
   on its first page; a retry, a similar spelling or a reading that dropped words gets none. The box draws it as the
   first row of its species group, "Most grown under this name: Epipremnum aureum", with "Devil's ivy · 25,705
   observations in cultivation on iNaturalist" under it; Enter with nothing picked never opens it. /search draws it as
   one line above the count. The words live in src/lib/core/grown-line.ts, which imports nothing, so the box carries the
   label and one function. The count's label is the one the site gives the figure ("observations in cultivation on
   iNaturalist"), never "growers' records".
5. **Rule 5.** /about/how's search rules gain one item (`#most-grown-line`) saying the line, its two figures, its
   count's label, and that the order is not changed. /about/corrections' lead gains one sentence on a figure kept off a
   page. The size row is on no page yet, so no about page describes its sources; PalmTraits is not in
   src/routes/about/sources.ts, and r87p's rule (every source there in the footer and /about/how's table) does not
   require it until the row is shown.

Not done, and why. A word too common to rank on the fly (a heavy key) is answered from the build's kept answers, with
no line, until a build keeps the line too: that is the corpus builder's change, not this round's. The trial below counts
every search by the rule, so its count is the most the live search can show.

## The tests

tests/unit/r264c-size-answers.test.ts
- 1: the list holds 53 lines and 49 pairs with the owner's yes in its header; Robinia pseudacacia and Impatiens
  wallerana are taken as spellings; "Robinia pseudoacacya", one letter from the page and not on the list, is refused
  with a reason that names the list.
- 2: the order; a mean over twice a higher-ranked maximum is held with its words (Bowenia: 19 m against 2 m); A under
  half the mean is held (round 262's rule as this one); a maximum over twice a mean stands; "in Australia" exempts; B
  over twice A is held; a leaf blade and a quote are never compared; a held figure holds nothing below it.
- 3: the Chamaedorea entry holds and reads on the page as the source's figure kept off the page; an entry missing its
  figure, with a figure not a number, an unknown table, a unit not metric, no `against`, no reason, no page or whose
  "site" is refused naming the field; the table's output for the page loses the PalmTraits row and keeps TRY's; an
  entry whose figure is not the row (0.3 m in the table) is reported and nothing is left out.
- On cc1a540e: FAILED (no synonymRule, spelling list, ROW_ORDER, sizeRule or applyWithheld in scripts/size/size-lib.ts;
  src/lib/corrections.ts refuses `done: "withheld"` as 'done').

tests/unit/r264d-most-grown-line.test.ts
- 1: "pothos" keeps a Pothos first and the line names Epipremnum aureum.
- 2: "billygoat weed" keeps Ageratum conyzoides first and the line names Catharanthus roseus, as the counts say; "jade
  plant" (under ten times), "redwood" (under 1,000) and "pot" (not a whole word) give no line.
- 3: the line's words carry "observations in cultivation on iNaturalist" and never "grower"; an answer's `most` is read
  only when whole; /about/how's item states 1,000, ten times, the label and that the order is unchanged; the box, the
  results page and the route draw and send it; Enter skips it.
- On cc1a540e: FAILED (no mostGrownUnder in src/lib/core/search.ts; no src/lib/core/grown-line.ts; no #most-grown-line
  on /about/how).

Changed: tests/unit/r255a-size-table.test.ts (a spelling is taken only with the pair on the list given; without it,
refused); tests/e2e/r145b-names-problems.spec.ts 4 (with entries, each is listed, the withheld one as the source's figure
kept off the page, and the page still says what is not yet checked is not on it; cc1a540e's page with this round's
entry: FAILED, no such sentence beside a list). Deleted: tests/unit/r264a-grown-lift.test.ts (the lift is not built).

## The trials run again

Once the gate allows, from the worktree, reading the project's bulk files and index (paths in the scripts' headers):

```powershell
npx tsx scripts/size-table.ts --data "..\Cultifolio hand-offs\size-handoff\data" --austraits "..\Cultifolio v3\bulk\size\austraits-7.0.0.zip" --bulk "..\Cultifolio v3\bulk" --index "..\Cultifolio v3\static\s\v3\index.json" --out "..\Cultifolio v3\bulk\size\r264b"
npx tsx scripts/size-try55040.ts --extract "..\Cultifolio v3\bulk\size\try55040" --bulk "..\Cultifolio v3\bulk" --index "..\Cultifolio v3\static\s\v3\index.json" --out "..\Cultifolio v3\bulk\size\r264b-try55040"
npx tsx scripts/size-mean-check.ts --size "..\Cultifolio v3\bulk\size\r264b" --a "..\Cultifolio v3\bulk\size\r264b-try55040" --index "..\Cultifolio v3\static\s\v3\index.json" --bulk "..\Cultifolio v3\bulk"
npx tsx scripts/search-lift-trial.ts --index "..\Cultifolio v3\static\s\v3\index.json" --out "..\Cultifolio v3\bulk\search\line-trial"
```

The size count prints the figures held by kind and the pages that change from the row as planned before (other
figures shown, the same in another order, the row itself), with size-rule-held.tsv and size-rule-changes.tsv. The
search count prints how many of the 5,244 searches show the line, with line.tsv. Both go into this record before the
gate.

### What they found (15 to 16 December 2026, on the index of 71,372 species)

- **The size count:** 24,015 rows for 21,905 species; 1 figure withheld by the Corrections record (Chamaedorea seifrizii,
  PalmTraits 0.25 m); 1,617 rows read through a synonym on the allow-list, 1,462 heterotypic names left out. The try55040
  check: 53 spellings taken, 0 off the list. Against the row as planned before the owner's answers: 7,409 of 23,954
  pages with a size figure change, 334 showing other figures, 7,075 the same figures in another order.
- **The search count:** the line shows on 389 of the 5,244 searches. pothos, christmas cactus and redwood come out as
  the hand-off asked (the plant first unchanged; the line names Epipremnum aureum, S. truncata, Metasequoia). A random
  25 read by hand: about 15 helpful, about 10 true of a source but likely to mislead (Silver vine names Devil's ivy).
- **A tightening tried and dropped:** no line when the typed name is the first result's own common name. It would drop
  two of the hand-off's three cases (christmas cactus is S. kautskyi's listed name, redwood is Acaciella glauca's), and
  growers' counts do not separate them. Nothing in the data tells a plant's own name from an alias a source gives it.

### The decision: the line held

Sent to the owner on 16 December 00:20 UTC (ux-handoff\reports\2026-12-16-round-264-trials.md) with the advice to
ship it. The reviewer's reply 5 (about 13:50 UTC) advised holding it: on a reference whose claim is care with names, a
line wrong for the reader four times in ten costs more trust than it earns. The owner held it (16 December): round 264
ships the size row and the Corrections record without the line, and nothing of the line is drawn, sent or said.

The line's code is kept on the branch `round-264-line` (5182b895), with the trial script. Before it goes anywhere, the
reviewer's count: under "no line when the first result is itself grown more than 20 times", how many of the 389 lines
remain, and in a fresh random 25 of them how many still mislead (two or fewer: ship with that rule; more: it stays out).
The count goes to the owner first.

The round also carries the day's data files the gate reads: src/lib/core/hybrids.json and /about/how's count (864
hybrids after the daily run of 16 December, 845 nothospecies and 19 nothogenera) and scripts/species-added.txt.
