/**
 * Round 414 (the reviewer's replies 109 and 110): where weather stations show CHELSA's rain to be far too high, and where no
 * station stands to say. Every station of two Chilean sources from Arica to La Serena was set against its CHELSA cell over
 * CHELSA's own years, 1981 to 2010 (docs/REVIEW-ROUND-414.md has the table). From Arica to Peine, 23.7° S, CHELSA gives more
 * than twice the gauge at all eleven. South of that no gauge we have read stands before Copiapó, 27.3° S, where it gives 1.3
 * times. A strip never crosses ground with no gauge, so it ends at the last station that agrees.
 *
 * A page is marked where half or more of the cells its climate rests on lie in the strip: `high`. Where half or more lie in the
 * ground with no gauge it is `none`: its sheet says so, and nothing is marked. No figure is changed by either.
 */
/** The strip's southern edge and the first gauge past the ground with none, in degrees south. */
export const STRIP_SOUTH = 23.9, GAUGE_AGAIN = 27.3;
/** The map's region whose land is asked (TDWG level 3): Chile North, Arica to Atacama. */
export const GAUGE_REGION = 'CLN';
/** How far off that region's drawn edge a cell's centre may stand, in degrees: half a cell. */
export const GAUGE_REACH = 0.03;
export type Gauges = 'high' | 'none';

export function gaugesOf(cells: ReadonlyArray<{ lat: number; lon: number }>, inRegion: (lat: number, lon: number) => boolean): Gauges | null {
  let high = 0, none = 0;
  for (const c of cells) {
    if (c.lat > -17 || c.lat < -GAUGE_AGAIN || !inRegion(c.lat, c.lon)) continue;
    if (c.lat > -STRIP_SOUTH) high++; else none++;
  }
  return !cells.length ? null : 2 * high >= cells.length ? 'high' : 2 * none >= cells.length ? 'none' : null;
}
