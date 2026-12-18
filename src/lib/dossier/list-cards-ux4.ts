/**
 * The cards of the UX-4 hand-off's list sources (round 301), in a file of their own so that two rounds do not write one
 * list: `list-cards.ts` imports these by one line (round 297's interface, a92ef4f3).
 *
 * Round 301 (DATA-1's track C): the four map sources' cards. None is shown: the owner reads five pages' lines first, and the spots they are drawn in ("How cold it
 * gets" for the soil, the new section "What it grows on" for the rock) are the species page's, added by its session.
 * The words are the reviewer's reply 11, part 2; the files' bytes and sha-256 are their folders' READMEs in bulk\data1.
 *
 * `note` is the credit's second half in reply 11 ("the map's major rock type, not the soil"): what the source is not,
 * said on the row after the credit.
 */
import type { ListCard } from './lists';
import { EGDI_COVER, EGDI_TERMS, ULTRAMAFIC_COVER, ULTRAMAFIC_TERMS } from './ground-covers';

/**
 * Round 301b: round 297's card carries `order` and `asked`, so the four cards are ListCards. Each draws one row
 * (`rows`): the rock maps' entries are two parts, the line (0) and the index's few words (1, the row's `fact`), so
 * "What it grows on"'s closed line and the index read the few words; the soil's is one part, its temperatures written by
 * `listTemp` (both units, the page's wrapper shows one). The credit is the reviewer's of reply 11: the source linked,
 * its version and licence, then what the figure is not (once the card's `note`); the day read is the closed list's foot.
 */
const credit = (c: { credit: string; version: string; licence: string }, note: string) => `{${c.credit}}, ${c.version}, ${c.licence} · ${note}`;

/**
 * The glossary's line for O14's label, word for word as the reviewer's reply 33 gives it (the logger sentence quotes the
 * paper and chooses no reading of it; the air layer is left out). /glossary gives it word for word (round 326, the round
 * that shows the soil card); r198a holds the two the same.
 */
export const SOIL_GLOSSARY = { term: 'Soil, coldest month’s minimum', text: 'The lowest of the twelve monthly minimum temperatures of the soil 0 to 5 cm deep, from a model fitted to soil temperature loggers. At a logger, a month\'s minimum is, in the paper\'s words, "the 5% lowest … instantaneous measurement in that month", which the paper says corrects for outliers. It is not a record low. Lembrechts et al. 2022, Global Change Biology.' } as const;

/** `cold`: a line under the four figures of "How cold it gets"; `ground`: the mapped-rock lines of "What it grows on". */
const COLD = 'cold';
const GROUND = 'ground';

