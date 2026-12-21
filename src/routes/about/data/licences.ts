/**
 * Round 333 (the reviewer's reply 39, part 2; the coordinator's rulings of 18 December): /about/data's table of licences,
 * row by row, one row for each source. The page draws its table from these rows, followed by a row for each list card
 * the site shows (`listTable`). The footer's "Sources: n" is the count of the same rows (`sourceCount`, read at build time
 * through src/lib/about/source-count.json, which r333a holds equal to it), so the two never say different numbers (rule 5).
 *
 * A row names its source's version where the source has one (`from`); where it has none, `standIn` says what takes the
 * version's place, so the table is exact whichever footer sentence is chosen. A licence is its words, each link a pair.
 */
import { CC_BY, CC_BY_SA, CC0, PUBLIC_DOMAIN } from './dataset';
import { WCVP_LICENCE, WCVP_LICENCE_HREF } from '$dossier/wcvp-licence';
import { GRIN_VERSION } from '$dossier/grin-names';
import { BACKBONE_BUILT } from '$dossier/sources/gbif';

export type LicenceWords = ReadonlyArray<string | readonly [text: string, href: string]>;
export interface LicenceRow {
  /** The row's id on the page, where a link names it. */
  id?: string;
  part: string;
  /** The source as the page names it, with its version where it has one. */
  from: string;
  /** For a source with no version: what stands in its place. */
  standIn?: string;
  licence: LicenceWords;
  /**
   * A source the code can read and no served page shows today: its row stands, and the footer's count leaves it out
   * (a count of the sources on every page is of the sources the site uses, rule 5). Lifted by hand when a build first
   * writes one; the check is in docs/REVIEW-ROUND-333.md.
   */
  unused?: true;
  /**
   * Round 346: list cards whose source is this row's own (the same file), each drawn as a row of its own for its own part.
   * The footer counts the source once: a shown card named here adds no source to the count (`sourceCount`).
   */
  cards?: readonly string[];
}

/** A source read when each page is built, with no version of its own: each page's "Where this page came from" gives the day. */
export const READ_LIVE = 'read live; each page says the day';

