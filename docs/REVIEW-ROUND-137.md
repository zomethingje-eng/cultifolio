# Round 137: new measures (SPECIES 24; the owner's decision 4, A)

The species hand-off's round 24, as planned in docs/PLAN-SPECIES-24.md, with the owner's decision of 28 November 2026:
build cloud cover, snow cover days, freeze-thaw and the elevation's range; hold evapotranspiration until its unit is
settled against published station figures. Built in the clone on 29 November 2026. This round is the code; the grid's
new layers and every page's figures come in the corpus steps after it.

## Done

- **The reader** (`src/lib/climate/provider.ts`): across the cells a page reads, the elevation's 10th, 50th and 90th
  percentile (ETOPO 2022, each cell's land mean, which every grid holds), and where the grid holds them CHELSA V2.1's snow
  cover days and frost change frequency a year, each the same three and the cells read (`elevationRange`, `snowDays`,
  `freezeThaw` on the dossier's climate). Cloud cover (`clt`) is a month figure like humidity (`cloudPct`). A grid
  packed before has none of the new layers, and a page read from it shows what it showed, but its elevation's range.
- **The packer** (`scripts/pack-climate.py`): `clt` by month and `scd` and `fcf` a year appended after the 97 layers
  packed before, so every one keeps its place; a grid with fewer layers is extended by copying its layers, a block of
  rows at a time, into one of 111 (about 5.75 GB), and only the new ones are read from CHELSA (about 0.9 GB); the
  extended grid replaces the old one when every layer is packed. Each file's units come from its own tags (cloud cover
  ×0.01, percent: settled on 27 November), with the plan's sane ranges. Evapotranspiration's folder and file name are
  known (`FILE_NAME`) and it is not packed.
- **The page:** Ground in "Habitat in short" leads with the median elevation across the cells and its 10th to 90th
  percentile, else the typical cell's as before; "How cold it gets" says the days a year snow covers the ground and the
  times a year the temperature crosses 0 °C, each with its range, where not zero; the year panel draws cloud cover as
  a thin row on 0 to 100% and its table a column, where every month holds it.
- /about/how (Ground, the CHELSA row, #snow-frost, the year panel's rows) and /changes.

## Not yet

- **The pack** (the downloads and the extended grid) and **the corpus step** (every page's climate read again from it,
  offline, with a review on the counts), run between daily runs.
- **Evapotranspiration:** held (PLAN-SPECIES-24).
- **Rain days:** the CRU test first (PLAN-SPECIES-24).

## Tests

- r137a (unit, 2): a grid holding the new layers gives cloud cover by month, the elevation's range, snow cover days and
  freeze-thaw; a grid packed before gives only the elevation's range. FAILED on 4adeb15.
- r87p and r87rec on the new /changes lines.

## Gate and deploy

(Written at the gate.)
