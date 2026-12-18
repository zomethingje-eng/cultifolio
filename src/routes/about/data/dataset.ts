/**
 * Round 188 (the review hand-off's 73.13): /about/data describes the reference as a schema.org Dataset, so a dataset search
 * finds it with what the page says. No single licence is claimed for the whole (each part keeps its source's, rule 4):
 * the Dataset names each source it is based on with that source's licence, as the page's table states it, and a test
 * reads every entry here against the table (r188a). Its downloads: the index (/api/index, JSON) and the whole table as
 * CSV with its sources (/browse/csv, ?part=sources), which robots.txt keeps crawlers from fetching but a dataset index may list.
 */
import { WCVP_LICENCE_HREF } from '$dossier/wcvp-licence';

export const CC_BY = 'https://creativecommons.org/licenses/by/4.0/';
export const CC_BY_SA = 'https://creativecommons.org/licenses/by-sa/4.0/';
export const CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/';

/** The sources whose part carries one licence, by the table's own source words. */
/** Public domain, as the page's table says of NASA POWER, ETOPO and Natural Earth: no licence address, the words. */
export const PUBLIC_DOMAIN = 'Public domain';

/** The sources whose part carries one licence, by the table's own source words, with the citation the page asks for. */
export const DATASET_SOURCES: ReadonlyArray<{ name: string; license: string; doi?: string; citation?: string }> = [
  { name: 'GBIF Backbone Taxonomy', license: CC_BY },
  { name: 'World Checklist of Vascular Plants (WCVP), RBG Kew', license: WCVP_LICENCE_HREF, citation: 'Govaerts R, Nic Lughadha E, Black N, Turner R, Paton A. The World Checklist of Vascular Plants, a continuously updated resource for exploring global plant diversity. Scientific Data 8, 215 (2021).' },
  { name: 'Wikidata', license: CC0 },
  { name: 'Wikipedia', license: CC_BY_SA },
  { name: 'Bachman et al. 2024, Kew\'s data on Zenodo', license: CC_BY, doi: '10.5281/zenodo.10605228' },
  { name: 'ChromoDB, IAPT/IOPB chromosome data, version 3.1', license: CC_BY, doi: '10.5281/zenodo.24057855' },
  { name: 'WFO Plant List, release 2026-06', license: CC0, doi: '10.5281/zenodo.20782718' },
  // Round 298: the index's `commons` hold GRIN's English common names. The CC0 is GBIF's record of the dataset, as the table says.
  { name: 'GRIN Taxonomy, USDA Agricultural Research Service, as GBIF hosts it', license: CC0 },
  { name: 'CHELSA V2.1', license: CC0, citation: "Karger DN et al. Climatologies at high resolution for the earth's land surface areas. Scientific Data 4, 170122 (2017)." },
  { name: 'NASA POWER', license: PUBLIC_DOMAIN, citation: 'NASA Langley Research Center, Prediction Of Worldwide Energy Resources, daily data.' }
];

export function datasetLd(o: { species: number | null; built: string | null; derivedDoi: string | null; deposit?: string | null }): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: 'Cultifolio plant reference',
    description: `A reference of ${o.species ? `${o.species.toLocaleString('en-US')} ` : ''}plant species pages: names, native ranges, the habitat climate worked out from wild records, photographs and their credits. Each part keeps the licence of the source it came from; the sources and their licences are listed at https://cultifolio.com/about/data.`,
    url: 'https://cultifolio.com/about/data',
    creator: { '@type': 'Organization', name: 'Cultifolio', url: 'https://cultifolio.com/' },
    ...(o.built ? { dateModified: o.built } : {}),
    isAccessibleForFree: true,
    ...(o.deposit ? { archivedAt: `https://doi.org/${o.deposit}` } : {}), // round 238: every version deposited in Zenodo
    isBasedOn: [
      ...DATASET_SOURCES.map((s) => ({ '@type': 'Dataset', name: s.name, license: s.license === PUBLIC_DOMAIN ? { '@type': 'CreativeWork', name: PUBLIC_DOMAIN } : s.license, ...(s.doi ? { identifier: `https://doi.org/${s.doi}` } : {}), ...(s.citation ? { citation: s.citation } : {}) })),
      ...(o.derivedDoi ? [{ '@type': 'Dataset', name: 'GBIF occurrence records (derived dataset)', identifier: `https://doi.org/${o.derivedDoi}` }] : [])
    ],
    distribution: [
      { '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: 'https://cultifolio.com/api/index', name: 'The index' },
      { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: 'https://cultifolio.com/browse/csv', name: 'Every species page as one table' },
      { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: 'https://cultifolio.com/browse/csv?part=sources', name: "The table's sources" }
    ]
  }).replace(/</g, '\u003c');
}
