# Round 146: CHELSA's daily data for the extremes, a trial and its report (GROWERS round 43)

For the owner, who decides. The trial changed no page: no figure of it is on the site (rule 1), and every read is in
its log (rule 6). Run on 30 November 2026 by `scripts/dev/r146-chelsa-daily.py` (steps `count`, `cells`, `read`,
`compare`); its log, its reads and its figures are in `bulk/r146/` (`trial.log`, `count.json`, `cells.json`,
`days/<var>-<year>.csv`, `compare.json`), not in git.

## In short

- **The archive is about 9.7 TB**, one file a day a variable from 1 January 1941 to 30 September 2025, and **a few
  cells can be read from a file without fetching it**: 32,142 partial reads, 1981 to 2024, none missing, none failed,
  1.13 s a file, 1 h 42 m at six at a time.
- **CHELSA and NASA POWER disagree on every one of the five mountain pages, by more than the height correction
  explains.** The USDA zone differs on all five, by one half zone on four and by three on one (*Meconopsis henrici*,
  4b from CHELSA against 6a from NASA POWER). The hottest day in 100 is 2.0 to 6.2 °C cooler from CHELSA on all five.
- **Across each species' five cells, CHELSA's zones span three to six half zones** (*M. discigera* 3b to 6b). The page
  shows one typical spot and hides that spread.
- **Nothing here says which source is right.** Neither is a station. Before any switch, the two should be set against
  published station records on mountains (below, the recommendation).

## 1. The files (step 1)

Read by the store's own listing (170 list requests, about two minutes), 30 November 2026:

| | files (days) | size | first | last | missing in that span |
|---|---|---|---|---|---|
| `tasmin` (daily low) | 30,951 | 4.888 TB | 1941-01-01 | 2025-09-30 | 3 days |
| `tasmax` (daily high) | 30,951 | 4.797 TB | 1941-01-01 | 2025-09-30 | 3 days |

Each file is a cloud-optimised GeoTIFF of about 155 MB: 43,200 × 20,880 pixels at 30 arc-seconds (about 1 km),
512-pixel tiles, deflate, `uint16` tenths of a kelvin, 65535 for no data. The dataset page said the series ran to
29 August 2025; the store holds a month more. "Incomplete" leaves out three days in 85 years, for both variables; none
of them falls in 1981 to 2024 (every day of those 44 years was read).

## 2. The genus and the species (step 2)

