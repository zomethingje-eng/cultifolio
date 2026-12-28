# Round 438: the second species list, in the order people grow things

28 December 2026.

## This round

The first species list runs out with the run of 29 December. The second (round 352) was to follow it with the most photographed wild plants first, 26,329 of them, up to 100,000 species. Its first 25 held a dwarf mistletoe, a rush and two milk-vetches, and relatives of plants people grow stood thousands of places down. The owner's decision of 28 December: what people grow first, North America's own plants moved up, and the rest held back.

**The rule for a species is as it was:** Kew accepts it, it has two open-licence, research-grade observations or more not marked cultivated, and its genus has a species with three cultivated records or more. **The order is new,** each group whole before the next, and in each the most observed first:

| Group | Species |
|---|---:|
| 1. Garden or food plants in GRIN Taxonomy | 46 |
| 2. Of a genus with a cultivated record for half its species or more | 1,605 |
| 3. Native in Canada or the United States, by Kew (Alaska with them; Hawaii and Greenland not) | 3,777 |
| 4. Of a genus with a cultivated record for 30% to 50% of its species | 3,499 |
| Queued | 8,927 |
| Held back, in none of the groups | 17,402 |

With the 864 left of the first list, the site comes to 85,163 species. A species in two groups is in the first.

- The species held back are in `scripts/species-second-held.txt`. No day takes from it. GBIF requests and the older-name keys still count them, so no key file changes and they can be queued later.
- GRIN's garden and food plants with no page come to about 227. The 180 or so not in group 1 have too few open photographs, or no species with three cultivated records in their genus, and are left out as before.
- A page of group 1 names GRIN in its record of sources (the reviewer's reply 139): "The list counted no cultivated record of it on 2026-11-22; GRIN Taxonomy (2026-12-13) records it as a garden or food plant." The queue's line and the additions carry the day.
- Primula × pumila stays out, now by rule in the script and not by hand in the file (round 437).
- "How it is made" says the four groups. Like the sentence before it, it is shown only from the day the second list brings its first species. The page loses two sentences to make room: that the first queue's head is of species whose records reached three late, and that each line of the additions gives its counts and day.

Nothing a reader sees changes until then, so /changes has no entry yet.

**Tests:** r438a (on f1b833ca every one failed). r353b, r354a, r79m and r80r read the held species too.
