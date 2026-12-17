/**
 * Round 309 (the reviewer's reply 15; rule 1; the owner's D52): every page that shows a species' habitat figure, each
 * marked as the day-read test holds it, as LIST_SECTIONS marks the list sources' spots. 'held': the page says each
 * figure's source and the day it was read, and the test (r309b, r309c) checks it. 'not yet': the page shows habitat
 * figures without their day, and the round that gives them one turns it to 'held' (round 311, one line a page: the
 * sources, the span of days read, and "each species page says its own day"). An entry is never dropped from the list:
 * a page that stops showing a habitat figure is marked so, with the round.
 */
export type DayState = 'held' | 'not yet' | 'no figure';
export type HabitatPage = { what: string; where: string; state: DayState; round?: number };

export const HABITAT_PAGES: Readonly<Record<string, HabitatPage>> = {
  species: { what: "A species page: the six cards' panels and the Parents table say each source's day; every other habitat figure on the page is from one of those sources", where: '/species/[slug]', state: 'held' },
  compare: { what: 'Compare: one source line under the table, a species where their days differ', where: '/compare', state: 'held' },
  hero: { what: "The front page's hero card", where: '/', state: 'held' },
  pair: { what: "The front page's pair: the source line under its five rows", where: '/', state: 'held' },
  record: { what: "A plant's record, where it quotes the habitat (its habitat line and the month card)", where: '/plants/[acc]', state: 'held' },
  payoff: { what: 'The payoff after "Add one to my plants": the habitat figure set beside the space', where: '/plants/[acc]', state: 'held' },
  share: { what: "The share card: the og:image is the lead photograph or the site's fixed image, with no figure drawn; its description is the meta description, which names its sources (the page it opens says the day)", where: 'og:image', state: 'no figure' },
  today: { what: 'Today: its line says each species page gives the day its figures were read (held by the species entry)', where: '/today', state: 'not yet', round: 311 },
  frost: { what: 'Frost plants', where: '/frost', state: 'not yet', round: 311 },
  search: { what: "Search rows' rain and season figures", where: '/search', state: 'not yet', round: 311 },
  labels: { what: "Labels' care line", where: '/labels', state: 'not yet', round: 311 },
  browse: { what: 'The browse, family, genus, group and region views', where: '/browse, /family, /genus, /group, /region', state: 'not yet', round: 311 },
  sheet: { what: 'The genus print sheet: it prints the build day ("built …"), not the day read', where: '/genus/[slug]/sheet', state: 'not yet', round: 311 },
  similar: { what: "The species page's similar-habitat tiles", where: '/species/[slug]', state: 'not yet', round: 311 },
  growers: { what: "The growers' habitat tiles", where: '/species/[slug]', state: 'not yet', round: 311 }
};
