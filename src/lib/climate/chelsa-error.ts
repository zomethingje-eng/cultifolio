/**
 * How far CHELSA's humidity, dryness of the air, cloud cover and snow cover stand from weather stations (round 457; an
 * outside test of 31 December 2026; the reviewer's reply 153). The page gave each with no word on its error, where its cold and its rain have one. The figures
 * are the makers' own: Brun and others 2022, CHELSA-BIOCLIM+, Earth System Science Data 14, 5573, Table 2, the "Climat. mean" rows
 * of "This study" for 1981 to 2010, read 31 December 2026. A bias is CHELSA's mean less the stations'.
 *
 * Nothing is added to a figure: the error is a mean over stations, and differs from one to the next.
 */
export const CHELSA_ERROR = {
  humidity: { bias: -10, stations: 4412 },
  dryness: { biasKpa: 0.14, stations: 4143 },
  cloud: { bias: -18, stations: 5095 },
  snow: { biasDays: 38, stations: 2283 }
} as const;
export const CHELSA_ERROR_URL = 'https://doi.org/10.5194/essd-14-5573-2022';
const n = (x: number) => x.toLocaleString('en-GB');
const E = CHELSA_ERROR;

/** Beside a page's humidity and dryness. */
export const AIR_ERROR = `CHELSA reads the air too dry: set beside ${n(E.humidity.stations)} weather stations, its humidity averaged ${-E.humidity.bias} points too low. Its dryness (VPD) averaged ${E.dryness.biasKpa}\u00a0kPa too high at ${n(E.dryness.stations)} stations. The figures here are CHELSA's own, not corrected.`;
/** Beside the small charts, where cloud cover is drawn too. */
export const airErrorWords = (cloud: boolean): string => `Set beside weather stations, CHELSA's humidity averaged ${-E.humidity.bias} points too low${cloud ? ` and its cloud cover ${-E.cloud.bias} points too low` : ''}. Its figures are not corrected here.`;
/** Beside the days of snow cover. */
export const SNOW_ERROR = `Set beside ${n(E.snow.stations)} weather stations, CHELSA counted ${E.snow.biasDays} days of snow cover a year too many on average.`;

/**
 * Whether the days and nights of a page read like the air over open sea (the same test, 2): in no month are CHELSA's days
 * `gapC` warmer than its nights. CHELSA's temperatures come from a coarse model's, and on a small island that is the sea's. The land in the
 * weather cell, NASA POWER's, decides nothing: of the 224 pages with this gap in a cell half land or more, ten drawn at random were all of
 * islands or coasts (the reviewer's reply 153, 2).
 */
export const SEA_AIR = { gapC: 3 } as const;
export const readsAsSea = (months: ReadonlyArray<{ tmax: number; tmin: number }> | null | undefined): boolean =>
  !!months?.length && months.every((m) => m.tmax - m.tmin < SEA_AIR.gapC);
export const SEA_AIR_TAG = 'Reads like sea air.';
export const seaAirWords = (us: boolean): string =>
  `CHELSA gives days here less than ${us ? '5.4\u00a0°F' : '3\u00a0°C'} warmer than nights in every month, as over open sea. On the land itself days may be warmer and nights colder.`;
