/**
 * Round 297 (DATA-1's wave 1 and the lists of wave 2): the list sources' fixed tables. A source that writes a code, or
 * a term in another language, is said on a page by one of these and by nothing else: the build's readers
 * (scripts/lists/descriptions.ts) word a fact by them, and /about/data prints them under the sources' rows from the
 * same cards (`list-cards.ts`), so the page that explains a word and the row that uses it cannot differ (rule 5). A
 * code or term with no entry here is never guessed at (rule 3): the reader says what it does with one.
 *
 * Read by the build and by the servers of the species page and the data page; no page's script holds them.
 */
import type { ListTerms } from './lists';

const terms = (title: string, head: readonly [string, string], o: Readonly<Record<string, string>>, more: ReadonlyArray<readonly [string, string]> = []): ListTerms => ({ title, head, rows: [...Object.entries(o).map(([k, v]) => [k, v] as const), ...more] });

// ---- 4. Howard et al. 2019 ------------------------------------------------------------------------------------------

/**
 * The file's column `geophyte_type` is a number with no legend in the file, and the dataset carries no README (the owner
 * opened its Dryad page on 17 December 2026: five files, none a README). The key is the sentence in the dataset's own
 * "Usage notes" on Dryad, under "Mean values of climate data": "character coding (bulb = 0, corm = 1, rhizome = 2,
 * tuber = 3, non-geophyte = 4)" (read 17 December 2026). Twelve plants whose organ is not in doubt read so in the file
 * (tulip, daffodil and onion 0; crocus, gladiolus and taro 1; ginger and bearded iris 2; lords-and-ladies and the
 * greater yam 3; annual meadow grass 4).
 */
export const ORGAN: Readonly<Record<string, string>> = { '0': 'bulb', '1': 'corm', '2': 'rhizome', '3': 'tuber', '4': 'non-geophyte' };
/** The source's word for a monocot with none of the four: the card draws no row for it. */
export const ORGAN_QUIET = 'non-geophyte';
export const ORGAN_KEY = 'The dataset carries no README. The codes are as its usage notes on Dryad give them, under "Mean values of climate data": "character coding (bulb = 0, corm = 1, rhizome = 2, tuber = 3, non-geophyte = 4)" (read 17 December 2026).';

// ---- 6. Taseski et al. 2019 -----------------------------------------------------------------------------------------

/** The `support` codes, as the repository's README gives them. */
export const SUPPORT: Readonly<Record<string, string>> = { F: 'free-standing', C: 'climber', E: 'epiphyte', P: 'parasite', M: 'mycoheterotroph', A: 'aquatic', H: 'hemiepiphyte' };
/** The source's word for every tree, shrub and herb that is none of the others: the card draws no row for it. */
export const SUPPORT_QUIET = 'free-standing';

// ---- 7. Flora e Funga do Brasil -------------------------------------------------------------------------------------

/**
 * The list's substrate terms (its field "habitat") in English, as the reviewer's reply 11 settled them (17 December
 * 2026): the nine the list gives for the species the site holds. The list has more, for mosses, fungi and algae; a
 * page with one of those is not worded and is seen in the build's count before a word is chosen for it.
 */
export const BR_SUBSTRATE: Readonly<Record<string, string>> = {
  'Terrícola': 'terrestrial', 'Rupícola': 'on rock', 'Epífita': 'as an epiphyte', 'Hemiepífita': 'as a hemiepiphyte', 'Aquática': 'in water',
  'Parasita': 'as a parasite', 'Hemiparasita': 'as a hemiparasite', 'Saprófita': 'as a saprophyte', 'Desconhecido': 'not known'
};
/** The list's own word for a substrate it does not know: never drawn. */
export const BR_NOT_KNOWN = 'not known';
/** The list's vegetation types in English, by the same reply; a type with no entry keeps the list's own name, which is a name. */
export const BR_VEGETATION: Readonly<Record<string, string>> = {
  'Área Antrópica': 'human-altered areas', 'Caatinga (stricto sensu)': 'Caatinga', 'Campinarana': 'Campinarana', 'Campo de Altitude': 'high-altitude grassland',
  'Campo de Várzea': 'floodplain grassland', 'Campo Limpo': 'open grassland (campo limpo)', 'Campo Rupestre': 'campo rupestre', 'Campo rupestre': 'campo rupestre', 'Carrasco': 'Carrasco',
  'Cerrado (lato sensu)': 'Cerrado', 'Floresta Ciliar ou Galeria': 'riverside or gallery forest', 'Floresta de Igapó': 'igapó forest', 'Floresta de Terra Firme': 'terra firme forest',
  'Floresta de Várzea': 'várzea forest', 'Floresta Estacional Decidual': 'seasonal deciduous forest', 'Floresta Estacional Perenifólia': 'seasonal evergreen forest',
  'Floresta Estacional Semidecidual': 'seasonal semideciduous forest', 'Floresta Ombrófila (= Floresta Pluvial)': 'rain forest', 'Floresta Ombrófila Mista': 'mixed rain forest (with Araucaria)',
  'Manguezal': 'mangrove', 'Palmeiral': 'palm grove', 'Restinga': 'Restinga', 'Savana Amazônica': 'Amazonian savanna', 'Vegetação Aquática': 'aquatic vegetation',
  'Vegetação Sobre Afloramentos Rochosos': 'vegetation on rock outcrops'
};

