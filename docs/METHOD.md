# The method, in five minutes

A short form of how a Cultifolio species page gets its habitat figures, for a reader who wants to know whether to trust
them. The full rules, with every exception, are on `/about/how` in the app, and the code is the build in `src/lib/dossier/`
(see `docs/ARCHITECTURE.md`). Where this note and `/about/how` differ, `/about/how` is right: tests hold it to the code.

## What a record is

A record is one GBIF occurrence: a place and a date where someone saw or collected the plant. The build reads up to 2,000
georeferenced records per species with no flagged geospatial issue. It reads them from a GBIF download, or from GBIF's
search where the download does not hold the species. Where there are more, it samples by 0.05° grid cell, the same way for every page: each record is ranked by a hash of its
GBIF id. Where the records lie in 2,000 cells or fewer, every cell gives one record, and the rest of the 2,000 are further
records in that hash's order. Where they lie in more, the sample is one record from each of the 2,000 cells whose best
record ranks first, so a record alone in its cell can be left out (round 344, reply 57).

It then drops, and counts:

- **Planted plants:** living specimens, records marked introduced or managed, and every record within 1 km of a botanic
  garden, arboretum, herbarium or zoo on Wikidata's list. A wild plant within that kilometre is lost with them.
- **Default points:** coordinates where 20 or more species' records lie, nearly all with no year. These are mostly a
  country's or a province's middle. A record there is kept if its dataset states it is placed to within 10 km.
- **Records outside the native range:** the range is Kew's World Checklist (WCVP), with native status stated. Each record
  is tested against Natural Earth's provinces, placed in Kew's regions by TDWG's tables. Near a border, a coast or a small
  island, a record counts only when it states the region's country. No region is guessed for a record that states none.

For a name Kew does not carry, the page shows the records, says the range is unverified, and derives nothing from them.

## How a cell is chosen

For the climate, a record must be placed to within 10 km. A person's observation with no stated accuracy counts when its
coordinates have three decimals. A herbarium sheet placed at a locality's centre does not count.

Each counted record names one cell of a 0.05° grid of CHELSA V2.1 (1981 to 2010). **Each distinct cell is read once:** a
site visited a hundred times is one cell, not a hundred votes. Cells at sea or on ice are dropped, except a small island
inside a native region's drawn shape. Three land cells are the minimum. With fewer, the page says so and derives nothing.

Where 10 km records give no climate, in southern Africa and South-East Asia only, records placed to within 30 km are
read, each as the land within 15 km of it, never mixed with 10 km records and with no cold floor (tested on 422 species
whose exact records were blurred).

A species recorded in strength on both sides of the equator takes its year from the larger side, because a January
median over both hemispheres is a month no place has.

## What the percentiles are

For each month and each measure, the page shows the **median across cells** (the middle year) and the **10th and 90th
percentiles across cells** (the span the species is recorded in). The band is across places in the habitat, not across
years. Yearly rain's span is the percentile of each cell's own yearly total, never a sum of monthly percentiles.

A climate read from fewer than 12 records or fewer than 5 cells is marked "from few records", with both counts.

## The cold figures

A climatology has no extremes, so cold nights are read from NASA POWER's daily series (1981 to 2024) at **one typical
spot**. That is the cell whose coldest month's mean night is nearest the range's median, preferring the cell with the
most records among near ties. The series is corrected for height at 6.5 °C per 1,000 m. The **cold floor** is the
1st-percentile night there: one night in a hundred is colder.

The extremes are set aside, with the reason shown, when:

- the weather cell stands over 1,000 m above or below the spot;
- its record low is more than 1.5 °C warmer than the habitat's coldest month allows;
- its 1-in-100 night is more than 1.5 °C warmer than that.

Tested at ten mountain stations, the corrected series missed the station's cold floor by 4.5 °C on average
(`docs/PLAN-146.md`). The USDA zone and RHS band are the habitat's, read from where the plant grows wild, not a tested
hardiness of the plant.

## What is left out

- **No advice.** The page states figures and fixed rules. It never says how to grow a plant. The care groups carry no
  figure.
- **No guessing.** A name, a range or a photograph's subject is matched by rule or left out, and the page's record says
  which.
- **No silent gaps.** A source that refused, failed or was not asked is said to be so ("not checked", "not asked"). Only
  a source's own answer of none is shown as none.
- **No written text about a species**, by a person or by AI, apart from quotations credited to their source.
- **Restricted records stay unpublished:** records under CC BY-NC inform the marker and the climate, but only openly
  licensed records are published, on the map or in the data. Whether figures derived partly from them may be released
  under an open licence is the owner's question, open in `docs/DEPOSIT.md`.
- **Growers' reports** are signed and shown beside the habitat's figures, never merged into them.

Coverage is uneven. Many families have few wild records placed to within 10 km, often because publishers blur the
locations of plants at risk of collection. Each page that has no climate says why.
