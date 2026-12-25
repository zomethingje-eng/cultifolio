/**
 * Round 361 (stage 3 of the first-visit rework): the bar under each of the six figures, in words. A bar says a number and
 * never an adjective of its own: "Wetter than 82 in 100 species with a habitat climate here." The count is rounded down and
 * stops at 99 (`$dossier/positions`), it names the figure it ranks where the card shows more than one, and it gives its own
 * count of species, since fewer have a zone than have a climate. A place is a count of places, never a judgement of the
 * plant.
 */
export type Place = { at: number; n: number };
export type Places = { climates: number; of: Partial<Record<'cold' | 'heat' | 'rain' | 'light' | 'air' | 'ground', Place>> };
type K = keyof Places['of'];

const n = (x: number) => x.toLocaleString('en-GB');
const MORE: Record<Exclude<K, 'cold'>, string> = { heat: 'Hotter', rain: 'Wetter', light: 'Brighter', air: 'More humid', ground: 'Higher' };
/** What is ranked, said where the card's own words do not say it alone. */
const BY: Partial<Record<K, string>> = { light: ', by its yearly average', air: ', by its yearly average' };

const FEWER: Record<K, string> = { cold: 'have colder coldest nights', heat: 'are cooler', rain: 'are drier', light: 'are dimmer', air: 'are less humid', ground: 'are lower' };

export function placeWords(k: K, p: Place): string {
  // Round 405: the lowest hundredth said as the count is, of the species below it ("Wetter than fewer than 1 in 100").
  if (p.at < 1) return `Fewer than 1 in 100 species with a habitat ${k === 'cold' ? 'zone' : 'climate'} here ${FEWER[k]}${BY[k] ? ', by their yearly average' : ''}. ${n(p.n)} species counted.`;
  const of = `${n(p.at)} in 100`;
  const counted = ` ${n(p.n)} species counted.`;
  if (k === 'cold') return `Its coldest nights are milder than ${of} species with a habitat zone here.${counted}`;
  return `${MORE[k]} than ${of} species with a habitat climate here${BY[k] ?? ''}.${counted}`;
}

/** The line under the six: what a bar is, and among how many species. */
export function barsLine(p: Places): string {
  const cold = p.of.cold, ground = p.of.ground;
  return `The bar under each figure shows where this plant’s habitat sits among the ${n(p.climates)} species with a habitat climate here${cold && cold.n !== p.climates ? `; for cold, the ${n(cold.n)} with a habitat zone` : ''}${ground && ground.n !== p.climates ? `; for height, the ${n(ground.n)} with one on record` : ''}.`;
}
