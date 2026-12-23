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
