# Round 457: what the site says that is not true of the plant, and steps that lose something

Four outside reviews of round 455 (31 December 2026). The fourth, headed "Cultifolio outside test, December 31, 2026, evening", was pasted by the owner and names no author; the reviewer did not write it. Every claim was looked for in the code and the corpus before anything was changed. Counts are over the 78,236 pages of corpus 6031e8ae68f3aaf9.

## Species pages
- **CITES listings of some populations only.** Diospyros is listed for Madagascar, Dicksonia and Cedrela for the Americas, Afzelia, Khaya and Pterocarpus for Africa. The rule gave the genus's row to every page of it: 119 pages with no native region there read "Appendix II". (121: two pages of Pterocarpus whose line carried a second reason were not counted. Found when the step of 1 January 2027 wrote them; both stay rounded.) They now read "Not in the CITES Appendices", with the listing and its reach. A page native both inside and outside keeps its label with the listing's words. Their points: exact only for the 104 plants named in corrections/cites-scope-cleared.json, each read against the reviewer's four conditions (reply 153, 3); 12 stay rounded for the listing, 3 for few wild places, and any plant not named stays rounded. `outsideScope`, src/lib/dossier/cites.ts. The lines are written by `--fill sources`, then the index.
- **CHELSA's error, said.** Its makers' own table (Brun and others 2022, Table 2): humidity 10 points too low, VPD 0.14 kPa too high, cloud cover 18 points too low, snow cover 38 days a year too long. Said in the Air sheet, beside the small charts, beside the snow days and on /about/how. No figure is changed. src/lib/climate/chelsa-error.ts.
- **Sea air.** On 1,149 pages CHELSA gives days less than 3 °C warmer than nights in every month. Both temperature cards say so, and the climate section says what it means. The land in NASA POWER's cell decides nothing: ten of the 224 such pages in a cell half land or more, drawn at random, were all of islands or coasts.
- **Flowering.** 28 pages native to one side of the equator only opened on the other. They open on the native side; where every placed observation is on the other side, the line says Kew gives no native region there.
- **Norfolk Is.** The scheme's region holds Lord Howe Island too: Kew's own words stand in its place where it is a page's only region; elsewhere it is said to take in Lord Howe Island.
- **"Also called"** opens with the plant's own epithet under the genus it was moved from.
- **Planted ones among the spots.** Where a climate rests on fewer than 1 in 20 of 100 wild spots or more, and iNaturalist holds 1,000 cultivated observations or more, the page gives the note that planted ones may be among them. `GROWN_THIN`, src/lib/dossier/grown-note.ts.
- The record's line on where the extremes were read says "outside Kew's words for the range" where the note does.

- **Smaller.** Kew's synonyms listed with GBIF's; more than two regions counted in the closed line; "wet winters" with frost so called in the record; "epiphytic" and "epiphyte" one tick; "species here in" a genus; "in-range" not said where no range is tested; the seed dormancy label leads to the Glossary; two lead photographs; two range notes by hand.

Left for later: about 534 pages list an older name whose spelling Kew files elsewhere (needs a rule read by hand); 360 pages say no iNaturalist records where the count is filed under another name; the houseplants list needs a source.

## Steps that lost something
- **Import.** A line whose name is a plant's current name, or the one it was received under, asks whether it is that plant. A line left out is remembered with its day (`$lib/import/left.ts`), by a code and not its words.
- **Back.** /climate-like-yours, My plants and a genus's page come back as they were left; the phone's search panel closes; the search box has the address's words. A filter's × adds no step. The last choice of List or Tiles is kept.
- **Search.** Everyday words that led to the wrong plant lead to the right one; the slipper orchids' genera are a short list kept by hand (`GROUP_OF_GENERA`).
- **The tracker.** Record shows six kinds first, and refuses a Note without words and a Measured without a figure. Several plants repotted together take their pot and mix once.
- /changes: round 442 says which lights to check, round 444 that 183 pages lost a soil temperature.

Not done: on /climate-like-yours, Back asks again for a held location's climate square; the town and the lists are not asked again.

## Tests
tests/unit/r457a-true-of-the-plant.test.ts, r457b-import-names, r457b-repot-many, r457b-search, r457b-words; tests/e2e/r457a-climate-words, r457b-back, r457b-tracker.
