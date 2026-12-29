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

Nothing of the list changes for a reader until then, so /changes has no entry yet.

## Two faults left from round 436

- **The last page.** Where the scripts every page starts from did not arrive, the framework drew "500 Internal Error" over the whole document, for the 2.5 to 10 s the page takes to ask for them again. The page is now the site's own (`src/error.html`). While it asks again: "Opening this page. Part of it did not arrive the first time, and is being asked for again. It can take some seconds." When it stops, or where no script runs: "This page did not open. Something it needs did not arrive. This does not touch your plants, which are kept in this browser.", with "Open it again" and "The front page". The server sends the same file where even its own error page cannot be drawn, with the status code as before. It says nothing of a script, being true of both.
- **The Growers lists on a phone** moved 3.5 px as the italic face came. In WebKit the stand-in italic sits lower on the line than the site's, so an italic name made its line higher: three reports of two lines lost 1.5 px each and a plant's line gained 1. An italic name there now takes no part in its line's height, in either face. A name whose words end within a few pixels of the edge can still break at another place in the other face, which is wider or narrower.

**Tests:** r438a (on f1b833ca every one failed); r438b and r438c (their heads say which failed on 5be58d02); r436b reads the last page's new words. r353b, r354a, r79m and r80r read the held species too.

**The corpus file's check** (`scripts/dev/r375-zip-check.py`), made ready for January's version: it held only the plants CITES lists to a tenth of a degree. It now holds the pages with few wild places and those taken from the wild as well, and says how many of each. On one file in 60 of December's, made before the second and third reasons, it finds the 44 pages of few places not rounded, as it should. The file's own read-me names the third reason.
