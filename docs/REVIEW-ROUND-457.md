# Round 457: what the site says that is not true of the plant, and steps that lose something

Four outside reviews of round 455 (31 December 2026). Every claim was looked for in the code and the corpus before anything was changed. Counts are over the 78,236 pages of corpus 6031e8ae68f3aaf9.

## Species pages
- **CITES listings of some populations only.** Diospyros is listed for Madagascar, Dicksonia and Cedrela for the Americas, Afzelia, Khaya and Pterocarpus for Africa. The rule gave the genus's row to every page of it: 119 pages with no native region there read "Appendix II". They now read "Not in the CITES Appendices", with the listing and its reach. A page native both inside and outside keeps its label with the listing's words. `outsideScope`, src/lib/dossier/cites.ts. The lines are written by `--fill sources`, then the index.
- **CHELSA's error, said.** Its makers' own table (Brun and others 2022, Table 2): humidity 10 points too low, VPD 0.14 kPa too high, cloud cover 18 points too low, snow cover 38 days a year too long. Said in the Air sheet, beside the small charts, beside the snow days and on /about/how. No figure is changed. src/lib/climate/chelsa-error.ts.
- **Sea air.** On 924 pages the weather cell is under half land and no month's days are 3 °C warmer than its nights. Both temperature cards say so, and the climate section says what it means.
- **Flowering.** 28 pages native to one side of the equator only opened on the other. They open on the native side; where every placed observation is on the other side, the line says Kew gives no native region there.
- **Norfolk Is.** The scheme's region holds Lord Howe Island too: Kew's own words stand in its place.
- **"Also called"** opens with the plant's own epithet under the genus it was moved from.
- **Planted ones among the spots.** Where a climate rests on fewer than 1 in 20 of 100 wild spots or more, and iNaturalist holds 1,000 cultivated observations or more, the page gives the note that planted ones may be among them. `GROWN_THIN`, src/lib/dossier/grown-note.ts.
- The record's line on where the extremes were read says "outside Kew's words for the range" where the note does.

## Tests
tests/unit/r457a-true-of-the-plant.test.ts.
