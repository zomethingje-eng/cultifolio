/**
 * A row's figures with the rain named, and where they come from (round 396; the outside review's C 12): "45.9 in a year"
 * did not say of what, and the search box's rows named no source under a page that says every figure has one.
 */
export const withRain = (figures: string): string => figures.replace(/(?<! of rain) a year\b/, ' of rain a year');
/** The sources of a row's record low and rain (`rowFigures`), in one line. */
export const FIGURE_SOURCES = 'Lows NASA POWER · rain CHELSA';
/** Whether a row's words hold such a figure. */
export const holdsFigure = (words: string | undefined): boolean => !!words && /record low | of rain a year/.test(words);
