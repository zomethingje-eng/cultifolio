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
