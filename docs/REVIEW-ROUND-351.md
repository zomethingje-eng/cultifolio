# Round 351: a name's national checklists, asked and empty, are said as asked

The coordinator's round of 21 December 2026, on round-351 from 0cf57ee5. Three commits, one push, one gate.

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
their own, and the record of what came back goes here. No deploy: the change is builder code.

## 2. r208b 8 waits for the browser's own jump

Left uncommitted in round 339's worktree. On 19 December (7f0067ce, chromium 1/4) the first try read the letter W with
the page still at its top, twice alike, and took that as settled. The test now waits for W to be on the screen before it
looks for it to settle. The cause is likely, not proven, as the comment says.

## 3. The deploy records of rounds 276, 280 and 281

Written after their deploys on 15 and 16 December, uncommitted in the project folder since.
