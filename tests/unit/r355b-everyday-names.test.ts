/**
 * Round 355 (Design's hand-off of 22 December 2026, stage 0): an everyday name typed whole finds the plant it means first.
 * The species below are the live index's of 21 December 2026, their names, older names and counts in cultivation as it
 * holds them (the names cut to those a test reads). Proves:
 *
 * 1. "pothos" is Epipremnum aureum, then the genus Pothos; "schefflera" and "croton" the same way.
 * 2. "christmas cactus" is Schlumbergera truncata, by the one rule for a longer name (`LONGER_NAME`).
 * 3. An everyday name several species hold goes first to the one most recorded in cultivation.
 * 4. How firmly a page holds the name counts (`NAME_PLACE`): a name far down its list, or a spelling it never shows,
 *    does not lift a much-grown plant over the one the name means; and a first that holds the name and is recorded as
 *    often is never set back.
 * 5. A longer name is one that ends with the words, after a space, and a genus's word needs the older name too.
 * 6. A scientific name typed keeps the order it had: a genus, a genus with a second word begun, a binomial, an older name.
 * 7. Each row's name is the one the words matched, never one that is searched and not shown.
 * 8. The heading is given for an everyday name alone, and says neither "sold" nor "grown".
 * 9. Enter opens a page only by one of its names whole or how its scientific name begins.
 *
 * On f5a70d6c: 1, 2 and 3 FAILED (Pothos chinensis, Schlumbergera kautskyi and Epipremnum pinnatum came first); 7, 8 and 9 had no code. 5, 6 and the rest of 4 are guards.
 */
import { describe, it, expect } from 'vitest';
import { prepare, search, everydayName, ledByEverydayName, namesTheHit, type Searchable } from '$core/search';
import { everydayHeading, everydayCount, everydayCountOf, onlyThatGenus, placeTyped, GENUS_OF_NAME } from '$lib/browse/everyday';

const s = (name: string, grown: number | undefined, common?: string, commons: string[] = [], o: Partial<Searchable> = {}): Searchable => ({ name, photos: 1, ...(common ? { common } : {}), commons, ...(grown === undefined ? {} : { grown }), ...o });
const LIST: Searchable[] = [
  s('Epipremnum aureum', 25705, "Devil's ivy", ['Money Plant', 'Pothos vine', 'Golden pothos', 'Ivy arum'], { syn: ['Pothos aureus'] }),
  s('Epipremnum pinnatum', 468, 'Centipede tongavine', ['Pothos', 'Golden pothos'], { syn: ['Pothos pinnatus'] }),
  s('Pothos chinensis', 20, 'Chinese Pothos'), s('Pothos scandens', 15), s('Pothos longipes', 4, 'Candle vine'),
  s('Scindapsus pictus', 824, 'Satin pothos', [], { syn: ['Pothos argenteus'] }),
  s('Heptapleurum arboricola', 22659, 'Hawaiian-elf', ['Miniature schefflera'], { syn: ['Schefflera arboricola'] }), s('Schefflera digitata', 87, 'Pate'),
  s('Codiaeum variegatum', 43019, 'Garden croton', [], { syn: ['Croton variegatus'] }), s('Croton alabamensis', 149, 'Alabama croton'),
  s('Schlumbergera truncata', 6802, 'False Christmas cactus', ['Thanksgiving cactus']), s('Schlumbergera kautskyi', 2, 'Christmas Cactus'), s('Schlumbergera opuntioides', 0, 'Christmas Cactus'), s('Cylindropuntia leptocaulis', 383, 'Tasajillo', ['Christmas cactus']),
  s('Rhipsalidopsis gaertneri', 512, 'Easter Cactus'), s('Echinopsis oxygona', 20864, 'Pink Easter-lily cactus'),
  s('Lunaria annua', 2069, 'Honesty', ['Silver dollar', 'Money plant']),
  s('Euphorbia milii', 40973, 'Christ plant', ['Crown-of-thorns']), s('Koeberlinia spinosa', 58, 'Allthorn', ['Crown of thorns']),
  s('Strelitzia reginae', 18332, 'Bird-of-paradise'), s('Erythrostemon gilliesii', 2699, 'Bird of paradise'), s('Strelitzia nicolai', 58950, 'Bird-of-paradise tree'), s('Simarouba glauca', 179, 'Bitterwood', ['Paradise-tree']),
  s('Opuntia ficus-indica', 7543, 'Indian-fig', ['Prickly pear']), s('Opuntia microdasys', 6911, "Angel's-wings", ['Bunny-ears prickly pear']), s('Opuntia monacantha', 135, 'Drooping prickly-pear', ['Prickly pear']),
  s('Dianthus barbatus', 9277, 'Sweet William'), s('Phlox paniculata', 11128, 'Garden phlox', ['Sweet William']),
  s('Beaucarnea recurvata', 4209, 'Bottle-palm', ['Ponytail palm']), s('Beaucarnea gracilis', 647, 'Mexican bottle palm', ['Ponytail Palm']),
  s('Aglaonema commutatum', 4329, 'Philippine evergreen', ['Chinese evergreen']), s('Aglaonema modestum', 191, 'Chinese evergreen'), s('Quercus myrsinifolia', 90178, 'Bamboo-leaf oak', ['Chinese evergreen oak']),
  s('Cosmos bipinnatus', 13282, 'Mexican Aster'), s('Aster indicus', 411, 'Indian aster'),
  s('Lonicera periclymenum', 1562, 'European honeysuckle', ['Honeysuckle']), s('Aquilegia canadensis', 4242, 'Red columbine', ['Honeysuckle']),
  s('Aloe vera', 40042, 'Aloe', ['Barbados aloe']), s('Aloe maculata', 6314, 'Broadleaf aloe'), s('Aloe macra', 13), s('Gonialoe variegata', 900, 'Partridge-breast aloe', [], { syn: ['Aloe variegata'] }),
  s('Colocasia esculenta', 4829, 'Taro', ['Dasheen'], { spellings: ['elephant-ear'] }), s('Philodendron giganteum', 216, 'Elephant Ear'),
  s('Philodendron hederaceum', 2856, 'Vilevine', ['Heart-leaf philodendron'], { spellings: ['heartleaf philodendron'] }), s('Philodendron cordatum', 20, 'Heart-leaf philodendron', [], { spellings: ['heartleaf philodendron'] }),
  s('Adonis vernalis', 223, 'Pheasant-eye'), s('Duranta erecta', 28197, 'Pigeonberry', ['a a', 'b b', 'c c', 'd d', 'e e', 'Adonis']),
  s('Aucuba japonica', 7429, 'Spotted-laurel', ['Japanese laurel']), s('Crassula ovata', 25270, 'Jade plant', ['Money tree', 'Japanese laurel']),
  s('Arisaema triphyllum', 797, 'Jack-in-the-pulpit'), s('Zantedeschia aethiopica', 13079, 'Calla lily', ['a a', 'b b', 'c c', 'd d', 'e e', 'f f', 'g g', 'Jack in the pulpit']),
  s('Sempervivum tectorum', 900, 'House-leek', ['Hens and chicks']), s('Chlorophytum comosum', 17428, 'Spider plant', [], { spellings: ['hens and chicks'] }),
  s('Dracaena trifasciata', 28506, 'Snake plant', [], { syn: ['Sansevieria trifasciata'] })
];
const P = prepare(LIST);
const found = (q: string) => search(P, q);
const order = (q: string) => found(q).map((x) => x.name);

