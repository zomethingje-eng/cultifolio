/**
 * Round 405: of the species that share an everyday name typed whole, one grown far more often leads, though the name is not
 * the first on its page. Counts and names are the live index's of 25 December 2026.
 *
 * 1. "rose of sharon" is Hibiscus syriacus and "umbrella plant" Cyperus alternifolius.
 * 2. The count alone does not decide (it was tried on every shared name and made some worse): "almond" stays the almond,
 *    whose name is far down the beach almond's page; "old man cactus" and "japanese laurel" stay as they were.
 *
 * On a0e3518d, read from its code and not run there: 1 fails (Hypericum calycinum, Darmera peltata). 2 is a guard.
 */
import { it, expect } from 'vitest';
import { prepare, search, type Searchable } from '$core/search';

const s = (name: string, grown: number, common: string, commons: string[] = []): Searchable => ({ name, photos: 1, common, commons, grown });
const P = prepare([
  s('Hypericum calycinum', 3568, 'Rose-of-Sharon', ["Aaron's beard", "Creeping St. John's wort"]), s('Hibiscus syriacus', 28017, 'Syrian ketmia', ['Rose of Sharon', 'Shrub-althaea', 'Syrian hibiscus']),
  s('Darmera peltata', 779, 'Indian rhubarb', ['Umbrella-plant']), s('Cyperus alternifolius', 3084, 'Umbrella sedge', ['Umbrella papyrus', 'Umbrella palm', 'Umbrella plant', 'Umbrella grass']),
  s('Prunus amygdalus', 4245, 'Almond'), s('Terminalia catappa', 9371, 'Beach Almond', ['Tropical almond', 'Indian almond', 'Almond Tree', 'Alman Tree', 'Almond', 'Country-almond']),
  s('Cephalocereus senilis', 494, 'Old Man Cactus', ['Bunny cactus']), s('Oreocereus celsianus', 138, 'Old-man-of-the-Andes'),
  s('Aucuba japonica', 7429, 'Spotted-laurel', ['Japanese laurel']), s('Crassula ovata', 25270, 'Jade plant', ['Money tree', 'Japanese laurel'])
]);
const first = (q: string) => search(P, q)[0]?.name;

it('r405b 1: the plant most growers mean', () => {
  for (const q of ['rose of sharon', 'Rose-of-Sharon']) expect(first(q)).toBe('Hibiscus syriacus');
  expect(first('umbrella plant')).toBe('Cyperus alternifolius');
});
it('r405b 2: not by the count alone', () => {
  expect(first('almond')).toBe('Prunus amygdalus');
  expect(first('old man cactus')).toBe('Cephalocereus senilis');
  expect(first('japanese laurel')).toBe('Aucuba japonica');
});