*Meconopsis*, the Himalayan poppies: mountain plants many readers grow, with pages that hold a climate and the daily
extremes, from 4,000 to 5,100 m (ETOPO's cell mean at the typical cell). Five species whose records spread across
the range, from 15 to 56 open records each: *M. paniculata*, *M. grandis*, *M. simplicifolia*, *M. henrici* and
*M. discigera*. For each, five cells: the typical cell, where the page reads NASA POWER, and the four newest open
records in range that fall in a 0.05° cell of their own.

## 3. The reads (step 3)

The store answers a byte range (206), so GDAL reads a file's header and only the tiles that hold the 25 cells. Every
day of 1981 to 2024 for both variables: 32,142 files, 0 missing, 0 failed, a mean of 1.13 s a file, six at a time, about
1 h 42 m in all.

## 4 and 5. What the page shows, from each source

At the typical cell, by the build's own rules (src/lib/core/extremes.ts: the cold floor the 1st percentile of every
daily low, the hottest day in 100 the 99th percentile of every daily high, a frost night a low at or below 0 °C, a
year's lowest night only with 347 of its days, the zone of their mean). NASA POWER's are the page's own, after its
height correction; CHELSA's have none, being read at about 1 km.

| species (typical cell, ETOPO) | NASA POWER height correction | cold floor | record low | hottest day in 100 | frost nights a year | USDA zone |
|---|---|---|---|---|---|---|
| *M. paniculata* (4,067 m) | −542 m | −17.9 / −15.9 | −27.0 / −23.1 | 13.1 / 19.3 | 231 / 210 | 6b / 7a |
| *M. grandis* (4,876 m) | +542 m | −22.1 / −20.8 | −29.6 / −26.4 | 10.3 / 13.7 | 263 / 288 | 5b / 6a |
| *M. simplicifolia* (5,141 m) | +532 m | −20.6 / −22.9 | −28.8 / −30.1 | 9.8 / 12.3 | 293 / 337 | 6a / 5b |
| *M. henrici* (4,399 m) | +451 m | −28.4 / −18.9 | −36.0 / −28.9 | 14.3 / 16.3 | 263 / 294 | 4b / 6a |
| *M. discigera* (4,958 m) | +166 m | −19.6 / −21.7 | −26.8 / −28.1 | 8.7 / 12.9 | 255 / 295 | 6a / 5b |

CHELSA first, NASA POWER second, °C.

- **More than the height correction explains:** the correction moves NASA POWER's figures by 6.5 °C a kilometre, so at
  most 3.5 °C here. *M. henrici*'s cold floor differs by 9.5 °C and its record low by 7.1 °C; *M. paniculata*'s hottest
  day by 6.2 °C. The other four cold floors are within 2.3 °C of each other, and not in one direction: CHELSA is
  colder on two and warmer on two.
- **The hottest day** is cooler from CHELSA on all five, by 2.0 to 6.2 °C. That is the steadiest difference here.
- **Frost nights** differ by 21 to 44 a year, CHELSA fewer on four of five.

Across the five cells of each species (CHELSA alone; NASA POWER is read at the typical spot only):

| species | cold floor across the cells | USDA zone across the cells |
|---|---|---|
| *M. paniculata* | −23.5 to −12.6 | 5b to 7b |
| *M. grandis* | −30.8 to −14.8 | 4a to 7a |
| *M. simplicifolia* | −29.7 to −14.7 | 4b to 7a |
| *M. henrici* | −29.3 to −21.2 | 4b to 6a |
| *M. discigera* | −33.9 to −17.3 | 3b to 6b |

So on a mountain the one typical spot hides a spread of 8 to 17 °C in the cold floor, where every other figure on the
page is given across the range.

## What a pass over every species would cost

Read as this trial read, a few cells at a time, a pass is out of reach: about 11,000 batches of five species, each
32,000 files, years of requests. Read the other way, it is a few days:

- **Stream each day's file once** (1981 to 2024: 32,142 files, about 5.0 TB), sample every page's cells from it in
  memory, keep the values and drop the file. At 50 MB/s, about 28 hours; at a home line's 100 Mbit/s, about 5 days.
  32,142 requests to CHELSA's store, one at a time or two.
- **Disk:** the values only. The typical cells alone (about 56,000) are about 3.6 GB; every page's cells across the
  range (a mean of perhaps 50 a page) about 180 GB. Nothing of the 5 TB is kept.
- **The daily run** grows the list by 1,000 a day; their cells would need the same pass again, or a monthly top-up
  (one more stream of the archive's new days a month).

## What a switch would retire, and add

- **Retire:** NASA POWER's typical spot for the cold figures, the height correction (6.5 °C/km from POWER's 50 km cell),
  and the rules that set the extremes aside when they disagree with the habitat (src/lib/core/lapse.ts, "set aside").
- **Add:** the cold floor, the yearly lows and the zone across the range, as every other figure (the median and the
  10th to 90th percentile across the cells); frost spells (runs of frost nights), which a daily series per cell gives;
  rain days at 1 km from `pr`, in the same pass.
- **Change:** every cold figure on every page, and the tests that pin *Welwitschia mirabilis* at 5.5 °C and 2.1 °C.

## Three choices

1. **Switch:** CHELSA-daily for every cold figure, across the range.
2. **Keep NASA POWER, and show CHELSA's beside it on mountain pages** as a cross-check, said as two sources that
   disagree.
3. **Leave it.**

**Recommendation: neither switch nor cross-check yet; first set both against stations (a round of its own, small).**
The trial shows the two disagree, by a zone or more on a mountain, and that CHELSA gives the spread a page now hides.
It does not show which is nearer the truth, and a page must not trade one unchecked figure for another. GHCN-daily
holds stations in the Himalaya and the Andes (NOAA, public domain). Read their daily lows for 1981 to 2024 and set
both sources beside each at its own cell, CHELSA at the station's 1 km pixel and NASA POWER as the build corrects it.
If CHELSA is the nearer on mountains, switch (choice 1) by the streamed pass above, with the spread. If not, leave it
(choice 3), and say on /about/how that the cold figures are a typical spot's for that reason. Choice 2 would show two
figures that disagree with no way for a reader to choose between them, so it is not recommended.

## Not done

- No station was compared, and CHELSA's own elevation for its 1 km pixel was not read; the table's elevations are
  ETOPO's cell means at the 0.05° cell.
- Only *Meconopsis* was tried: five species, 25 cells, one mountain range.