describe('r355b: an everyday name typed whole', () => {
  it('1: the plant of another genus that is far more grown under the word, then the genus', () => {
    expect(order('pothos').slice(0, 4)).toEqual(['Epipremnum aureum', 'Pothos chinensis', 'Pothos scandens', 'Pothos longipes']);
    expect(order('schefflera').slice(0, 2)).toEqual(['Heptapleurum arboricola', 'Schefflera digitata']);
    expect(order('Croton').slice(0, 2)).toEqual(['Codiaeum variegatum', 'Croton alabamensis']);
  });
  it('2: a longer name that ends with the words, far more grown than the holders of the name', () => {
    // then the others that hold it, by the count each row shows, none last (Design's reply 1)
    expect(order('christmas cactus')).toEqual(['Schlumbergera truncata', 'Cylindropuntia leptocaulis', 'Schlumbergera kautskyi', 'Schlumbergera opuntioides']);
  });
  it('3: of several species with the name, the most recorded in cultivation', () => {
    expect(order('golden pothos')[0]).toBe('Epipremnum aureum');
    expect(order('crown of thorns')[0]).toBe('Euphorbia milii');
    expect(order('bird of paradise')[0]).toBe('Strelitzia reginae');
    expect(order('money plant')[0]).toBe('Epipremnum aureum');
    expect(order('chinese evergreen')[0]).toBe('Aglaonema commutatum');
    expect(order('snake plant')[0]).toBe('Dracaena trifasciata');
  });
  it('4: a page that holds the name more firmly keeps its place unless another is far more recorded', () => {
    expect(order('sweet william')[0]).toBe('Dianthus barbatus');
    expect(order('ponytail palm')[0]).toBe('Beaucarnea recurvata');
    expect(order('prickly pear')[0]).toBe('Opuntia ficus-indica'); // and not the longer name's, less recorded
    expect(order('honeysuckle')[0]).toBe('Lonicera periclymenum');
    expect(order('elephant ear')[0]).toBe('Philodendron giganteum'); // a spelling searched and never shown lifts nothing
    expect(order('japanese laurel')[0]).toBe('Aucuba japonica');
    expect(order('jack in the pulpit')[0]).toBe('Arisaema triphyllum');
    expect(order('heartleaf philodendron')[0]).toBe('Philodendron hederaceum'); // "Heart-leaf philodendron", closed up
    expect(order('adonis')[0]).toBe('Adonis vernalis'); // a genus's word, and a name far down another's list
    expect(order('hens and chicks')[0]).toBe('Sempervivum tectorum');
  });
  it('5: never a name that only holds the words, or ends with them inside a hyphened word', () => {
    expect(order('easter cactus')[0]).toBe('Rhipsalidopsis gaertneri');
    expect(order('paradise tree')[0]).toBe('Simarouba glauca');
    expect(order('aster')[0]).toBe('Aster indicus');
    expect(ledByEverydayName('cactus', found('cactus'))).toBe(false);
  });
  it('6: a scientific name typed keeps its order', () => {
    expect(order('aloe').slice(0, 3)).toEqual(['Aloe vera', 'Aloe maculata', 'Aloe macra']);
    expect(order('aloe ma').slice(0, 2)).toEqual(['Aloe maculata', 'Aloe macra']);
    expect(order('pothos chinensis')[0]).toBe('Pothos chinensis');
    expect(order('pothos c')[0]).toBe('Pothos chinensis');
    expect(order('Sansevieria trifasciata')[0]).toBe('Dracaena trifasciata');
    expect(order('Aloe variegata')[0]).toBe('Gonialoe variegata');
    for (const q of ['aloe', 'aloe vera', 'aloe ma', 'pothos chinensis', 'Sansevieria trifasciata', 'Aloe variegata', 'epipremnum']) expect(ledByEverydayName(q, found(q)), q).toBe(false);
  });
  it('7: the name a row shows is the one the words matched', () => {
    const at = (name: string) => LIST.find((x) => x.name === name)!;
    expect(everydayName('golden pothos', at('Epipremnum aureum'))).toBe('Golden pothos');
    expect(everydayName('pothos', at('Epipremnum aureum'))).toBe('Golden pothos');
    expect(everydayName('pothos', at('Epipremnum pinnatum'))).toBe('Pothos');
    expect(everydayName('christmas cactus', at('Schlumbergera truncata'))).toBe('False Christmas cactus');
    expect(everydayName('crown of thorns', at('Euphorbia milii'))).toBe('Crown-of-thorns');
    expect(everydayName('elephant ear', at('Colocasia esculenta'))).toBeNull(); // searched, never shown
    expect(everydayName('Aloe maculata', at('Aloe maculata'))).toBeNull();
  });
  it('9: Enter opens a page only by a name it holds', () => {
    const at = (name: string) => LIST.find((x) => x.name === name)!;
    for (const [q, n] of [['golden pothos', 'Epipremnum aureum'], ['crown of thorns', 'Euphorbia milii'], ['heartleaf philodendron', 'Philodendron hederaceum'], ['epipremnum au', 'Epipremnum aureum'], ['Snake Plant', 'Dracaena trifasciata']]) expect(namesTheHit(q, at(n)), q).toBe(true);
    for (const [q, n] of [['pothos', 'Epipremnum aureum'], ['christmas cactus', 'Schlumbergera truncata'], ['elephant ear', 'Colocasia esculenta'], ['', 'Aloe vera']]) expect(namesTheHit(q, at(n)), q).toBe(false);
  });
  it('8: the heading and the count say what they rest on', () => {
    const hits = found('pothos');
    expect(everydayHeading(' pothos', {}, hits)).toBe('Everyday name “pothos”');
    for (const a of [{ relaxed: { query: 'pothos', left: 'Phil.' } }, { near: true }, { narrow: true }]) expect(everydayHeading('pothos', a, hits)).toBeNull();
    expect(everydayHeading('aloe', {}, found('aloe'))).toBeNull();
    expect(everydayHeading('zzz', {}, [])).toBeNull();
    expect(everydayCount(25705)).toBe('25,705 observations marked cultivated on iNaturalist');
    expect(everydayCount(1)).toBe('1 observation marked cultivated on iNaturalist');
    expect(everydayCount(undefined)).toBe('');
    expect(everydayCount(0)).toBe('');
    const at = (name: string) => LIST.find((x) => x.name === name)!, head = everydayHeading('christmas cactus', {}, found('christmas cactus'));
    expect(everydayCountOf(head, 'christmas cactus', at('Schlumbergera kautskyi'))).toBe('2 observations marked cultivated on iNaturalist');
    expect(everydayCountOf(head, 'christmas cactus', at('Echinopsis oxygona'))).toBe('');
    expect(everydayCountOf(null, 'christmas cactus', at('Schlumbergera kautskyi'))).toBe('');
    expect(onlyThatGenus('Pothos', [{ kind: 'genus', label: 'Pothos' }])).toBe(true);
    expect(onlyThatGenus('pothos', [{ kind: 'genus', label: 'Pothos' }, { kind: 'region', label: 'Pothosia' }])).toBe(false);
    expect(placeTyped('jamaica', [{ kind: 'country', label: 'Native to Jamaica' }])).toBe(true);
    expect(`${GENUS_OF_NAME} ${everydayHeading('pothos', {}, hits)} ${everydayCount(5)}`).not.toMatch(/sold|grown|—/i);
  });
});
