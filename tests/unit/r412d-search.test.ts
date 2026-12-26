/**
 * Round 412 (docs/REVIEW-ROUND-412.md): everyday names two plants share. Names and counts are the live index's of
 * 26 December 2026.
 *
 * 1. "curry plant": Bergera koenigii's second name, 2,132, and Helichrysum italicum's headline, 293: neither leads alone.
 *    "japanese rose" heads two pages, less than twice apart: neither. The names where one is meant keep it.
 * 2. "air plant" is another genus's word too: its Tillandsias stand next to Kalanchoe pinnata, level with it; a genus whose
 *    plants are hardly grown beside the first ("butterfly pea") changes nothing.
 * 3. "pathos", read as "Pothos", leads with the houseplant as "pothos" does; a reading that left a word out, or a similar
 *    spelling of the names, still leads with none.
 * 4. A name of which only the genus was put right is not printed half corrected.
 *
 * On 92d3cb2f: 1 and 2 FAILED (the first led alone), 3 FAILED (no heading for a name read as another), 4 FAILED ("Showing
 * results for “Welwitschia mirablis”").
 */
import { it, expect } from 'vitest';
import { prepare, search, everydayLevel, type Searchable } from '$core/search';
import { everydayHeading, everydayLeads } from '$lib/browse/everyday';
import { searchedSentence } from '$lib/ui/ref/searched';

const s = (name: string, grown: number, common: string | undefined, commons: string[] = [], syn: string[] = []): Searchable => ({ name, photos: 1, ...(common ? { common } : {}), commons, grown, syn } as Searchable);
const ALL = [
  s('Bergera koenigii', 2132, 'Curryleaftree', ['Curry-plant', 'Indian bay']), s('Helichrysum italicum', 293, 'Curry-plant', ['Italian Strawflower']), s('Pluchea carolinensis', 62, 'Cure for all', ['Cattletongue', 'Sweet-scent', 'Wild tobacco', 'Shrubby fleabane', 'Bitter tobacco', 'Curry plant']),
  s('Rosa rugosa', 8349, 'Japanese rose'), s('Kerria japonica', 5274, 'Japanese rose'),
  s('Hypericum calycinum', 3568, 'Rose-of-Sharon'), s('Hibiscus syriacus', 28017, 'Syrian ketmia', ['Rose of Sharon']),
  s('Darmera peltata', 779, 'Indian rhubarb', ['Umbrella-plant']), s('Cyperus alternifolius', 3084, 'Umbrella sedge', ['Umbrella papyrus', 'Umbrella palm', 'Umbrella plant']),
  s('Pachira aquatica', 4098, 'Guiana-chestnut', ['Malabar chestnut', 'Provision tree', 'Money tree']), s('Pachira glabra', 1453, 'French-peanut', ['Luckytree', 'Moneytree']),
  s('Dracaena trifasciata', 28506, 'Snake plant'), s('Nassauvia serpens', 1, 'Snakeplant'),
  s('Beaucarnea recurvata', 4209, 'Bottle-palm', ['Ponytail', 'Ponytail palm']), s('Beaucarnea gracilis', 647, 'Ponytail Palm'),
  s('Kalanchoe pinnata', 2768, 'Cathedral bells', ['Air plant', 'Life plant']), s('Tillandsia stricta', 106, 'Upright air plant'), s('Tillandsia tectorum', 32, 'Fuzzy air plant'), s('Tillandsia fasciculata', 172, 'Giant Airplant', ['Cardinal Air Plant']),
  s('Clitoria ternatea', 2788, 'Asian pigeonwings', ['Blue pea', 'Butterfly pea']), s('Centrosema molle', 10, 'Soft butterfly pea'), s('Centrosema arenicola', 4, 'Pineland butterfly pea'), s('Centrosema sagittatum', 3, 'Arrowleaf butterfly pea'),
  s('Epipremnum aureum', 25705, "Devil's ivy", ['Golden pothos'], ['Pothos aureus']), s('Pothos chinensis', 20, 'Chinese Pothos')
];
const P = prepare(ALL);
const level = (q: string) => everydayLevel(q, search(P, q, 6)).map((h) => h.name);

it('r412d 1: equals where the counts are small or close, one where one is meant', () => {
  expect(level('curry plant')).toEqual(['Bergera koenigii', 'Helichrysum italicum']);
  expect(level('japanese rose')).toEqual(['Rosa rugosa', 'Kerria japonica']);
  for (const [q, name] of [['rose of sharon', 'Hibiscus syriacus'], ['umbrella plant', 'Cyperus alternifolius'], ['money tree', 'Pachira aquatica'], ['snake plant', 'Dracaena trifasciata'], ['snakeplant', 'Dracaena trifasciata'], ['ponytail palm', 'Beaucarnea recurvata']]) {
    expect(level(q), q).toEqual([]);
    expect(search(P, q, 6)[0].name, q).toBe(name);
  }
});
it('r412d 2: a genus\'s word beside a species\' name', () => {
  expect(level('air plant')).toEqual(['Kalanchoe pinnata', 'Tillandsia fasciculata', 'Tillandsia stricta', 'Tillandsia tectorum']);
  expect(everydayLeads('air plant', null, search(P, 'air plant', 6))).toHaveLength(4);
  expect(level('butterfly pea')).toEqual([]);
});
it('r412d 3: a name read as another leads as that other does', () => {
  const hits = search(P, 'Pothos', 6), read = { relaxed: { query: 'Pothos' } };
  expect(hits[0].name).toBe('Epipremnum aureum');
  expect(everydayHeading('pathos', read, hits)).toBe('Everyday name “Pothos”');
  expect(everydayLeads('pathos', read, hits).map((h) => h.name)).toEqual(['Epipremnum aureum']);
  expect(everydayHeading('pathos', { ...read, near: true }, hits)).toBeNull();
  expect(everydayHeading('pothos N.Joe', { relaxed: { query: 'pothos', left: 'N.Joe' } }, hits)).toBeNull();
});
it('r412d 4: the name found, never the half-corrected one', () => {
  const a = { relaxed: { query: 'Welwitschia mirablis' }, near: true }, w = s('Welwitschia mirabilis', 260, 'Tree tumbo');
  expect(searchedSentence('Welwitscha mirablis', a, [w])).toBe('Nothing matched “Welwitscha mirablis” as written. The nearest spelling is Welwitschia mirabilis.');
  expect(searchedSentence('Welwitscha mirablis', a, [w, w])).toBe('Nothing matched “Welwitscha mirablis” as written. These are similar spellings, Welwitschia mirabilis first.');
});
