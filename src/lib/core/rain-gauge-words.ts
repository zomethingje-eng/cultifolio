/** Round 414: the card's line and the sheet's sentences on rain gauges beside CHELSA's rain (the reviewer's replies 110 and 111). Server and Compare only. */
export const HIGH_CARD = 'Reads high: gauges in the north of Chile catch less';
export const HIGH_SHEET = 'At all 78 rain gauges we have read in the north of Chile, CHELSA gives more than the gauges average over 1981 to 2010: more than twice as much at 69, and 1.4 to 1.9 times at nine on the high plain behind Arica. So the rain here is probably less than shown. How much less is not known for these places.';
export const GAUGE_SOURCES = "Gauges: Chile's water authority (DGA) and weather service (DMC), compiled by the Center for Climate and Resilience Research (CR2), 15 to 30 years each; read 26 December 2026.";
export function gaugeWords(c: { gauges?: string | null }): { card: string; sheet: string; src: string } | null {
  return c.gauges === 'high' ? { card: HIGH_CARD, sheet: HIGH_SHEET, src: GAUGE_SOURCES } : null;
}