export const LICENCE_ROWS: readonly LicenceRow[] = [
  { part: 'Names, older names, GBIF keys and English names', from: `GBIF Backbone Taxonomy, its build of ${BACKBONE_BUILT}`, licence: [['CC BY 4.0', CC_BY]] },
  { part: 'Accepted names and authors, families, native ranges, Kew\'s own descriptions, where a name was published and a hybrid\'s parents', from: 'World Checklist of Vascular Plants (WCVP), RBG Kew, version 16, extracted 4 June 2026', // round 333: the README in Kew's zip as read (Version "16", Extracted 04/06/2026)
    licence: [[WCVP_LICENCE, WCVP_LICENCE_HREF]] }, // the README's own licence (wcvp-licence.ts)
  { part: 'Identifiers, article titles, and English names of a page with no GBIF key', from: 'Wikidata', standIn: READ_LIVE, licence: [['CC0 1.0', CC0]] },
  { part: 'Wild records, the points on the maps (in each species file)', from: 'GBIF occurrence records, dataset by dataset', standIn: 'each page cites its download by DOI and day', licence: ['Per record, as its dataset publishes it: ', ['CC0', CC0], ' or ', ['CC BY', CC_BY], '. CC BY-NC records are used for the derived figures and never published.'] },
  { part: 'Photographs: their addresses, authors and licences (the images are the photographers\'; the site serves copies at the sizes it shows, from img.cultifolio.com, under the same licences, and Wikimedia Commons\' from Commons until they are copied)', from: 'iNaturalist, GBIF and Wikimedia Commons', standIn: READ_LIVE, licence: ['Per file: ', ['CC0', CC0], ', public domain, ', ['CC BY', CC_BY], ' or ', ['CC BY-SA', CC_BY_SA]] },
  { part: 'The quoted summary (in each species file)', from: 'Wikipedia', standIn: READ_LIVE, licence: [['CC BY-SA 4.0', CC_BY_SA], '; reuse carries share-alike'] },
  { part: 'Predicted extinction risk: the model\'s probability, interval and confidence (in each species file)', from: 'Bachman et al. 2024, Kew\'s data on Zenodo (10.5281/zenodo.10605228)', licence: [['CC BY 4.0', CC_BY]] },
  { part: 'The IUCN Red List category, the year of the assessment and its link (on the species page only: in no species file, CSV, feed, deposit or structured data)', from: 'The IUCN Red List of Threatened Species, read through IUCN\'s API by the build, version and day on each line', licence: ['Shown with IUCN\'s written permission of 14 December 2026; not for reuse from this site, and left out of every download'] },
  { part: 'CITES Appendix status (in each species file)', from: 'The CITES Appendices, transcribed by hand', standIn: 'each page says the day its Appendices are valid from', licence: ['The Convention\'s text; no Species+ data'] },
  { part: 'Chromosome counts and their references (in each species file)', from: 'ChromoDB, IAPT/IOPB chromosome data, version 3.1 (10.5281/zenodo.24057855)', licence: [['CC BY 4.0', CC_BY]] },
  { part: 'WFO\'s reading of the name (in each species file)', from: 'WFO Plant List, release 2026-06 (10.5281/zenodo.20782718)', licence: [['CC0 1.0', CC0]] },
  { id: 'grin-names-row', cards: ['grin-uses', 'grin-names'], part: 'English common names the search reads where the index did not hold them (in the index, last among a species\' other names; on no species page)', from: `GRIN Taxonomy, USDA Agricultural Research Service, as GBIF hosts it, ${GRIN_VERSION}`, licence: [['CC0 1.0', CC0], ' by GBIF\'s record of the dataset, with GRIN\'s permission of 15 January 2024'] },
  { part: 'Wild plants observed in flower, counted by month (in each species file)', from: 'iNaturalist\'s research-grade observations, from a GBIF download of those iNaturalist shares with GBIF (its observers\' CC0, CC BY and CC BY-NC); on a page not yet counted from it, iNaturalist\'s API', licence: ['Counts only, no observation copied; each page cites the download by its DOI and day, as GBIF asks, or names the day iNaturalist\'s API was read and links its search'] },
  { part: 'The ecoregions the wild records fall in (in each species file, with the habitat climate)', from: 'RESOLVE Ecoregions 2017 (Dinerstein et al. 2017)', licence: [['CC BY 4.0', CC_BY]] },
  { part: 'The type specimen: its herbarium, the year collected and its GBIF record (in each species file)', from: 'GBIF type specimens, preserved specimens only (doi:10.15468/dl.mmhn4x)', licence: ['Per record: ', ['CC0', CC0], ' or ', ['CC BY 4.0', CC_BY], ' only'] },
  { part: 'Monthly climate normals', from: 'CHELSA V2.1', licence: [['CC0 1.0', CC0]] },
  // Round 333: ETOPO, NASA POWER and Natural Earth were one row; a count called "Sources" counts sources, so one row each.
  { part: 'Elevation', from: 'ETOPO 2022 (NOAA)', licence: [PUBLIC_DOMAIN] },
  { part: 'Daily temperatures', from: 'NASA POWER', standIn: READ_LIVE, licence: [PUBLIC_DOMAIN] },
  { part: 'Coastlines and the regions\' shapes', from: 'Natural Earth', standIn: 'its provinces and minor islands version 5.1.1; its coastlines\' version is not in the site\'s record, and the files were added to the site on 22 October 2026', licence: [PUBLIC_DOMAIN] },
  // Round 333: the three sources /about/how named and this table did not.
  { part: 'The works whose title names the species', from: 'OpenAlex', standIn: READ_LIVE, licence: [['CC0', CC0]] },
  { part: 'A link to the page where a name was published', from: 'Biodiversity Heritage Library', standIn: 'a link only; the day each was asked is in the species file ("The page\'s data" on each species page)', licence: ['A link only: nothing of BHL\'s is copied'] },
  { part: 'A country-level range, said as that, only where Kew\'s checklist has no entry taken as this plant\'s and gives no range by its older names; not asked where those lead to more than one entry', from: 'National checklists, through GBIF', standIn: 'read when asked; no page shows one today', unused: true, licence: ['Per checklist, as GBIF publishes it'] }
];