// ---- 8. Rosbakh et al. 2023 -----------------------------------------------------------------------------------------

/**
 * The file's four codes in words (the reviewer's reply 11), held against the paper's Materials and Methods, read on 17
 * December 2026 in the copy the University of Pisa's repository holds (Rosbakh et al. 2023, New Phytologist 240:
 * 555-564, doi:10.1111/nph.19173, pages 556 and 557). The paper classifies seeds as nondormant (ND) or by five classes
 * of dormancy, after Baskin & Baskin (2021): physiological (PD), morphological (MD), morphophysiological (MPD), physical
 * (PY) and combinational (PY + PD); and it says that it grouped MD with MPD, and PY with PY + PD, and analysed each
 * pair together under one code, M(P)D and PY(PD). So each of the two joined codes says either of two classes, and the
 * words say so.
 */
export const DORMANCY: Readonly<Record<string, string>> = {
  ND: 'non-dormant',
  PD: 'physiological',
  'PY(PD)': 'physical, alone or with physiological',
  'M(P)D': 'morphological or morphophysiological'
};
export const DORMANCY_KEY = 'The classes are the paper\'s (Rosbakh et al. 2023, New Phytologist 240: 555-564, after Baskin & Baskin 2021). It joins two pairs of classes, each under one code: M(P)D is morphological or morphophysiological dormancy, PY(PD) physical dormancy alone or with physiological dormancy.';

// ---- 9. GRIN Taxonomy: economic uses --------------------------------------------------------------------------------

/** GRIN's classes of use the row names, in GRIN's own words (the row writes them in lower case). A class in no list here is not worded. */
export const GRIN_USES: readonly string[] = ['Environmental', 'Medicines', 'Materials', 'Human food', 'Animal food', 'Food additives', 'Fuels', 'Bee plants', 'Social', 'Genetic resources', 'Invertebrate food'];
/** The class the climate's caution is about (food-note.ts). */
export const GRIN_FOOD = 'Human food';
/**
 * GRIN's two poison classes: what a plant is recorded as poisonous to ("Vertebrate poisons: mammals"), a hazard and no
 * use. The site states no toxicity from this source (the coordinator's ruling of 17 December 2026), and on a page where
 * GRIN holds either class no use is shown at all (the reviewer's reply 11, call 1): "medicines (folklore)" with GRIN's
 * own record of poison taken away would mislead more than showing neither.
 */
export const GRIN_POISON: readonly string[] = ['Vertebrate poisons', 'Non-vertebrate poisons'];
/** GRIN's classes that are no uses: the row leaves them out and shows the rest. */
export const GRIN_LEFT_OUT: Readonly<Record<string, string>> = {
  'CITES Appendix I': 'left out: a listing, not a use (the site reads CITES from the Appendices)',
  'CITES Appendix II': 'left out: a listing, not a use (the site reads CITES from the Appendices)',
  'Center for Plant Conservation listed': 'left out: a listing, not a use',
  'Weed': 'left out: not a use',
  'Harmful organism host': 'left out: not a use'
};
/** The one use that alone draws no line (reply 11): it tells a grower nothing. Where other uses stand it stays in the list. */
export const GRIN_ALONE_NOT_SHOWN = 'Environmental: ornamental';
/** Round 298: what the row of GRIN's common names lists, for /about/data. */
export const GRIN_NAMES_NOTE = 'The row of common names lists the English names GRIN gives the plant, as GRIN writes them and in its order: five at most (fewer where the names are long), then how many more it holds in English and how many in other languages. A name kept out of the search (the two lists above) is not listed or counted.';
export const GRIN_NOTE = 'On a page where GRIN records a plant as poisonous to animals of any kind, none of its recorded uses is shown: the site states no toxicity from this source, and the uses without that record would mislead. A page whose only recorded use is "environmental (ornamental)" shows no line either.';
/** Round 446: how a page the second species list took by GRIN's use of a synonym reads it (scripts/lists/loader.ts, `listed`). */
export const GRIN_LISTED_NOTE = 'A few plants came onto this site because GRIN records people growing or eating them. Where GRIN records that use only under a name Kew counts as part of the plant, the page shows the use and says which name it is of.';

