/**
 * What every page's head carries: the share image's words and the served title (round 395, out of `head.ts`, whose species
 * sentences came with them: 8 kB of script on every page with a `SiteHead`).
 */

/**
 * The link-preview image's alt, on the front page and on a species page with no photograph: the words `static/app/og.png`
 * shows, as it shows them. The alt once described a wider line than the image holds, and the species page's fallback
 * a narrower one (round sixty-two; the words review's 2, outside review A2). The image is drawn by scripts/dev/og.mjs from
 * scripts/dev/og.html (round sixty-three); change the two together.
 * Round ninety-one: the card in the site's look, with the icon; its count is the index's, and og.mjs will not draw a card
 * whose count is not this line's (the live check fails when the live front page's count is not it).
 */
export const OG_ALT = 'Cultifolio, the icon: a plant growing from an open book. A reference to plants and their native habitats, to inform cultivation. More than 77,000 species, every figure with its source. No account, open source. Your plants stay on your device, or sync encrypted.';

/** How long a title may be before " · Cultifolio" and still be shown whole in a search result (round 103). */
export const TITLE_ROOM = 60;
/**
 * The served `<title>`: the page's title and " · Cultifolio" where the whole is within about 60 characters, else the
 * title alone, so a search result cuts neither a name nor the words that say what the page holds (round 188; the review
 * hand-off's 73.6 and 73.8: "Welwitschia mirabilis (Angolan Welwitschia): hardiness zone, …" ran to 110, the brand cut).
 */
export const BRAND = ' · Cultifolio';
export const brandTitle = (t: string): string => (`${t}${BRAND}`.length <= TITLE_ROOM ? `${t}${BRAND}` : t);
