/**
 * Figures the two guards of the species page's figures (r106c, r156a) held, taken off the page on purpose since, each with
 * the figure that stands in its place: the guard asks for that one instead, so a retired figure is never just let go.
 *
 * Round 355: Copiapoa cinerea's mean yearly low was printed as a sum from the rounded 6.2 °C, "43.16 °F"; from the exact
 * mean, 6.179 °C, it is 43.1 °F, as the tile says.
 */
export const RETIRED: Readonly<Record<string, Readonly<Record<string, string>>>> = { 'copiapoa-cinerea': { '43.16°F': '43.1°F' } };

/** The figure to look for: `figure` itself (its spaces taken out), or the one that replaced it. */
export const standsFor = (slug: string, figure: string): string => RETIRED[slug]?.[figure.replace(/\s/g, '')] ?? figure;