const CARDS = [
  {
    // Source 16. Held as version 2 (the downloads list's flag); a model's output, so the label says "modelled".
    id: 'soil-temperature',
    order: 1,
    // Reply 32: the cell size is not the cover. Round 326 (the coordinator's word, 19 December): a page takes no entry only
    // where `soilTally` gives none, fewer than three of its cells holding a value on the map (a cell with no land pixel
    // holds none), so the closed list says that, never a bare "no entry".
    asked: { covers: 'its places lie outside the map’s cover, the world’s land', none: 'fewer than three of its places have a value on the map' },
    // Round 326: the owner's yes (D108), the fourth card shown; its glossary line (SOIL_GLOSSARY) goes onto /glossary with it.
    shown: true,
    set: 'open',
    section: COLD,
    // Reply 29 (f): SoilTemp's Zenodo record defines SBIO6 as "Min Temperature of Coldest Month", so the label says minimum.
    label: 'Soil, coldest month’s minimum · modelled · 0 to 5 cm deep',
    name: 'SoilTemp (Lembrechts et al. 2022)',
    part: 'The soil’s minimum temperature of the coldest month, 0 to 5 cm deep, at the habitat climate’s cells',
    source: 'Lembrechts et al. 2022, Global Change Biology: SoilTemp’s global maps of soil temperature (SBIO6, in its record’s words “Min Temperature of Coldest Month”, 0 to 5 cm), on Zenodo',
    credit: 'SoilTemp, Lembrechts et al. 2022',
    url: 'https://doi.org/10.5281/zenodo.7134169',
    version: 'version 2',
    licence: 'CC BY 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
    licenceRead: '2026-12-16',
    files: [{ file: 'SBIO6_0_5cm_MinT_coldestMonth.tif', bytes: 389367405, sha256: 'd7676f0c5eace495b2cc22ceb17a09bf1ade7d64965379ff5610ad5666874af3' }],
    note: 'a model fitted to soil loggers, not a measurement at these places'
  },
  {
    // Source 17. The 2017 release (the 2026 one is held by D27). The rock type is the unit's first major one (MAJOR1),
    // named under the compilation's own generalised class (GENERALIZE).
    id: 'rock-usgs',
    order: 1,
    asked: { covers: 'its places lie outside the map’s cover, the lower 48 states of the United States', none: 'fewer than three of its places lie on a mapped unit' },
    // Round 325: the owner's yes (D108), the third card shown; wording B for a page with fewer than three places on a unit.
    shown: true,
    set: 'open',
    section: GROUND,
    // Reply 29 (e) as reply 31 changed it: 252 pages of the fill of 17 December have both a USGS and an EGDI line, so
    // each label names its map, which is true whatever the cover.
    label: 'Mapped rock under its places · USGS map',
    name: 'USGS State Geologic Map Compilation',
    part: 'The mapped rock under its places in the lower 48 states',
    source: 'Horton et al. 2017, U.S. Geological Survey: the State Geologic Map Compilation (SGMC) of the conterminous United States, on ScienceBase',
    credit: 'USGS State Geologic Map Compilation',
    url: 'https://www.sciencebase.gov/catalog/item/5888bf4fe4b05ccb964bab9d',
    version: 'version 1.1 (2017)',
    licence: 'CC0 1.0',
    licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    licenceRead: '2026-12-16',
    files: [
      { file: 'USGS_SGMC_Shapefiles.zip', bytes: 664943513, sha256: 'e346dee769cde2e53ead5e4fde53db3cba84ef1d1bfb90ae486fac6b0920091f' },
      { file: 'USGS_SGMC_Tables_CSV.zip', bytes: 1573709, sha256: '8859dd1f00ec6ec3d397634dc86fa288e440b432aad8a98a5fb0c7f9b6bc0bde' }
    ],
    note: 'the map’s major rock type, not the soil'
  },
  {
    // Source 18. Its legend comes with the companion raster of the same Zenodo record; it is checked against the EGDI
    // file's own table before a line is drawn (scripts/ground/prepare-egdi.py), and the map's gaps are "not mapped here".
    id: 'rock-egdi',
    order: 2,
    // Reply 31: the count's noun is the site's own word for the areas read (the region pages'), with no adjective not true
    // of every one, and the line points to the data page's list.
    // Reply 34, change 1: each place is read against the map itself and the list decides nothing, so the list is parted
    // from the cover by a semicolon: it describes, it does not define. (The ultramafic map's cover is decided by region,
    // coverTest in scripts/ground/fill.ts, so its line names the regions as the cover.)
    asked: { covers: 'its places lie outside the map’s cover; the data page lists the regions the map covers', none: 'fewer than three of its places lie on a mapped unit' },
    // Round 324: the owner's yes (D108), the second card shown; wording B for a page with fewer than three places on a unit.
    shown: true,
    set: 'open',
    section: GROUND,
    label: 'Mapped rock under its places · EGDI map',
    name: 'EGDI 1:1M surface lithology of Europe',
    part: 'The mapped rock under its places inside the map’s cover',
    source: 'The European Geological Data Infrastructure (EGDI): the 1:1 million surface lithology of Europe at 250 m, on Zenodo',
    credit: 'EGDI 1:1M surface lithology',
    url: 'https://doi.org/10.5281/zenodo.12607973',
    version: 'version 2',
    licence: 'CC BY 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
    licenceRead: '2026-12-16',
    files: [
      { file: 'EGDI_GE_GeologicUnit_EN_1M_Surface_LithologyPolygon_v2_250m_epsg.3035.tif', bytes: 10518401, sha256: 'cdc5360e2df15fb2c14b016eb72122d38bbdb52716f94912e3a38bdb20795020' },
      { file: 'dtm_surface.lithology_egdi.1m_c_250m_s_20000101_20221231_eu_epsg.3035_v20240530.tif.csv', bytes: 2170, sha256: 'b2b3d7fcc5e1be6a8d0abdd47a7d94b1e586a539030521298fd965d6425d594d' }
    ],
    terms: [EGDI_TERMS],
    note: 'the map’s major rock type, not the soil'
  },
  {
    // Source 19. Read at the records' own points (its polygons are smaller than a cell), counted as records. Its README
    // says "ultramafic", never "serpentine", so the line says the one word.
    id: 'rock-ultramafic',
    order: 3,
    asked: { covers: `its places lie outside the map’s cover, the ${ULTRAMAFIC_COVER.length} regions of the Americas listed on the data page`, none: 'mapped ultramafic rock under fewer than a tenth of its records' },
    // Round 323: the owner's yes (D108), the first of the four cards shown; reply 36's label, the form of the two rock rows.
    shown: true,
    set: 'open',
    section: GROUND,
    label: 'Mapped rock under its records · ultramafic map',
    name: 'Ultramafic soils of the Americas (Dryad)',
    part: 'The records with exact coordinates that lie on mapped ultramafic rock in the Americas',
    source: 'A geodatabase of ultramafic soils of the Americas, compiled from ten source maps, on Dryad',
    credit: 'Ultramafic soils of the Americas, Dryad',
    url: 'https://doi.org/10.5061/dryad.4xgxd25gj',
    version: 'version 3 (2024)',
    licence: 'CC0 1.0',
    licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    licenceRead: '2026-12-17',
    files: [{ file: 'geodatabase_Americas.zip', bytes: 1294959, sha256: '1c4749f0028081f169c945f921f1be3f2dad3af31e486e97709e8c7c0ae3d093' }],
    terms: [ULTRAMAFIC_TERMS],
    note: 'mapped rock under the record’s point, not a statement that it grows only there'
  }
] as const satisfies ReadonlyArray<ListCard & { note: string; order: number }>;

/** The cards, each with its one row: the line (part 0) and, for the rock, the few words (part 1). */
export const GROUND_CARDS: readonly ListCard[] = CARDS.map(({ note, ...c }): ListCard => ({
  ...c,
  rows: [{ section: c.section, order: c.order, label: c.label, parts: [0], ...(c.section === GROUND ? { fact: 1 } : {}), credit: credit(c, note) }]
}));

export const LIST_CARDS_UX4: readonly ListCard[] = GROUND_CARDS;
