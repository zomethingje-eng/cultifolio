# Plan: new measures (SPECIES 24)

The species hand-off's round 24 is "a builder and corpus round: a plan, the counts, a dry run, then the fill. Each
measure is drawn only after its plan states its source, licence, resolution and years." This is the plan, written 27
November 2026 while the owner is away. Nothing is downloaded, built or filled yet.

## The measures, their sources

All of CHELSA's are V2.1, 1981–2010, at 30 arc-seconds (about 1 km), CC0, the same release, years and licence as the
eight monthly variables the habitat climates are read from now (`climate/climate.json`, `scripts/pack-climate.py`); the
grid packs them at 0.05°, as it does those. Each file was found on CHELSA's server on 27 November 2026 (a HEAD request,
nothing fetched):

| Measure | CHELSA file | Size | Where it shows |
|---|---|---|---|
| Cloud cover, by month (`clt`, %) | `climatologies/1981-2010/clt/CHELSA_clt_MM_1981-2010_V.2.1.tif` | ~60 MB a month | a thin row in the year panel, a row in its table |
| Evapotranspiration, by month (`pet_penman`, mm) | `climatologies/1981-2010/pet/CHELSA_pet_penman_MM_1981-2010_V.2.1.tif` | ~305 MB a month | the same |
| Snow cover days, a year (`scd`) | `climatologies/1981-2010/bio/CHELSA_scd_1981-2010_V.2.1.tif` | ~60 MB | "How cold it gets", only where not zero |
| Frost change frequency, a year (`fcf`, freeze–thaw) | `climatologies/1981-2010/bio/CHELSA_fcf_1981-2010_V.2.1.tif` | ~73 MB | the same |

**The elevation's range:** ETOPO 2022 (60 arc-seconds, public domain, already in `climate/src`), read over every cell of
the range as a 10th, 50th and 90th percentile; the Ground slot leads with the median and gives the range. Nothing to
download.

## The units, read from the files (27 November 2026)

`scripts/pack-climate.py --inspect` in the clone on January of each (the files fetched into the clone's bulk/r134 and
deleted after; the project's grid untouched), and a land window read for evapotranspiration, which CHELSA masks over
the sea (the inspect's own window, the Gulf of Guinea, held none):

- **Cloud cover (`clt`):** the file's own tags say scale 0.01, offset 0: percent. The tropical slab's median 30.8%, 1st
  to 99th percentile 21.1 to 64.5%. Settled by the file.
- **Evapotranspiration (`pet_penman`):** the file's tags say scale 0.01, offset 0, no unit; nodata 65535; 43,200 × 20,880
  pixels, 84° N to 90° S. Read as mm a month: January's median 162 mm in a Sahel window (12° N, 15° E), 29.5 mm in a
  window of eastern England (52° N, 0°). The Sahel's is a plausible dry-season Penman figure; England's January is higher
  than the 10 to 15 mm usually published for it. **Before it is drawn**, the packed figure is checked against a published
  station series (FAO's CLIMWAT, or a national service's Penman–Monteith normals) for three places; the unit is not
  taken as settled until it agrees (rule 3).
- The packer now names evapotranspiration's files (`FILE_NAME`: folder `pet`, files `pet_penman`), in the clone (its code round).

## What it takes

- **Download:** about 4.5 GB (twelve `clt`, twelve `pet_penman`, `scd`, `fcf`), one file at a time, from CHELSA's
  server with the site's User-Agent, as `pack-climate.py` fetches now.
- **The grid:** 26 more layers of 7200 × 3600 int16, about 1.35 GB more than its 4.7 GB. **Disk: 21.3 GB free on 27
  November**, so the downloads and the grid fit; the downloads are deleted once packed (the URLs fetch them again).
- **The corpus:** every page's month figures read again over its cells. That is the habitat climate's own step, offline
  from the grid; a walk of every page is about 17 hours on round 87's code, faster since round 88's cache. A plan file of
  its own, run between daily runs, with a review stop on the counts (pages gaining each measure; none losing a figure).
- **Builder:** the month reader takes `clt` and `pet` as it takes `hurs`; `scd` and `fcf` as yearly figures beside the
  extremes; the elevation's percentiles from the range's cells, ETOPO read as the marker's elevation is.

## Rain days: a test before anything is shown

- Count the days of 1 mm or more in NASA POWER's daily rain for the typical cell (the source already read for the cold
  extremes, kept in `climate/power-cache`).
- Compare with CRU TS 4.09's wet-day frequency (`wet`, monthly, 0.5°, CC BY 4.0, the Climatic Research Unit) for the
  same place, on 200 pages spread across the climate classes. CRU's file is a netCDF of about 2 to 3 GB for 1901–2024.
- **The bar, set now:** the two agree within two days a month in four page-months out of five. Reported either way; rain
  days are drawn only if it passes (models of this kind count too many days of light rain, hence 1 mm and the test).

### The test, run 1 December 2026 (round 150): it fails; rain days are not drawn

`scripts/dev/r150-rain-days.py`, its files in `bulk/r150/`. 200 pages with a habitat climate from the live index, 40 in
each of five bands of the year's rain, chosen by a fixed seed (198 compared: 2 typical cells fall in no CRU land cell);
NASA POWER's daily corrected rain at each typical cell and CRU TS 4.09's `wet` at its 0.5° cell, both 1981 to 2024, the
mean days a month. CRU counts a wet day at 0.1 mm or more (its own definition), so the like-for-like count is POWER's
days of 0.1 mm; the 1 mm count is what a page would show.

| the year's rain | pages | within two days, 0.1 mm | POWER's days against CRU's | within two days, 1 mm | POWER at 1 mm |
|---|---|---|---|---|---|
| under 250 mm | 40 | 18.8% | +4.0 a month | 93.8% | −0.2 |
| 250 to 600 | 40 | 5.4% | +7.1 | 70.6% | +0.1 |
| 600 to 1,200 | 39 | 4.9% | +7.7 | 62.6% | +0.4 |
| 1,200 to 2,500 | 40 | 5.4% | +8.2 | 38.3% | +1.6 |
| over 2,500 | 39 | 5.1% | +8.9 | 29.1% | +2.4 |
| **all** | **198** | **8.0%** | | **59.0%** | |

The bar was four page-months of five within two days. Like for like, POWER counts four to nine more wet days a month
than CRU, the drizzle a model's rain is known for; at 1 mm it agrees in dry habitats and drifts high as the rain grows.
Neither passes, so no page draws rain days, as set before the test. /about/how says nothing of rain days, and stays
true. A later source (station-based daily rain at the typical cell, or CHELSA-daily's `pr` read as round 146 read its
temperatures) could be tested by the same script and bar.

## Not built

- **Fog:** nothing to build; round 18's sentence stands until an open worldwide measure exists.
- **Soil:** SoilGrids (CC BY 4.0, 250 m) when its service is back; pH and texture over the range's cells, each with its
  models' explained variation (30 to 70%) beside it. A plan only.

## The order

1. Its code round (gated): the packer's new layers, the builder's readers, the year panel's two rows, "How cold it
   gets"'s two figures, the Ground slot's range, /about/how and the Data page with each source and licence (rule 5);
   tests on a fixture grid. Pages unchanged until the corpus step.
2. The download and the pack (about 4.5 GB, then the grid), between daily runs.
3. The corpus step, its review stop on the counts, the upload.
4. The rain-days test (CRU's file and POWER's cache), reported; drawn only if it passes.

## For the owner

Nothing here spends money or asks a service anything beyond public file downloads. The disk is the constraint: 21.3 GB
free before the downloads; after the grid grows, about 19 GB.
