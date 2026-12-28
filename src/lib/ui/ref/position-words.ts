/**
 * Round 361 (stage 3 of the first-visit rework): the bar under each of the six figures, in words. A bar says a number and
 * never an adjective of its own: "Wetter than 82 in 100 species with a habitat climate here." The count is rounded down and
 * stops at 99 (`$dossier/positions`), it names the figure it ranks where the card shows more than one, and it gives its own
 * count of species, since fewer have a zone than have a climate. A place is a count of places, never a judgement of the
 * plant.
 *
 * Round 404: a climate read from fewer than 12 records is neither ranked nor counted (`least` in the table), so the words
 * give the count of those that are. A table made before the round has no `least` and counted them: its words are as they were. The words
 * are made by the page's server (`saidPlaces`), so the page's script carries none of them.
 */
export type Place = { at: number; n: number };
export type Places = { climates: number; /** The fewest records a counted climate rests on; absent in a table that counted every one. */ least?: number; of: Partial<Record<'cold' | 'heat' | 'rain' | 'light' | 'air' | 'ground', Place>> };
type K = keyof Places['of'];

const n = (x: number) => x.toLocaleString('en-GB');
const those = (least?: number) => (least ? `species with a habitat climate from ${least} or more wild spots` : 'species with a habitat climate here');
const MORE: Record<Exclude<K, 'cold'>, string> = { heat: 'Hotter', rain: 'Wetter', light: 'Brighter', air: 'More humid', ground: 'Higher' };
/** What is ranked, said where the card's own words do not say it alone. */
const BY: Partial<Record<K, string>> = { light: ', by its yearly average', air: ', by its yearly average' };

/** Round 425 (the reviewer's reply 128): the light ranked is the open sky's, over plants that grow in shade as over those that do not. */
const UNDER: Partial<Record<K, string>> = { light: ' under open sky' };
const FEWER: Record<K, string> = { cold: 'have colder coldest nights', heat: 'are cooler', rain: 'are drier', light: 'are dimmer', air: 'are less humid', ground: 'are lower' };

export function placeWords(k: K, p: Place, least?: number): string {
  // Round 405: the lowest hundredth said as the count is, of the species below it ("Wetter than fewer than 1 in 100").
  if (p.at < 1) return `Fewer than 1 in 100 ${k === 'cold' ? 'species with a habitat zone here' : those(least)} ${FEWER[k]}${UNDER[k] ?? ''}${BY[k] ? ', by their yearly average' : ''}. ${n(p.n)} species counted.`;
  const of = `${n(p.at)} in 100`;
  const counted = ` ${n(p.n)} species counted.`;
  if (k === 'cold') return `Its coldest nights are milder than ${of} species with a habitat zone here.${counted}`;
  return `${MORE[k]}${UNDER[k] ?? ''} than ${of} ${those(least)}${BY[k] ?? ''}.${counted}`;
}

/** The line under the six: what a bar is, and among how many species. */
export function barsLine(p: Places): string {
  const cold = p.of.cold, ground = p.of.ground;
  return `The bar under each figure shows where this plant’s habitat sits among the ${n(p.climates)} ${those(p.least)}${cold && cold.n !== p.climates ? `; for cold, the ${n(cold.n)} with a habitat zone` : ''}${ground && ground.n !== p.climates ? `; for height, the ${n(ground.n)} with one on record` : ''}.`;
}

/** In the line's place on a page whose climate rests on too few records for a rank (round 404). */
export const noBarsLine = (records: number, planted = false): string => `No bar under these figures: ${records} ${planted ? '' : 'wild '}spot${records === 1 ? ' is' : 's are'} too few to rank them among other species.`;

/** What the page draws: the line under the six, and each bar's place with its words. */
export type SaidPlaces = { line: string; of: Partial<Record<K, { at: number; words: string }>> };
/** `few`: the page's records where they are too few for a rank; null with neither a place nor that reason (nothing is drawn). */
export function saidPlaces(p: Places | null, few: number | null, planted = false): SaidPlaces | null {
  if (!p) return few == null ? null : { line: noBarsLine(few, planted), of: {} };
  return { line: barsLine(p), of: Object.fromEntries((Object.entries(p.of) as Array<[K, Place]>).map(([k, x]) => [k, { at: x.at, words: placeWords(k, x, p.least) }])) };
}