// ---- 12. EIVE 1.0 ---------------------------------------------------------------------------------------------------

/** EIVE's five dimensions: the file's column, the word the row says, and what a higher value means (Dengler et al. 2023; the file's Readme sheet). */
export const EIVE_DIMS: ReadonlyArray<readonly [column: string, label: string, higher: string]> = [
  ['EIVEres-M', 'moisture', 'wetter ground'], ['EIVEres-N', 'nitrogen', 'more fertile ground'], ['EIVEres-R', 'soil reaction', 'more alkaline ground'],
  ['EIVEres-L', 'light', 'more open sites'], ['EIVEres-T', 'temperature', 'warmer sites']
];

// ---- The tables as /about/data prints them --------------------------------------------------------------------------

export const ORGAN_TERMS: ListTerms = terms('The storage organ codes of Howard et al. 2019', ['The file\'s code', 'What the row says'], ORGAN, []);
export const SUPPORT_TERMS: ListTerms = terms('The growth form codes of Taseski et al. 2019', ['The file\'s code', 'What the row says'], SUPPORT);
export const BR_SUBSTRATE_TERMS: ListTerms = terms('Flora e Funga do Brasil: substrate', ['The list\'s term', 'What the row says'], BR_SUBSTRATE);
export const BR_VEGETATION_TERMS: ListTerms = terms('Flora e Funga do Brasil: vegetation', ['The list\'s term', 'What the row says'], BR_VEGETATION);
export const DORMANCY_TERMS: ListTerms = terms('The seed dormancy codes of Rosbakh et al. 2023', ['The file\'s code', 'What the row says'], DORMANCY);
export const GRIN_TERMS: ListTerms = { title: 'GRIN Taxonomy\'s classes of use', head: ['GRIN\'s class', 'On the row'], rows: [...GRIN_USES.map((c) => [c, `named, as "${c.toLowerCase()}"`] as const), ...GRIN_POISON.map((c) => [c, 'never named; a page with it shows no use at all'] as const), ...Object.entries(GRIN_LEFT_OUT)] };
export const EIVE_TERMS: ListTerms = { title: 'EIVE\'s indicator values, each on a scale of 0 to 10', head: ['The value', 'A higher value means'], rows: EIVE_DIMS.map(([, label, higher]) => [label, higher] as const) };

// ---- 10. GloNAF 2.02: the regions that are no area of Kew's ---------------------------------------------------------

/** The words of a GloNAF row that counts by continent ("65 areas: Northern America 31, ..."), as a pattern: such a row has its own credit. */
export const GLONAF_BY_CONTINENT = '^\\d+ areas: ';
/**
 * GloNAF's regions that are whole countries and carry no code of a Kew area (glonaf_region.csv of version 2.02, read 17
 * December 2026): GloNAF's code, the country's ISO 3166 code, the site's own name of it (src/lib/browse/tdwg-levels.json,
 * Unicode CLDR's English; r297a holds the two to one) and the continent of Kew's it is counted in on a row that counts
 * by continent: the continent of the Kew area that holds the country's capital, so Russia is counted in Europe, Türkiye
 * and Yemen in Asia-Temperate, Spain and Portugal in Europe. A fixed table: a region whose code is not here, and none
 * of whose parents' is, is no whole country on a row (GLONAF_STRETCH names the sixteen regions that are GloNAF's own).
 */
