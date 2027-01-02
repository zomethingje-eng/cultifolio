/**
 * Round 201 (the review hand-off's 81; decision 10): where growers already write about a species, as one line of links
 * under Cultivation. Links only: nothing the searches find is read, quoted or counted, and none of them is the site's own
 * growers (rule 7), so the line sits outside From growers. Since round 468 some of these sites have published guides too
 * (published/, each read on its own page), so the line says the page takes nothing from the searches, not from the sites.
 *
 * None of these sites has an address the site's sources give for a species (no Wikidata identifier is read for any), so
 * each link is a search of that site for the name, labelled as one (rule 2: what the site holds is not checked here).
 * Each site is chosen by a fixed rule on what the page already holds (rule 3): Kew's family, Kew's life form and
 * climate words, or the native range. `checked` is the day the search address was opened in a browser and answered with
 * results for `example`.
 */

export type GrowersSite = {
  id: string;
  /** Who writes it, as the site names itself. */
  who: string;
  /** The search address; `$1` is the name, spaces as `+`. */
  search: string;
  /** The rule that picks it, in words, for the record and /about/how. */
  rule: string;
  example: string;
  checked: string;
  picks: (p: SitePage) => boolean;
};

export type SitePage = { family?: string | null; lifeform?: string | null; climate?: string | null; native?: ReadonlyArray<{ code?: string }> };

/** The carnivorous families, as Kew names them. */
const CARNIVORE_FAMILIES = new Set(['Droseraceae', 'Nepenthaceae', 'Sarraceniaceae', 'Lentibulariaceae', 'Cephalotaceae', 'Drosophyllaceae', 'Byblidaceae', 'Roridulaceae']);
/** Southern Africa's level-3 regions (WGSRPD): the Cape, KwaZulu-Natal, the Northern Provinces, the Free State, Lesotho, Eswatini, Namibia, Botswana. */
const SOUTHERN_AFRICA = new Set(['CPP', 'NAT', 'TVL', 'OFS', 'LES', 'SWZ', 'NAM', 'BOT']);

export const GROWERS_SITES: readonly GrowersSite[] = [
  {
    id: 'pbs',
    who: "the Pacific Bulb Society's wiki",
    search: 'https://pacificbulbsociety.org/pbswiki/index.php?action=search&q=$1',
    rule: 'Kew describes it as a bulb, corm, tuber or geophyte',
    example: 'Haemanthus coccineus',
    checked: '2026-12-04',
    picks: (p) => /geophyte|(?<!pseudo)bulb|tuber|corm/i.test(p.lifeform ?? '')
  },
  {
    id: 'pza',
    who: "PlantZAfrica (South Africa's National Biodiversity Institute)",
    search: 'https://pza.sanbi.org/search?s=$1',
    rule: 'its native range includes southern Africa',
    example: 'Haemanthus coccineus',
    checked: '2026-12-04',
    picks: (p) => (p.native ?? []).some((r) => !!r.code && SOUTHERN_AFRICA.has(r.code))
  },
  {
    id: 'tso',
    who: 'Trees and Shrubs Online (the International Dendrology Society)',
    search: 'https://www.treesandshrubsonline.org/search/search-results/?atitle=$1',
    rule: 'Kew describes it as a tree or shrub of a temperate climate, not a succulent',
    example: 'Acer griseum',
    checked: '2026-12-04',
    picks: (p) => /tree|shrub|phanerophyte/i.test(p.lifeform ?? '') && !/succulent/i.test(p.lifeform ?? '') && /temperate|subalpine|boreal/i.test(p.climate ?? '')
  },
  {
    id: 'aos',
    who: 'the American Orchid Society',
    search: 'https://www.aos.org/search-results?s=$1',
    rule: 'Kew places it in Orchidaceae',
    example: 'Cattleya labiata',
    checked: '2026-12-04',
    picks: (p) => p.family === 'Orchidaceae'
  },
  {
    id: 'icps',
    who: 'the International Carnivorous Plant Society',
    search: 'https://www.carnivorousplants.org/search/node?keys=$1',
    rule: 'Kew places it in a carnivorous family (Droseraceae, Nepenthaceae, Sarraceniaceae, Lentibulariaceae and four more)',
    example: 'Drosera capensis',
    checked: '2026-12-04',
    picks: (p) => !!p.family && CARNIVORE_FAMILIES.has(p.family)
  }
];

/** The search address of a site for a name: spaces as `+`, the rest encoded. */
export const siteSearch = (s: GrowersSite, name: string): string => s.search.replace('$1', encodeURIComponent(name.trim()).replace(/%20/g, '+'));

/** The sites a page links, in the table's order. */
export function growersSites(p: SitePage, name: string): Array<{ id: string; who: string; url: string }> {
  return GROWERS_SITES.filter((s) => s.picks(p)).map((s) => ({ id: s.id, who: s.who, url: siteSearch(s, name) }));
}
