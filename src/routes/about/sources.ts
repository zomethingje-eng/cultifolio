/**
 * The reference's sources by name, as /about says them in one sentence (round eighty-seven; plan D5). The same sources
 * as the table on /about/how (#sources) and the footer, in the table's order; tests/unit/r87p-about.test.ts holds each
 * name to a row of that table and every row to a name here, so the two pages never list different sources.
 */
export const SOURCES = [
  'GBIF',
  "Kew's World Checklist of Vascular Plants",
  // Round 277 (UX-4's 112): the map the ecoregions are read from.
  'RESOLVE Ecoregions 2017',
  // Round 323: the first of the map cards shown (D108), the ultramafic map under a page's records.
  'Ultramafic soils of the Americas (Dryad)',
  // Round 324: the second of the map cards shown (D108), the EGDI map of Europe's rock.
  'EGDI 1:1M surface lithology of Europe',
  // Round 325: the third of the map cards shown (D108), the USGS map of the lower 48 states' rock.
  'USGS State Geologic Map Compilation',
  // Round 326: the soil card (D108), SoilTemp's modelled soil temperature under "How cold it gets".
  'SoilTemp (Lembrechts et al. 2022)',
  // Round 346: the first wave's list cards shown (D53, D147), each by its card's name.
  'Taseski et al. 2019',
  'Howard et al. 2019',
  'Rosbakh et al. 2023',
  'Flora e Funga do Brasil',
  // Round 418: where a South African plant grows and when it flowers, in one published work's words.
  'e-Flora of South Africa',
  // Round 348: the second wave's GloNAF (L2), on round 313's area names.
  'GloNAF',
  'EIVE',
  'CHELSA',
  'ETOPO',
  'NASA POWER',
  'Natural Earth',
  'iNaturalist',
  'Wikimedia Commons',
  'Wikidata',
  'Wikipedia',
  // Round eighty-seven, stage 2: the four files read offline, and BHL's pages, linked for where a name was published.
  "Kew's extinction risk predictions",
  'CITES Appendices',
  // Round 400: on the species page since 14 December 2026, and in the footer's count; the two lists had left it out.
  'IUCN Red List of Threatened Species',
  'ChromoDB',
  'WFO Plant List',
  // Round 298: English common names the search reads where the index did not hold them.
  'GRIN Taxonomy',
  // Round 135: the works whose title names a species (literature, filled).
  'OpenAlex',
  'Biodiversity Heritage Library'
] as const;
