/**
 * Round 301b (the reviewer's reply 29, d): the places a map was compiled for, named on /about/data under its row, so a
 * page's "not asked: its places lie outside the map’s cover, …" points to a list a reader can check.
 *
 * Source 19: the 96 TDWG level-3 regions of scripts/ground/ultramafic-cover.txt (the coordinator's rulings of 17
 * December), each with the source map its README names for it; r301b 15 holds the two in step. Source 18: the regions
 * that hold a mapped unit of EGDI's map, our reading of it (its record names no countries but Turkey), from
 * scripts/dev/r301-egdi-cover.ts.
 */
import { regionOf } from '../browse/tdwg';
import type { ListTerms } from './lists';

export const ULTRAMAFIC_COVER: ReadonlyArray<readonly [string, string]> = [
  ['ABT', '[8] Canada, National Soil Database'],
  ['BRC', '[8] Canada, National Soil Database'],
  ['LAB', '[8] Canada, National Soil Database'],
  ['MAN', '[8] Canada, National Soil Database'],
  ['NBR', '[8] Canada, National Soil Database'],
  ['NFL', '[8] Canada, National Soil Database'],
  ['NSC', '[8] Canada, National Soil Database'],
  ['NUN', '[8] Canada, National Soil Database'],
  ['NWT', '[8] Canada, National Soil Database'],
  ['ONT', '[8] Canada, National Soil Database'],
  ['PEI', '[8] Canada, National Soil Database'],
  ['QUE', '[8] Canada, National Soil Database'],
  ['SAS', '[8] Canada, National Soil Database'],
  ['YUK', '[8] Canada, National Soil Database'],
  ['ALA', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['ARI', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['ARK', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['CAL', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['COL', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['CNT', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['DEL', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['FLA', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['GEO', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['IDA', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['ILL', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['INI', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['IOW', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['KAN', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['KTY', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['LOU', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['MAI', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['MAS', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['MIC', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['MIN', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['MNT', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['MRY', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['MSI', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['MSO', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['NCA', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['NDA', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['NEB', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['NEV', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['NWH', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['NWJ', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['NWM', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['NWY', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['OHI', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['OKL', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['ORE', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['PEN', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['RHO', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['SCA', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['SDA', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['TEN', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['TEX', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['UTA', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['VER', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['VRG', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['WAS', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['WDC', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['WIS', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['WVA', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['WYO', '[9] the conterminous United States, STATSGO2 CONUS'],
  ['MXC', '[10] Mexico, Servicio Geologico Mexicano 1:250,000'],
  ['MXE', '[10] Mexico, Servicio Geologico Mexicano 1:250,000'],
  ['MXG', '[10] Mexico, Servicio Geologico Mexicano 1:250,000'],
  ['MXN', '[10] Mexico, Servicio Geologico Mexicano 1:250,000'],
  ['MXS', '[10] Mexico, Servicio Geologico Mexicano 1:250,000'],
  ['MXT', '[10] Mexico, Servicio Geologico Mexicano 1:250,000'],
  ['GUA', '[1] Guatemala, Instituto Geografico Nacional'],
  ['PUE', '[2] Puerto Rico, USGS (Bawiec 1998)'],
  ['COS', '[3] Costa Rica, USGS 1:500,000 (Schruben 1997)'],
  ['DOM', '[4] the Dominican Republic, 1:250,000 (Mollat et al. 2004)'],
  ['CUB', '[7] Cuba, 1:100,000 (Garea et al. 2003)'],
  ['AGE', '[5] South America, CGMW 1:5,000,000'],
  ['AGS', '[5] South America, CGMW 1:5,000,000'],
  ['AGW', '[5] South America, CGMW 1:5,000,000'],
  ['BOL', '[5] South America, CGMW 1:5,000,000'],
  ['BZC', '[5] South America, CGMW 1:5,000,000'],
  ['BZE', '[5] South America, CGMW 1:5,000,000'],
  ['BZN', '[5] South America, CGMW 1:5,000,000'],
  ['BZL', '[5] South America, CGMW 1:5,000,000'],
  ['BZS', '[5] South America, CGMW 1:5,000,000'],
  ['CLC', '[5] South America, CGMW 1:5,000,000'],
  ['CLM', '[5] South America, CGMW 1:5,000,000'],
  ['CLN', '[5] South America, CGMW 1:5,000,000'],
  ['CLS', '[5] South America, CGMW 1:5,000,000'],
  ['ECU', '[5] South America, CGMW 1:5,000,000'],
  ['FRG', '[5] South America, CGMW 1:5,000,000'],
  ['GUY', '[5] South America, CGMW 1:5,000,000'],
  ['PAR', '[5] South America, CGMW 1:5,000,000'],
  ['PER', '[5] South America, CGMW 1:5,000,000'],
  ['SUR', '[5] South America, CGMW 1:5,000,000'],
  ['URU', '[5] South America, CGMW 1:5,000,000'],
  ['VNA', '[5] South America, CGMW 1:5,000,000'],
  ['VEN', '[6] Venezuela (Garrity and Hackley 2006), else [5] South America, CGMW 1:5,000,000']
];

/** The TDWG level-3 regions holding a mapped unit of EGDI's map, by code (scripts/ground/egdi-cover.txt's "held"). */
export const EGDI_COVER: readonly string[] = [
  'AUT', 'AZO', 'BAL', 'BGM', 'CNY', 'COR', 'CZE', 'DEN', 'EAI', 'FIN', 'FRA', 'GER', 'GRB', 'GRC', 'HUN', 'IRE', 'ITA', 'KRI', 'MDR', 'NET', 'NOR', 'POL', 'POR', 'SAR', 'SIC', 'SPA', 'SWE'
];

const region = (code: string) => regionOf(code);
/** The TDWG continent (level 1) a level-3 region lies in. */
export function continentOf(code: string): string | undefined {
  let r = region(code);
  while (r && r.up) r = region(r.up);
  return r?.code;
}
const continentName = (code: string) => region(continentOf(code) ?? '')?.label ?? '?';
const byName = (rows: Array<readonly [string, string]>) => rows.sort((a, b) => a[0].localeCompare(b[0], 'en'));

/**
 * Reply 31, rules 1 to 5: each list says the source states no such list, how this site made it, and the day read; the
 * EGDI list marks each region outside Europe (TDWG's continent 1) with its continent.
 */
export const EGDI_TERMS: ListTerms = {
  title: `The ${EGDI_COVER.length} regions inside the map’s cover. The source does not state its cover as a list: this site read EGDI’s map at points 0.1° apart inside each TDWG level-3 region’s shape and lists the regions with half or more of their points on a mapped unit (read 18 December 2026). Each place is read against the map itself, not against this list: a place in a listed region can lie in a gap of the map, and a place in another region can lie on a mapped unit.`,
  head: ['Region', 'In Europe?'],
  rows: byName(EGDI_COVER.map((c) => [region(c)?.label ?? c, continentOf(c) === '1' ? 'in Europe' : `outside Europe (${continentName(c)})`] as const)),
  closed: true,
  // Reply 34, change 2: the regions under half covered, each with its share as read (scripts/ground/egdi-cover.txt's
  // "partly", r301b 15), then the Turkey sentence. YUG by Kew's name since round 313 (it was "Yugoslavia").
  after: [
    'Partly covered, under half of the region: NW. Balkan Pen. (7.9%), Switzerland (1.9%), Bulgaria (0.3%), Belarus (0.1%), the Baltic States (0.1%), Romania (0.1%), North European Russia (under 0.1%), Ukraine (under 0.1%).',
    'The source’s record names Turkey; version 2 as downloaded holds no unit there.'
  ]
};

/** The regions EGDI's map covers under half of, by code, in the order the data page says them. */
export const EGDI_PARTLY: readonly string[] = ['YUG', 'SWI', 'BUL', 'BLR', 'BLT', 'ROM', 'RUN', 'UKR'];
export const ULTRAMAFIC_TERMS: ListTerms = {
  title: `The ${ULTRAMAFIC_COVER.length} regions of the Americas inside the map’s cover. The source names its ten source maps, not regions: this site placed the land each source map covers in TDWG level-3 regions, named beside each (read 17 December 2026).`,
  head: ['Region', 'Source map'],
  rows: byName(ULTRAMAFIC_COVER.map(([c, m]) => [region(c)?.label ?? c, m] as const)),
  closed: true
};
