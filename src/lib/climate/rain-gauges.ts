/**
 * Round 414 (the reviewer's replies 109 to 111): where rain gauges show CHELSA's rain to be too high. Every gauge of Chile's
 * water authority and weather service with 15 years or more behind each month of CHELSA's own years, 1981 to 2010, was set
 * beside its CHELSA cell (docs/REVIEW-ROUND-414.md has the table). From the border with Peru to Pastos Grandes, 27.1° S,
 * CHELSA gives more than the gauge at all 78, and more than twice it at 69. At the next gauge south it gives 1.6 times, and
 * from there on the gauges disagree, so the strip ends at the last that agrees.
 *
 * No gauge stands from 23.7 to 25.4° S, about 190 km. A gap may be crossed where the nearest gauges on both sides, at like
 * heights, each read more than twice too high (reply 111); here they do. A page that would have no mark without its cells in
 * the gap carries how many they are (`gaugeGap`), and its sheet says so.
 *
 * A page is marked, `high`, where half or more of the cells its climate rests on lie in the strip. No figure is changed.
 *
 * Round 441 (replies 141 to 143): the high plain. At all 35 gauges read there, 30 of Chile's and five of Bolivia and
 * Argentina (docs/REVIEW-ROUND-441.md), CHELSA gives more than the gauge, 1.4 to 5 times. So a cell over the border counts
 * with the strip's where it lies at 3,400 m or higher, from 16.5 to 22.1° S, in the puna (where all 35 stand; none stands on
 * the slopes to the east), and a page that has its half only so carries `gaugePlain`, for other words. Not where the page's
 * year is over 1,330 mm: no gauge read stands where CHELSA gives so much. Cells in the gap are not counted for it.
 */
/** The strip's southern edge, in degrees south: the edge of Pastos Grandes's own cell. */
export const STRIP_SOUTH = 27.15;
/** The map's region whose land is asked (TDWG level 3): Chile North, Arica to Atacama. */
export const GAUGE_REGION = 'CLN';
/** How far off that region's drawn edge a cell's centre may stand, in degrees: half a cell. */
export const GAUGE_REACH = 0.03;
/** The stretch of the strip where no gauge stands, in degrees south. */
export const GAP = [23.7, 25.4] as const;
/** The high plain over the border: its lowest height in metres, its span in degrees south, its regions and its ecoregions (Central Andean dry puna, puna and wet puna), and the most rain a page may have in a year. */
export const PLAIN = { fromM: 3400, south: [16.5, 22.1], regions: ['BOL', 'AGW'], puna: [587, 588, 589], maxMm: 1330 } as const;
export type Gauges = { gauges: 'high'; gaugeGap?: number; gaugePlain?: true };
/** What the plain asks of a cell beside its height: its region (`GAUGE_REACH`), its ecoregion, and the page's year of rain. */
export type PlainAsk = { inRegions: (lat: number, lon: number) => boolean; ecoregion: (id: string) => number | null; yearMm: number };

export function gaugesOf(cells: ReadonlyArray<{ lat: number; lon: number; id?: string; elevationM?: number }>, inRegion: (lat: number, lon: number) => boolean, ask?: PlainAsk): Gauges | null {
  const high = cells.filter((c) => c.lat < -17 && c.lat > -STRIP_SOUTH && inRegion(c.lat, c.lon)), n = cells.length;
  if (!n) return null;
  const gap = high.filter((c) => c.lat < -GAP[0] && c.lat > -GAP[1]).length;
  if (2 * high.length < n) {
    if (!ask || ask.yearMm > PLAIN.maxMm) return null;
    const plain = cells.filter((c) => !high.includes(c) && (c.elevationM ?? 0) >= PLAIN.fromM && c.lat <= -PLAIN.south[0] && c.lat >= -PLAIN.south[1] && c.id != null && (PLAIN.puna as readonly (number | null)[]).includes(ask.ecoregion(c.id)) && ask.inRegions(c.lat, c.lon)).length;
    return plain && 2 * (high.length - gap + plain) >= n ? { gauges: 'high', gaugePlain: true } : null;
  }
  return { gauges: 'high', ...(2 * (high.length - gap) < n ? { gaugeGap: gap } : {}) };
}
