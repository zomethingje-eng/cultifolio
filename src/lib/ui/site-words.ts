/**
 * The site's one sentence, and its fixed short form (round 198; the review hand-off's 72.13). The site described itself in
 * ten different sentences; now /about's sentence, which alone names all three parts, is the one, and the title's words
 * (the owner's decision of round seventy-four: for the plants people grow, not one kind of plant; since round 353, and
 * their wild relatives: species of the same genera, which the second queue brings) are its short form.
 *
 * - SITE_SENTENCE: /about's subtitle and the README's first line.
 * - SITE_SHORT: the title (after "Cultifolio: "), the front page's description, the manifest's description and the
 *   footer's first line. tests/unit/r198a-finding.test.ts reads each of those against these two.
 *
 * The share card (og.png) and its alt text (OG_ALT) keep the card's own words until the card is drawn again (the
 * hand-off's 73.4): an alt text says what the picture says.
 */
export const SITE_SENTENCE = 'A plant species reference in which every figure says where it came from, a private record of your own plants, and what growers share of how they grow.';
/** What the site is a reference for: the words the front page, its description, the share card and the footer open with. */
export const SITE_REACH = 'A reference for the plants people grow and their wild relatives';
export const SITE_SHORT = `${SITE_REACH}, with a private plant record.`;
/** The title of the front page: "Cultifolio: " and the short form, its first letter lower and no full stop. */
export const SITE_TITLE = `Cultifolio: ${SITE_SHORT[0].toLowerCase()}${SITE_SHORT.slice(1, -1)}`;
/**
 * Every search box's placeholder but /compare's (round 260; the UX hand-off's 94.5): the front page, the bar, the search
 * page and the not-found page said three things; now one wording, never a second. /compare's "A name or a genus" asks for
 * something else.
 *
 * Round 340 (the reviewer's reply 51): it is short enough to be drawn whole in the narrowest box. The bar's box gives way to
 * the trail from 961 px (round 331): on a plant's page with a grower's Sync drawn it has 111 px of room, where the earlier
 * wording (a plant, a genus, a family or a region) needed 252 and was drawn cut after "a ge". This needs 80 at the bar's
 * 14 px. The box's list of answers, and its label ("Search the reference"), say what is searched.
 */
export const SEARCH_PLACEHOLDER = 'Search plants';
