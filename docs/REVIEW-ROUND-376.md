# Round 376: what is said of a climate read in part, and of frost on a coast (23 December 2026)

Two mends of words from two outside reviews of the live site and the reviewer's reply 91 (2 and 4). No figure moves.

- 866 pages with a climate were read through GBIF's search, not the download: 300 records for the species and 300 in each of up to five
  regions ranked by size in degrees. The common oak's typical place came out by St Petersburg and ivy's by Kalmar, and their pages said that place
  was close to the middle of where the plant grows. They now say the reading was uneven and is being done again (`src/lib/dossier/read-in-part.json`).
- They are left out of the front page's fifty and its examples, and out of the closest climates, from the next index step.
- A page leaves the list when it is read again by a method that is first proved on 50 widespread species the download holds.
- Where a weather cell is under 80% land, "no frost in 44 years" is now "no frost read in this weather cell": on the page, its sheets, Compare,
  the growing sheet and the page's description. A cell part sea reads its nights warmer, which the pages already said beside it.
- Whether such a cell should be read at all is being counted (`scripts/dev/r376-land-line.ts`).

Tests: r376a.

## Part 2: a weather cell part sea, marked where it is read (the reviewer's reply 92, 2)

A weather cell under 80% land keeps its figures, and each place that gives them says they read warm:

- the Cold card, "Reads warm: cell 64% land", in place of the span, which its sheet gives after the warning;
- under the name, "Habitat zone: not given", with why on its tap; no RHS band. The builder writes neither for such a page, and a page built before the rule is served without them (`withoutSeaZone`), so the site and /api/dossier agree before any rebuild;
- "Set it beside where you grow", the year panel's spaces and a plant's own page: the comparison is made as before, with the warning after it;
- Compare: the mark under the figure, the warning in the row's working, and none of the three cold rows marked as different where one of the figures is such a cell's;
- browse: the record-low filter keeps the pages and says how many of the results they are. The index says which (`sea`), so the line comes with the next index step.

The share is said whole, and never as "80%", which is not under the line. The tag "Weather cell 60% land" under the six is gone: the card says it.

Test r376b (5).

## Part 3: a weather cell of 80% land wherever a page has one (the reviewer's reply 92, 1; the station check of 23 December 2026)

**The check** (`scripts/dev/r376-stations.ts`; the owner's yes of that day). NOAA's GHCN-Daily, two lists and 42 station files, 64 MB; no NASA POWER cell was missing. The
stations were chosen before any night was read: lows in 20 of the years 1981 to 2024 by NOAA's inventory, their own weather cell 50 to 80% land by the site's measure, the
longest record in each cell, at most eight a coast. The cell set beside it is the nearest of 80% land or more, within 150 km, holding ground whose coldest month is within
2 °C of the station's. Both are corrected to the station's height and read over the station's own years.

| | Stations | 80% cell nearer | Part-sea cell missed by (median) | 80% cell missed by (median) |
|---|---|---|---|---|
| Mediterranean | 5 | 5 | 4.1 °C | 2.0 °C |
| California | 4 | 4 | 4.8 °C | 2.3 °C |
| Florida and the Gulf | 7 | 6 | 2.5 °C | 1.4 °C |
| Australia | 7 | 5 | 2.5 °C | 1.5 °C |
| **All with 20 full years** | **23** | **20** | **3.8 °C** | **1.9 °C** |
| With gaps, on the station's own days | 11 | 10 | 5.0 °C | 1.8 °C |

- The rule set was 14 of 20 over at least five coasts. The stations of 20 full years stand on four. The second table was added after the first was read, to reach
  Chile (2 of 2), South Africa (1 of 2) and Madagascar (2 of 2), and is given apart. The Canaries have no station whose weather cell has a cell of 80% land in reach.
- A page takes another of its typical places in such a cell, and not the nearest cell; the check is of the cells.
- The part-sea cell read too warm at 22 of the 23. The 80% cell still reads 1.2 °C too warm at the median.
- The three where it was further off: Troughton Island and Warruwi, two small islands, and Fort Myers, where the inland cell reads too cold.

**The rule** (`LAND_BEST`, `src/lib/climate/provider.ts`): the first of a page's typical places, within 2 °C of the median, in a cell of 80% land. Where there is one, the page's
figure, its span and its middle are of such places alone and the others count as not read. Where there is none, 50% serves as before, with part 2's marks. The reviewer's
sentence for a cell the place does not stand in is not needed: a page reads only cells its own places stand in.

Built pages change to it in the one move of round 374, which the owner reads first. Test r376c.
