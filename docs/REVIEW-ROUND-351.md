# Round 351: a name's national checklists, asked and empty, are said as asked

The coordinator's round of 21 December 2026, on round-351 from 0cf57ee5. Seven commits, one push, one gate.

## 1. The record says the checklists were asked (D119, rule 2)

**Where.** Three pages have a name Kew holds only under another author, and no range: Albuca longifolia (g7570556),
Monsonia lheritieri (g8005942) and Ceropegia macrocarpa (g9263110). Their record says "GBIF's national checklists not
asked", because the walk that last wrote them was offline. The owner asked for them to be asked (D119), each page to
record what came back, "asked, no entry" included.

**The fault, found before the build and not by it.** For a name Kew's file does not hold at all, an empty answer was
already said ("GBIF holds no national checklist's range for it", round 82). For a name held only under another author it
was not: the record ended at Kew's half, "which is another name". An online build would have dropped "not asked" and put
nothing in its place. Where GBIF answered that it holds nothing for the key, Kew's reason was lost too, and the row was a
bare "none".

**The change** (`distributions` in src/lib/dossier/sources/gbif.ts; the bulk path in src/lib/dossier/bulk.ts). Both of
Kew's reasons are followed by the same words when the checklists were asked and hold nothing. A refusal or a failure is
passed on as itself. The words are round 82's, already on the site.

**Tests.** r351a: on 0cf57ee5 tests 1 and 2 failed (an empty list; "none" for the key); 3 to 5 are guards (a refusal
never "holds none", offline still "not asked", a checklist's country taken as reported). r70b's two expectations carry
the new words.

**Not in this round:** the three pages themselves. They are built online after the 23 December daily run, in a plan of
their own, and the record of what came back goes here. The round is deployed before
they are built: the about pages' lines (1b) are the app's.

## 1b. The about pages say when the checklists are read (reply 69; rule 5)

/about/how said twice, and /about/data and NOTICE once each, that the checklists are read "only for a name Kew's checklist
has no entry for". The three pages above are of names Kew does hold, under another author. The lines now say the code's
own condition (`bulkFetcher` in src/lib/dossier/bulk.ts), which is narrower than the reviewer's proposed words by one step:
the plant's older names are tried in Kew's files first. Where they lead to more than one entry, nothing is taken and no
checklist is asked; where they give no range, the checklists are asked. Reply 70 asked for every case to be said, and its
words are held to the code in three places: the one entry must be a species that Kew gives a range (an entry of lower rank,
or with no range, is not taken, and the checklists are then asked); "none" is none with a range; and older names that
GBIF did not give (a refusal, a list cut short) count as none, so the checklists are asked then too.

**The more-than-one case on a page.** Its record named the entries and ended at "not taken", with no word of the
checklists. It now ends "not taken, so GBIF's national checklists were not asked" (`distributions` in gbif.ts; r351a 6, on
0cf57ee5 failed). No page of the 73,372 is in that case today (read on 21 December 2026), so none needs building again.

"No page shows one today" stands until one does:
if a checklist lists one of the three plants, that line changes on /about/how and /about/data in the deploy that carries
the page. Test r351b (on 0cf57ee5 both of its tests failed).

## 2. r208b 8 waits for the browser's own jump

Left uncommitted in round 339's worktree. On 19 December (7f0067ce, chromium 1/4) the first try read the letter W with
the page still at its top, twice alike, and took that as settled. The test now waits for W to be on the screen before it
looks for it to settle. The cause is likely, not proven, as the comment says.

## 3. The deploy records of rounds 276, 280 and 281

Written after their deploys on 15 and 16 December, uncommitted in the project folder since.

## 4. The random draw, the search order and the starter tiles (D188; Design's hand-off of 21 December; replies 69 and 70)

Written for the second growth rule (the plan for 100,000 species), and moved here because none of it depends on that rule.

**"A species at random"** draws from the species with a photograph and a habitat climate (`randomPool` in
src/lib/browse/table.ts, over a new column of the browse table, `ph`). /views counts the same list. On corpus
e9625b4a45f0353d the pool is 49,595 of 73,372: 42,708 with a cultivated count and 6,887 without. No species of the second
rule exists yet. An index written before the column is drawn from whole; the deploy follows the index and
upload that write it.

**If the daily run's index is put back under the live code** (reply 71): it holds no column, so /random opens any species
and /views says "any of the 73,372, each as likely as the next", as both did before this round. The two never disagree,
since /views counts the list the draw uses. /about/how says what the draw does then too. The search order needs nothing
of the new index, and the starter tiles are the put-back index's own (none without a count on corpus e9625b4a45f0353d).
Test r351c 3.

**Search.** A genus typed whole with a second word begun lists the species that fit by cultivated count, most first, then
by name (`collect` in src/lib/core/search.ts). "crassula c" matched every Crassula, since "c" begins the genus too: the
species whose own name goes on with "c" come first, and the rest after them. A misspelt genus keeps its order by distance.

**The starter tiles** required a photograph and only sorted by the cultivated count. They now require a count. Nothing
changes on the page: on this corpus the least grown species in any door's seven has 225.

**Design's three questions.** 1: /random drew any species, each as likely. 2: search broke ties by the count for a genus
word and for common names, not once a second word was begun. 3: a tile says nothing where there is no count; a row says
"grown not counted" and the table "not counted".

**Tests.** r351c (on 0cf57ee5 1, 2 and 4 failed), r351d (1 and 2 failed). r250a 3 and r194a 2 follow the new rules.

## The gate

797d07da, 21 December 2026: GitHub's browser suite passed; its unit tests failed on one test, r350ta 3 (the PC's lease,
round 350t), which this round does not touch. A lease ticket is ordered by the millisecond it was written, then by its
pid, and on the runner both of the test's tickets were written within one, so the pid decided and the later run went first.
With a clock that stands still the failure is the same every time. The test now reads a clock of its own that moves at each
reading. The lease is unchanged: waiters look ten seconds apart, and a tie within a millisecond is between two runs that
came together. The next gate runs on this round and round 352 at once.