export const GLONAF_COUNTRY: ReadonlyArray<readonly [code: string, iso: string, name: string, continent: string]> = [
  ['ARG', 'AR', 'Argentina', 'Southern America'], ['AUS', 'AU', 'Australia', 'Australasia'], ['AZE', 'AZ', 'Azerbaijan', 'Asia-Temperate'], ['BRA', 'BR', 'Brazil', 'Southern America'],
  ['CAN', 'CA', 'Canada', 'Northern America'], ['CHL', 'CL', 'Chile', 'Southern America'], ['CHN', 'CN', 'China', 'Asia-Temperate'], ['COK', 'CK', 'Cook Islands', 'Pacific'],
  ['ECU.ALL', 'EC', 'Ecuador', 'Southern America'], ['ESP', 'ES', 'Spain', 'Europe'], ['FRA', 'FR', 'France', 'Europe'], ['GBR', 'GB', 'United Kingdom', 'Europe'],
  ['IDN', 'ID', 'Indonesia', 'Asia-Tropical'], ['IND', 'IN', 'India', 'Asia-Tropical'], ['ITA', 'IT', 'Italy', 'Europe'], ['JPN', 'JP', 'Japan', 'Asia-Temperate'],
  ['KIR', 'KI', 'Kiribati', 'Pacific'], ['MEX', 'MX', 'Mexico', 'Northern America'], ['MYS', 'MY', 'Malaysia', 'Asia-Tropical'], ['NZL', 'NZ', 'New Zealand', 'Australasia'],
  ['PNG', 'PG', 'Papua New Guinea', 'Asia-Tropical'], ['PRT', 'PT', 'Portugal', 'Europe'], ['PYF', 'PF', 'French Polynesia', 'Pacific'], ['RUS', 'RU', 'Russia', 'Europe'],
  ['STP', 'ST', 'São Tomé & Príncipe', 'Africa'], ['TUR', 'TR', 'Türkiye', 'Asia-Temperate'], ['USA', 'US', 'United States', 'Northern America'], ['YEM', 'YE', 'Yemen', 'Asia-Temperate'],
  ['ZAF', 'ZA', 'South Africa', 'Africa']
];
/**
 * GloNAF's regions that are neither an area of Kew's nor a whole country, and hold a plant of the reference (the same
 * file, the same day): GloNAF's code, its own name of the region, and the continent of Kew's that the region lies in.
 * A short row names such a region after Kew's areas, in GloNAF's words (the reviewer's reply 18); a long row counts
 * it in its continent. No page of the site is of it. The fourth part, where there is one, is the name as a row
 * says it: GloNAF's without the bracket that lists what the region holds (the reply's own example, "Virgin Islands");
 * and, round 348 (the DATA-1 session's open flag of 18 December), with no comma, since a short row parts its names by
 * commas and "Okhota, Russia" would read as two places: GloNAF's ", Russia" in brackets, and "Russian Far East,
 * temperate part, Russia" as "Russian Far East (temperate part)". The table on /about/data prints GloNAF's own words.
 */
export const GLONAF_STRETCH: ReadonlyArray<readonly [code: string, label: string, continent: string, said?: string]> = [
  ['ANT', 'Netherlands Antilles', 'Southern America'], ['BOR', 'Borneo', 'Asia-Tropical'], ['CHN.THK', 'China incl. Taiwan and Hong Kong', 'Asia-Temperate'],
  ['COM.ARC.MAY', 'Comoros Archipelago incl. Mayotte', 'Africa'], ['FRA.SAI', 'French Subantarctic Islands (Crozet, Kerguelen, St. Paul and Amsterdam)', 'Antarctic', 'French Subantarctic Islands'],
  ['FRA.SI', 'Scattered Islands', 'Africa'], ['KOR.PEN', 'Korea Peninsula', 'Asia-Temperate'], ['NAY', 'North Alaska - Yukon Territory', 'Northern America'], ['NGU', 'New Guinea', 'Asia-Tropical'],
  ['RUS.RFE.AN', 'Anyui, Russia', 'Asia-Temperate', 'Anyui (Russia)'], ['RUS.RFE.AP', 'Anadyr-Penzhina, Russia', 'Asia-Temperate', 'Anadyr-Penzhina (Russia)'], ['RUS.RFE.KR', 'Koryakia, Russia', 'Asia-Temperate', 'Koryakia (Russia)'],
  ['RUS.RFE.OK', 'Okhota, Russia', 'Asia-Temperate', 'Okhota (Russia)'], ['RUS.RFE.TEM', 'Russian Far East, temperate part, Russia', 'Asia-Temperate', 'Russian Far East (temperate part)'], ['STM', 'St. Martin (island)', 'Southern America'],
  ['VGI', 'Virgin Islands (including British and US Virgin Islands)', 'Southern America', 'Virgin Islands']
];
export const GLONAF_COUNTRY_TERMS: ListTerms = { title: 'GloNAF: a country listed as a whole', head: ['The country', 'Counted in Kew\'s continent'], rows: GLONAF_COUNTRY.map(([, , name, continent]) => [name, continent] as const) };
export const GLONAF_STRETCH_TERMS: ListTerms = { title: 'GloNAF: regions that are no area of Kew\'s and no whole country, named in GloNAF\'s words where a row names its areas', head: ['GloNAF\'s region', 'Counted in Kew\'s continent'], rows: GLONAF_STRETCH.map(([, label, continent]) => [label, continent] as const) };
