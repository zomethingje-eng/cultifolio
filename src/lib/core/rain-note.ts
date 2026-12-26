/**
 * What a year's rain carries where stations show it far too high (round 414; `$climate/rain-gauges`): "reads high" after the
 * figure wherever it is printed, as "reads warm" follows a low from a weather cell that is part sea (`low-note.ts`).
 */
export const READS_HIGH = 'reads high';
/** After "69 mm of rain a year": ", reads high"; nothing where no station says so. */
export const rainTail = (high?: boolean | 1 | null): string => (high ? `, ${READS_HIGH}` : '');
export const isHigh = (c: { gauges?: string | null } | null | undefined): boolean => c?.gauges === 'high';
