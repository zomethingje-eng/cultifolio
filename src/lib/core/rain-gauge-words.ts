/** Round 414: the card's line and the sheet's sentences on rain gauges beside CHELSA's rain (the reviewer's replies 110 and 111; the stretch with none in the page's own count, since a gauge stands near some places of half of those pages). Server and Compare only. */
export const HIGH_CARD = 'Reads high: gauges in the north of Chile catch less';
export const HIGH_SHEET = "At all 78 rain gauges we have read from Chile's border with Peru to Caldera, CHELSA gives more than the gauges average over 1981 to 2010: more than twice as much at 69, and 1.4 to 1.9 times at nine on the high plain behind Arica. So the rain here is probably less than shown. How much less is not known for these places.";
export const GAUGE_SOURCES = "Gauges: Chile's water authority (DGA) and weather service (DMC), compiled by the Center for Climate and Resilience Research (CR2), 15 to 30 years each; read 26 December 2026.";
/** After the sheet's first sentence, where the mark rests on cells in the stretch with no gauge. */
export const gapWords = (gap: number, cells: number): string => `${gap >= cells ? `All ${cells.toLocaleString('en-GB')}` : `${gap.toLocaleString('en-GB')} of the ${cells.toLocaleString('en-GB')}`} grid cells here lie in a stretch of about 190 km where none of them stands; the nearest are to its north and to its south.`;
export function gaugeWords(c: { gauges?: string | null; gaugeGap?: number | null; cells: number }): { card: string; sheet: string; src: string } | null {
  if (c.gauges !== 'high') return null;
  const at = HIGH_SHEET.indexOf(' So the rain here');
  return { card: HIGH_CARD, sheet: c.gaugeGap ? `${HIGH_SHEET.slice(0, at)} ${gapWords(c.gaugeGap, c.cells)}${HIGH_SHEET.slice(at)}` : HIGH_SHEET, src: GAUGE_SOURCES };
}
