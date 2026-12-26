/**
 * Round 414 (the reviewer's replies 109 to 111): where rain gauges show CHELSA's rain to be too high. Every gauge of Chile's
 * water authority and weather service with 15 years or more behind each month of CHELSA's own years, 1981 to 2010, was set
 * beside its CHELSA cell (docs/REVIEW-ROUND-414.md has the table). From the border with Peru to Pastos Grandes, 27.1° S,
 * CHELSA gives more than the gauge at all 78, and more than twice it at 69. At the next gauge south it gives 1.6 times, and
 * from there on the gauges disagree, so the strip ends at the last that agrees.
 *
 * A page is marked, `high`, where half or more of the cells its climate rests on lie in the strip. No figure is changed.
 */
/** The strip's southern edge, in degrees south: the edge of Pastos Grandes's own cell. */
export const STRIP_SOUTH = 27.15;
/** The map's region whose land is asked (TDWG level 3): Chile North, Arica to Atacama. */
export const GAUGE_REGION = 'CLN';
/** How far off that region's drawn edge a cell's centre may stand, in degrees: half a cell. */
export const GAUGE_REACH = 0.03;
export type Gauges = 'high';

export function gaugesOf(cells: ReadonlyArray<{ lat: number; lon: number }>, inRegion: (lat: number, lon: number) => boolean): Gauges | null {
  const high = cells.filter((c) => c.lat < -17 && c.lat > -STRIP_SOUTH && inRegion(c.lat, c.lon)).length;
  return cells.length && 2 * high >= cells.length ? 'high' : null;
}
