/**
 * Compare's three pairs (round 273; UX-5 5.3): an empty /compare offers "Or start with a pair", each two species and the
 * one figure that sets them apart. The figures are read from each species' own page as it is now, never written here.
 *
 * The first is the front page's pair (UX-5 §3; since round 415 Rhipsalis baccifera and Opuntia basilaris, a fixed choice like the
 * featured species). The other two were picked by one rule, stated on /about/how#compare-pairs and in
 * docs/REVIEW-ROUND-273.md: of the species with a habitat climate, photographed eight times or more and recorded in
 * cultivation at least 100 times (the index's `grown`), two of one genus; the second pair the two whose coldest night on
 * record differs most, the third, sharing no species with the others, the two whose rain in a year differs most by ratio.
 * Round 396: and each in a weather cell that is all land (`climate.landFraction` 1, the true share since round 391), since the sea keeps a cell's
 * nights warm. The Canary pine stood in the second pair from a cell stored as 64% land. Read from the index of
 * 23 December 2026 (73,372 pages): Pinus caribaea and Pinus sibirica (9.4 °C beside −50.8 °C), Calliandra californica
 * and Calliandra trinervia (147 mm beside 3,053 mm). Each pair names its figure (`by`): the rule's figure.
 */
import { rain, rainSay, temp, type Units } from '$core/units';
import { READS_HIGH } from '$core/rain-note';

export type PairBy = 'rain' | 'low';
export const COMPARE_PAIRS: ReadonlyArray<{ a: string; b: string; group: string; by: PairBy }> = [
  { a: 'rhipsalis-baccifera', b: 'opuntia-basilaris', group: 'Two cacti', by: 'rain' },
  { a: 'pinus-caribaea', b: 'pinus-sibirica', group: 'Two pines', by: 'low' },
  { a: 'calliandra-californica', b: 'calliandra-trinervia', group: 'Two calliandras', by: 'rain' }
];

/** One species of a pair as its page gives it: its name and the pair's figure (rain a year, mm; or the record low, °C). */
export type PairSide = { slug: string; name: string; v: number; /** Round 414: weather stations show that rain far too high. */ high?: true };
export type PairShown = { group: string; by: PairBy; a: PairSide; b: PairSide };

/** The pair's link: "/compare?s=a,b", as the front page's "Compare these two →" and a shared link give it. */
export const pairHref = (p: Pick<PairShown, 'a' | 'b'>) => `/compare?s=${p.a.slug},${p.b.slug}`;

/** "Two cacti: 650 mm of rain a year beside 50 mm"; "Two pines: the coldest night on record 11.4 °C beside −51.0 °C". */
export function pairLine(p: PairShown, u: Units): string {
  return p.by === 'rain'
    ? `${p.group}: ${rainSay(p.a.v, u)} of rain a year${p.a.high ? ` (${READS_HIGH})` : ''} beside ${rain(p.b.v, u)}${p.b.high ? ` (${READS_HIGH})` : ''}`
    : `${p.group}: the coldest night on record ${temp(p.a.v, u, 1)} beside ${temp(p.b.v, u, 1)}`;
}
