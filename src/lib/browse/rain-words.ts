/**
 * Where a row's figures come from (round 396; the outside review's C 12): the search box's rows named no source under a
 * page that says every figure has one. The rain is named in the figures themselves since round 412 (`rowFigures`): the
 * search said "of rain" and a browse tile, a list's row on a phone and a related species' tile did not.
 */
/** The sources of a row's record low and rain (`rowFigures`), in one line. */
export const FIGURE_SOURCES = 'Lows NASA POWER · rain CHELSA';
/** Whether a row's words hold such a figure. */
export const holdsFigure = (words: string | undefined): boolean => !!words && /record low | of rain a year/.test(words);
