/**
 * The list sources' cards, one a source (`lists.ts` says what a card is). A source is drawn on a species page, listed
 * on /about/data and named on /about only from its card here, so the pages cannot say different things of one source
 * (rule 5). Its reader, which turns its file into rows, is the build's (`scripts/lists/descriptions.ts`), under the
 * same id.
 *
 * Round 297 (the data hand-off's wave 1 and the lists of wave 2): the seven sources the counts kept, each row where
 * and as the reviewer's reply 11 puts it (17 December 2026): its section and order, its label, and the words of its
 * credit. Those are data here; moving a row or changing its words changes no code.
 *
 * Round 346 (the data hand-off's first wave, L1): six cards shown, the owner having read their lines (D53, with O3 and
 * GRIN's licence words in D147): growth form, storage organ, seed dormancy, GRIN's uses, Brazil's flora and EIVE.
 * GRIN's common names card is not shown (the search reads them another way).
 *
 * Round 348 (the second wave, L2): GloNAF shown, on round 313's area names (its rows name Kew's areas as the region
 * pages head them). A round that shows a card sets `shown` and adds its `name` to `SOURCES` (src/routes/about/sources.ts) and to
 * /about/how's table, which tests/unit/r291a holds it to; a build made before that draws nothing. A card in a spot the page does not draw
 * yet (`LIST_SECTIONS`: since round 327 that is `cold` alone) cannot be shown before the round that turns the spot's
 * word, and a round that shows a card never changes that word.
 *
 * Every licence here was read at the source on 16 December 2026 (the downloads list), and every source is of the open
 * set: a source shown by permission is never in the open shards (D19, point 2; `cardFaults` refuses one).
 *
 * The UX-4 session's cards are a file of their own, joined here by one line.
 */
import type { ListCard } from './lists';
import { BR_SUBSTRATE_TERMS, BR_VEGETATION_TERMS, DORMANCY_KEY, DORMANCY_TERMS, EIVE_TERMS, GLONAF_BY_CONTINENT, GLONAF_COUNTRY_TERMS, GLONAF_STRETCH_TERMS, GRIN_NAMES_NOTE, GRIN_NOTE, GRIN_LISTED_NOTE, GRIN_TERMS, ORGAN_KEY, ORGAN_TERMS, SUPPORT_TERMS } from './list-terms';
import { LIST_CARDS_UX4 } from './list-cards-ux4';
import { LIST_CARDS_EFLORA } from './list-cards-eflora';

/** GloNAF's second credit, on a row that counts its areas by continent (the reviewer's reply 12, 1a). */
const GLONAF_CONTINENTS = { words: GLONAF_BY_CONTINENT, credit: '{GloNAF 2.02}, by Kew’s areas and continents' } as const;

/**
 * Round 346: the seed dormancy card's glossary entry, as the reviewer's reply 16 (part 5) accepted it on 17 December 2026,
 * word for word; it goes onto /glossary with the card, since it says "the page shows the class" (rule 5). Its source
 * names link to the list's note on the data page (the reply's point 3). Markup, as the glossary's `<dd>` holds it;
 * tests/unit/r198a holds the two the same.
 */
export const DORMANCY_GLOSSARY = { term: 'Seed dormancy', html: 'What keeps a live seed from germinating when it has water, air and warmth. The page shows the class Rosbakh et al. (2023) give the species. <b>Non-dormant</b>: no such block. <b>Physiological</b>: the seed\'s own hormones hold germination back. <b>Morphological or morphophysiological</b>: the embryo is not fully grown when the seed is shed, alone or with physiological dormancy. <b>Physical, alone or with physiological</b>: a seed or fruit coat that lets no water in. Each of the last two is two classes the data give under one code. The class is not sowing advice. <a href="/about/data#ls-note-seed-dormancy-0">Rosbakh et al. 2023</a>, New Phytologist 240: 555-564, after Baskin &amp; Baskin 2021.' } as const;

const CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/';
const CC_BY = 'https://creativecommons.org/licenses/by/4.0/';

