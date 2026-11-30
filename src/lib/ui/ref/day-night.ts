/**
 * Day to night (round 144; GROWERS 42 c): a month's median daily high less its median nightly low, across the cells the
 * habitat is read from. The difference of the two medians, not a median of each cell's difference: the dossier holds the
 * medians, and the panel's table, its CSV and the note under the table all say so. In °F the difference is ×1.8 (a
 * difference has no offset). One decimal, so Welwitschia mirabilis' January reads 29.0 less 16.4, 12.6.
 */
export function dayToNight(m: { tmax: number; tmin: number }, units: 'metric' | 'us' | string): number {
  const d = m.tmax - m.tmin;
  return Math.round((units === 'us' ? d * 1.8 : d) * 10) / 10;
}
