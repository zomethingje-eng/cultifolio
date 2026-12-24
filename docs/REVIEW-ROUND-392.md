# Round 392: an import writes what its sheet says (24 December 2026)

Two of the three outside reviews of 24 December 2026 found, apart from each other, that an import changed growers' records. Both faults were in the live code (b98431b2) and are reproduced by tests that failed on it.

**1. An empty cell took the first plant's value.** Plants are written up to 50 at a time. The first line's record stood under all the others (`addAccessions(n, group[0].rec, each)`), and `recordOf` leaves a field out where the sheet leaves it empty: the pot, the identity fields (collector, clone, place collected, who identified it, no longer held), the grower's own fields, an older name. So every later plant with such a cell empty took the first plant's. In a sheet of 30 plants with 7 pots, 23 plants were given a pot. The group write is round 62's; the identity fields came in round 87, the pot in 181, the own fields in 207. Now no line stands under another. Fields the record always names (name, dates, source, space, notes, price) were never touched.

**2. A sheet with an earlier holder stopped at that line and wrote plants twice.** The review holds its lines in reactive lists, which the database cannot copy. The write threw between two puts, what came before it was kept, and the import then wrote the group again line by line. Two mends: the identity fields are copied whole, and a write that throws anywhere is ended whole (`storeIn` around `storeAll`), for every write there is, not the import alone.

A replacement from a backup that the device refuses now leaves the old collection standing until the next try. Before, the wipe could be kept without the copy.

**3. Three things that stood in the way of putting a pot right.** A pot alone could be blanked and not corrected, because the form asked for a mineral share first. A plant with only a pot showed an empty mineral bar, where nothing had been said. "8" under "Pot size (cm)" lost its unit.

**What is not done for a collection already imported.** The app cannot tell a pot copied from the first plant from one the grower typed: the pot is not in a line's import key. It does not guess (rule 3). /changes tells the grower to check against the sheet. Clearing every value equal to the first plant's would destroy true ones.

**Tests:** r392a (13; the first five and three of the units failed on b98431b2), r392b (the two sheets through the page), r69x-empty (a refused replacement), r138a (a pot alone). `FOLD_RULES` stays 8: no log folds to anything else.