const CARDS_DATA1: readonly ListCard[] = [
  {
    // The hand-off's source 6. Drawn only where the form is not "free-standing", and inside the Life form row: Kew's
    // words first, this word under them, and not said twice where it is a whole word of Kew's phrase (reply 11). The
    // file's woodiness column is Zanne et al. 2014's and is not read.
    id: 'growth-form',
    shown: true, // round 346
    set: 'open',
    section: 'life',
    label: 'Life form',
    name: 'Taseski et al. 2019',
    part: 'The growth form, where it is a climber, an epiphyte, a hemiepiphyte, a parasite, a mycoheterotroph or an aquatic',
    source: 'Taseski et al. 2019, a global growth-form database (Ecology 100(3): e02614): growth_form.csv of github.com/traitecoevo/growthform',
    credit: 'Taseski et al. 2019',
    url: 'https://doi.org/10.1002/ecy.2614',
    version: 'release v0.2.3',
    licence: 'no restrictions beyond citation of the data paper',
    licenceUrl: 'https://doi.org/10.1002/ecy.2614',
    licenceRead: '2026-12-16',
    files: [{ file: 'growth_form.csv', bytes: 4051810, sha256: '822b46b1cc8bf0d902d02258516075f71c49b868886817df4f96337838df2cf4' }],
    terms: [SUPPORT_TERMS],
    rows: [{ section: 'life', label: 'Life form', form: 'under', credit: '{Taseski et al. 2019}' }],
    asked: { name: 'Growth form · Taseski et al. 2019', quiet: 'the list gives it as free-standing' },
    notes: ['"Free-standing", the source’s word for a tree, shrub or herb that is none of the others, draws no line. Where the source’s word is a whole word of Kew’s life form, it is not said twice.']
  },
  {
    // The hand-off's source 4. The four organs only: the source's "non-geophyte" draws no row. The file's codes have no
    // legend in the file and the dataset no README; the key is its usage notes on Dryad (`ORGAN`; the owner's decision
    // of 17 December 2026, D40).
    id: 'storage-organ',
    shown: true, // round 346
    set: 'open',
    section: 'traits',
    order: 10,
    label: 'Storage organ',
    name: 'Howard et al. 2019',
    part: 'The storage organ of a monocot: bulb, corm, rhizome or tuber',
    source: 'Howard, Folk, Beaulieu & Cellinese 2019, American Journal of Botany: the data on Dryad, doi:10.5061/dryad.jn67k8n, the file mean_monocot_climate_data.csv',
    credit: 'Howard et al. 2019',
    url: 'https://doi.org/10.5061/dryad.jn67k8n',
    version: 'Dryad version 1',
    licence: 'CC0 1.0',
    licenceUrl: CC0,
    licenceRead: '2026-12-16',
    files: [{ file: 'mean_monocot_climate_data.csv', bytes: 606047, sha256: '503083e40e76c92798bee967608bc21171dcc123ad88c893fee4d97cc9f648af' }],
    terms: [ORGAN_TERMS],
    rows: [{ section: 'traits', order: 10, label: 'Storage organ', credit: '{Howard et al. 2019}' }],
    asked: { name: 'Storage organ · Howard et al. 2019', covers: 'the list covers monocots only', quiet: 'the list gives it as a non-geophyte' },
    notes: [ORGAN_KEY]
  },
  {
    // The hand-off's source 8, the one round 291 proved the loader with. The four classes' words are held against the
    // paper's methods (`DORMANCY`).
    id: 'seed-dormancy',
    shown: true, // round 346
    set: 'open',
    section: 'traits',
    order: 20,
    label: 'Seed dormancy',
    name: 'Rosbakh et al. 2023',
    part: 'The seed dormancy class',
    source: 'Rosbakh et al. 2023, New Phytologist 240: 555-564: the seed dormancy data on Zenodo',
    credit: 'Rosbakh et al. 2023',
    url: 'https://doi.org/10.5281/zenodo.10207191',
    version: 'Zenodo record 10207191',
    licence: 'CC BY 4.0',
    licenceUrl: CC_BY,
    licenceRead: '2026-12-16',
    files: [{ file: 'Rosbakh et al.(2023)_NewPhyt_Seed dormancy.Rdata', bytes: 41074768, sha256: 'bcf988ee185ea75307b572448ed937f9a86f30fa68bba3cb6cb6933063ccdf91' }],
    terms: [DORMANCY_TERMS],
    rows: [{ section: 'traits', order: 20, label: 'Seed dormancy', credit: '{Rosbakh et al. 2023}' }],
    asked: { name: 'Seed dormancy · Rosbakh et al. 2023' },
    notes: [DORMANCY_KEY]
  },
  {
    // The hand-off's source 9, the uses. No line on a page where GRIN holds a poison class, none where the one use left
    // is "ornamental", and never the classes that are no uses (`GRIN_TERMS`; reply 11, call 1). The second of the two reasons, in the
    // same words, is a page kept back though GRIN records a human food: the climate's caution reads it (round 429; food-note.ts).
    // The third and fourth, again in the same words, are such a page whose food GRIN records under a subspecies or variety alone, with a poison class and
    // without (round 435). The row draws the first part of the entry; the second is that same mark on a page whose uses are shown.
    // The archive's own metadata says "license: unspecified"; the CC0 is GBIF's record of the dataset, so the row says
    // whose statement it is. The owner settled those words on 19 December 2026 (D147, row O8 (b); rule 4).
    id: 'grin-uses',
    shown: true, // round 346
    set: 'open',
    section: 'what',
    order: 10,
    label: 'Recorded uses',
    name: 'GRIN Taxonomy',
    part: 'Recorded uses, in GRIN\'s classes',
    source: 'GRIN Taxonomy, USDA Agricultural Research Service, as GBIF hosts it (grin.zip, generated from GRIN-Global\'s taxonomy data)',
    credit: 'GRIN Taxonomy, USDA Agricultural Research Service, as GBIF hosts it',
    url: 'https://www.gbif.org/dataset/66dd0960-2d7d-46ee-a491-87b9adcfe7b1',
    version: 'version of 13 December 2026',
    licence: 'CC0 1.0 by GBIF\'s record of the dataset, with GRIN\'s permission of 15 January 2024',
    licenceUrl: CC0,
    licenceRead: '2026-12-16',
    files: [{ file: 'grin.zip', bytes: 10715423, sha256: 'e65f68841c249c778e560739e3eaf2a309c3f78a6e7343385385399c2e2ed6ce' }],
    terms: [GRIN_TERMS],
    rows: [{ section: 'what', order: 10, label: 'Recorded uses', parts: [0], credit: '{GRIN Taxonomy}, version of 13 December 2026. A record of use, not advice that a plant is safe to eat or to use.' }],
    asked: { name: 'Recorded uses · GRIN Taxonomy', quiet: ['its uses in the list are not ones the site shows', 'its uses in the list are not ones the site shows', 'its uses in the list are not ones the site shows', 'its uses in the list are not ones the site shows'] },
    notes: [GRIN_NOTE, GRIN_LISTED_NOTE]
  },
  {
    // Round 298 (reply 11, part 7): GRIN's common names, from the same archive. The row stands in "Names & registers",
    // a spot the page draws since round 327; the card is not shown until a round shows it. The search has the English names by another way
    // (src/lib/dossier/grin-names.ts): the index step reads them from a file made with this card's reader.
    id: 'grin-names',
    shown: false,
    set: 'open',
    section: 'names',
    order: 10,
    label: 'Common names in GRIN',
    name: 'GRIN Taxonomy',
    part: 'Common names in GRIN',
    source: 'GRIN Taxonomy, USDA Agricultural Research Service, as GBIF hosts it (grin.zip, generated from GRIN-Global\'s taxonomy data)',
    credit: 'GRIN Taxonomy, USDA Agricultural Research Service, as GBIF hosts it',
    url: 'https://www.gbif.org/dataset/66dd0960-2d7d-46ee-a491-87b9adcfe7b1',
    version: 'version of 13 December 2026',
    licence: 'CC0 1.0 by GBIF\'s record of the dataset, with GRIN\'s permission of 15 January 2024',
    licenceUrl: CC0,
    licenceRead: '2026-12-16',
    files: [{ file: 'grin.zip', bytes: 10715423, sha256: 'e65f68841c249c778e560739e3eaf2a309c3f78a6e7343385385399c2e2ed6ce' }],
    // The row draws the first part of the entry. The second is the one English name where GRIN holds exactly one: the
    // page's name card may take it where the page has no English name of its own.
    rows: [{ section: 'names', order: 10, label: 'Common names in GRIN', parts: [0], credit: '{GRIN Taxonomy}, version of 13 December 2026' }],
    asked: { name: 'Common names · GRIN Taxonomy', quiet: 'listed, with no name that is shown' },
    notes: [GRIN_NAMES_NOTE]
  },
  {
    // The hand-off's source 7. The row is drawn only where the list itself gives the species as native to Brazil. The
    // list is updated weekly: the version is the one read, held to its checksum.
    id: 'brazil-flora',
    shown: true, // round 346
    set: 'open',
    section: 'wild',
    order: 30,
    label: 'In Brazil',
    name: 'Flora e Funga do Brasil',
    part: 'The substrate of a plant native to Brazil, and its vegetation types there',
    source: 'Flora e Funga do Brasil, the official list (Jardim Botânico do Rio de Janeiro), doi:10.15468/1mtkaw',
    credit: 'Flora e Funga do Brasil',
    url: 'https://doi.org/10.15468/1mtkaw',
    version: 'v393.434 of 1 December 2026',
    licence: 'CC BY 4.0',
    licenceUrl: CC_BY,
    licenceRead: '2026-12-16',
    files: [{ file: 'dwca-lista_especies_flora_brasil.zip', bytes: 20448576, sha256: 'c4d5ce2d72bb4522de913ef1077ab1e6b79f9e971dff63971948f580a006d2c6' }],
    terms: [BR_SUBSTRATE_TERMS, BR_VEGETATION_TERMS],
    // The entry's parts: 0 the substrate, 1 the vegetation. When "What it grows on" ships, the substrate moves there by
    // a second row here (`parts: [0]` in 'ground', `parts: [1]` staying).
    rows: [{ section: 'wild', order: 30, label: 'In Brazil', parts: [0, 1], fold: { after: 'Vegetation: ', at: 4, upTo: 3 }, credit: '{Flora e Funga do Brasil}, v393.434 · {its terms put into English by a fixed table>/about/data#ls-terms-brazil-flora-0}' }],
    asked: { name: 'Flora e Funga do Brasil', covers: 'Kew gives it no area of Brazil', quiet: ['the list gives it as not native to Brazil', 'the list gives no substrate or vegetation for it', 'the list does not say whether it is native to Brazil'] },
    notes: ['Shown only where the list itself gives the species as native to Brazil. A substrate the list gives as "Desconhecido" (not known) is not shown. Four vegetation types are named, in the list’s own order, then how many more.']
  },
  {
    // The hand-off's source 10, said by Kew's areas (the coordinator's ruling of 17 December 2026 on row O10), in two
    // rows (reply 11): where it is naturalised, and where GloNAF reports it as invasive. GloNAF's own match of its
    // names to Kew's list is not used.
    id: 'glonaf',
    shown: true, // round 348
    set: 'open',
    section: 'wild',
    order: 10,
    label: 'Naturalised',
    name: 'GloNAF',
    part: 'Where a plant is naturalised outside its native range, and where it is reported as invasive',
    source: 'GloNAF, the Global Naturalized Alien Flora, database 2.02 (Davis et al. 2025, Ecology 106(11): e70245), Zenodo record 17105725',
    credit: 'GloNAF',
    url: 'https://doi.org/10.5281/zenodo.17105725',
    version: 'version 2.02',
    licence: 'CC BY 4.0',
    licenceUrl: CC_BY,
    licenceRead: '2026-12-16',
    files: [
      { file: 'glonaf_flora2.csv', bytes: 33922539, sha256: 'e96704158cd9a08e7783429673fd3b8142587c5da2bbae946be37fdb79d22693' },
      { file: 'glonaf_taxon_wcvp.csv', bytes: 17613803, sha256: '4412d44a8bde49ecd607b52fb7881e89d5b6aed9d3a059672bf49b6e78ec3204' },
      { file: 'glonaf_region.csv', bytes: 80120, sha256: '7de8b8d07c44f7b4771861d6b1ea968657a10d4573f511761a4d21e893e77764' },
      // Round 451: which of its lists name the invasive plants.
      { file: 'glonaf_list.csv', bytes: 323811, sha256: 'e1affd38d6904b5010883e67739777d3519063589f659942c5742174f8b56993' }
    ],
    // The entry's parts: 0 every area GloNAF lists the plant for, 1 those where it reports it as invasive.
    rows: [
      { key: 'naturalised', section: 'wild', order: 10, label: 'Naturalised', parts: [0], credit: '{GloNAF 2.02}, by Kew’s areas', creditFor: GLONAF_CONTINENTS },
      { key: 'invasive', section: 'wild', order: 20, label: 'Reported as invasive', parts: [1], credit: '{GloNAF 2.02}', creditFor: GLONAF_CONTINENTS }
    ],
    terms: [GLONAF_COUNTRY_TERMS, GLONAF_STRETCH_TERMS],
    // Round 348b: a page whose every area GloNAF names is native in Kew draws no row (rule 2: said, not "taken").
    // Round 348b, reply 62: the second where a country it names is native in Kew in only some of its areas.
    asked: { name: 'Naturalised range · GloNAF 2.02', quiet: ['every area it names Kew gives as native', 'every area it names Kew gives as native, in all or part'] },
    notes: ['The areas are Kew’s, by the code GloNAF gives each of its regions, each under the name of its own page here; a country GloNAF lists as a whole is named, and counted, only where none of its areas is on the row. A region GloNAF draws in its own way, which is no area of Kew’s and no whole country, is named after them in GloNAF’s words, two of them without the bracket that lists what the region holds and five of Russia’s without a comma (“Okhota (Russia)”, “Russian Far East (temperate part)”). Up to ten are named, each kind in the alphabet’s order. A longer list is counted by Kew’s continents, the largest first, and names none. A whole country is counted in the continent of its capital, and a region of GloNAF’s own in the continent it lies in (the two tables). In GloNAF’s terms a plant is naturalised only where it is alien, so an area Kew gives as native for it, in all or in part, is one where the two sources disagree on its native range. Such areas are left off GloNAF’s rows and counted at the end of the row (“3 more areas where Kew gives it as native”), and a page where every area is one of them draws no row.']
  },
  {
    // The hand-off's source 12, shown only on a page Kew gives as native somewhere in Europe (reply 11, call 2). The
    // values are figures on the source's scale with what a higher one means under each, never a preference (`EIVE_TERMS`).
    id: 'eive',
    shown: true, // round 346
    set: 'open',
    section: 'wild',
    order: 40,
    label: 'In Europe’s vegetation',
    name: 'EIVE',
    part: 'Ecological indicator values for Europe: moisture, nitrogen, soil reaction, light and temperature',
    source: 'EIVE 1.0, Ecological Indicator Values for Europe (Dengler et al. 2023, Vegetation Classification and Survey 4: 7-29), Zenodo record 7534792, Supplementary material 8',
    credit: 'EIVE',
    url: 'https://doi.org/10.5281/zenodo.7534792',
    version: 'version 1.0',
    licence: 'CC BY 4.0',
    licenceUrl: CC_BY,
    licenceRead: '2026-12-16',
    files: [{ file: 'EIVE_Paper_1.0_SM_08.xlsx', bytes: 2900881, sha256: '9551b585ba13dfe3fddbd2287f65fc98ac9f4ec5f80b9ae6f6b985bed73fb4a6' }],
    terms: [EIVE_TERMS],
    rows: [{ section: 'wild', order: 40, label: 'In Europe’s vegetation · indicator values, each on a scale of 0 to 10', form: 'figures', credit: '{EIVE 1.0}, Dengler et al. 2023 · where it is found in Europe’s vegetation, not what a plant needs' }],
    asked: { name: 'Indicator values · EIVE 1.0', covers: 'the values are shown only where Kew gives the plant as native in Europe' },
    notes: ['Shown only on a page Kew gives as native somewhere in Europe: for a plant introduced there the values say where an alien is found. They say where a plant is found in Europe’s vegetation, not what it needs. A plant EIVE holds under two names with different values shows neither. Each value rests on one or more of the indicator systems EIVE was made from; how many is not shown.']
  }
];

export const LIST_CARDS: readonly ListCard[] = [...CARDS_DATA1, ...LIST_CARDS_EFLORA, ...LIST_CARDS_UX4];
