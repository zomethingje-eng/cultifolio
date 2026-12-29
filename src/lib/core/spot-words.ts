/**
 * Where a page's cold is read, in the few words every surface says it with. Round 442 (an outside review of 29 December
 * 2026): a page whose note says its spot lies outside Kew's words for the range (`$dossier/range-words`) still read "at a
 * typical spot in the range" in Compare, in its own sheet, on its chart and on a plant's page.
 */
export const spotIn = (outside?: boolean): string => (outside ? "at a spot outside Kew's words for the range" : 'at a typical spot in the range');
/** The note's short form, on a line of its own under a cold figure (Compare). */
export const SPOT_OUTSIDE = "read at a spot outside Kew's words for the range";
