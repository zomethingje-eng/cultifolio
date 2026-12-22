# Round 368: adding a plant by the name you know

22 December 2026. Stage 5 of Design's hand-off of 22 December, with Design's reply 5.

1. **A row of the picker leads with the everyday name typed,** where that is what was typed ("pothos": Golden pothos, *Epipremnum
   aureum*). A botanical name begun keeps the botanical name leading. The order is the search's, unchanged.
2. **The last row is "Just call it …",** once the reference has answered: the words are kept, with no key, and nothing more is asked.
   Not under a page's own name typed whole, where the list is cut to that row.
3. **The name chosen is the name kept:** a new plain field, `knownAs`. It leads on the plant's page, My plants, Today and every list
   of the grower's plants, the botanical name after it; My plants searches it and sorts by it. Labels, the CSV files and reports
   keep the botanical name. A plant added before has none, until "Name you use" is set in Edit.
4. **The form's first screen** is the name, "Where it lives" and Add. The day acquired moved under More; every field is there.

No storage version moves: an unknown plain field is kept by an older version of the site, synced and backed up as it is.
Tests: r368a, r368b; r82d, r85k-add, r87pd, r175b, smoke-2 and smoke-3 open More for the day.

`report-lists.ts`: /about/how loaded the whole of report.ts for two short lists, and one more paragraph took it over its 220 kB
ceiling; the lists stand apart now. FOLD_RULES stays 8 (the reason is beside the hash). r142b 1 passed on a retry in the wide run:
a species page draws three reports, and other tests post on the same species; it now opens "All N reports" where its own is behind it.
