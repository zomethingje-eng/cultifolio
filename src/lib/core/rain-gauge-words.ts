/** Round 414: the card's line and the sheet's sentences on stations beside CHELSA's rain (the reviewer's words, reply 110). Server and Compare only. */
export const HIGH_CARD = 'Reads high: gauges in the north of Chile catch less';
export const HIGH_SHEET = 'At all 11 weather stations we have read in the north of Chile, CHELSA gives more than twice what the gauges average over the same years, 1981 to 2010: 2.3 to 2.8 times on the high plain (three stations, above 3,500 m), 5 to 70 times lower down (eight). So the rain here is probably less than shown. How much less is not known for these places.';
export const NONE_SHEET = 'No rain gauge we have read stands among these places. North of them CHELSA reads far more than the gauges do; at Copiapó, to the south, 1.3 times. So this figure is not checked.';
export const GAUGE_SOURCES = "Stations: Chile's environment ministry, Normales climatológicas (2016), and the Dirección Meteorológica de Chile's normals for 1981 to 2010, held by NOAA; read 26 December 2026.";
export function gaugeWords(c: { gauges?: string | null }): { card: string | null; sheet: string; src: string } | null {
  return c.gauges === 'high' ? { card: HIGH_CARD, sheet: HIGH_SHEET, src: GAUGE_SOURCES } : c.gauges === 'none' ? { card: null, sheet: NONE_SHEET, src: GAUGE_SOURCES } : null;
}
