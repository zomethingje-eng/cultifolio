/**
 * The site's one sentence, and its fixed short form (round 198; the review hand-off's 72.13). The site described itself in
 * ten different sentences; now /about's sentence, which alone names all three parts, is the one, and the title's words
 * (the owner's decision of round seventy-four: for the plants people grow, not one kind of plant) are its short form.
 *
 * - SITE_SENTENCE: /about's subtitle and the README's first line.
 * - SITE_SHORT: the title (after "Cultifolio: "), the front page's description, the manifest's description and the
 *   footer's first line. tests/unit/r198a-finding.test.ts reads each of those against these two.
 *
 * The share card (og.png) and its alt text (OG_ALT) keep the card's own words until the card is drawn again (the
 * hand-off's 73.4): an alt text says what the picture says.
 */
export const SITE_SENTENCE = 'A plant species reference in which every figure says where it came from, a private record of your own plants, and what growers share of how they grow.';
export const SITE_SHORT = 'A reference for the plants people grow, with a private plant record.';
/** The title of the front page: "Cultifolio: " and the short form, its first letter lower and no full stop. */
export const SITE_TITLE = `Cultifolio: ${SITE_SHORT[0].toLowerCase()}${SITE_SHORT.slice(1, -1)}`;
/**
 * Every search box's placeholder but /compare's (round 260; the UX hand-off's 94.5): the front page, the bar, the search
 * page and the not-found page said three things. The front page's wording, since families are searched; a box too narrow
 * for it is made wider, never given a second wording. /compare's "A name or a genus" asks for something else.
 */
export const SEARCH_PLACEHOLDER = 'Search a plant, a genus, a family or a region';
