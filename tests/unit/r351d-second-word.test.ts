/**
 * Round 351 (Design's amendment of 21 December 2026): a genus typed whole with a second word begun lists the species that
 * fit by their count in cultivation, most first, then by name; a whole name typed comes first whatever its count; one to
 * three letters keep the alphabet.
 *
 * On 0cf57ee5: 1 and 2 FAILED (the alphabet: "aloe ma" answered Aloe macra first, "crassula c" Crassula acinaciformis).
 * 3 and 4 are guards.
 */
import { describe, it, expect } from 'vitest';
import { prepare, search } from '$core/search';

const s = (name: string, grown?: number) => ({ name, common: undefined, photos: 1, ...(grown === undefined ? {} : { grown }) });
const LIST = [s('Aloe macra', 13), s('Aloe macrocarpa', 2), s('Aloe maculata', 6314), s('Aloe mandotoensis'), s('Aloe mawii', 3), s('Aloe vera', 9000), s('Aloe veracruzana', 99999),
  s('Crassula acinaciformis'), s('Crassula capitella', 700), s('Crassula clavata'), s('Crassula columnaris', 800), s('Crassula ovata', 50000), s('Conophytum bilobum', 900), s('Aloestrela mazzae', 70)];
const order = (q: string) => search(prepare(LIST as never), q, 40).map((r) => { const x = r as unknown as { item?: { name: string }; name?: string }; return x.item?.name ?? x.name; });

describe('r351d: a genus with a second word begun', () => {
  it('1: "aloe ma": the most grown first, the uncounted last', () => {
    expect(order('aloe ma').slice(0, 5)).toEqual(['Aloe maculata', 'Aloe macra', 'Aloe mawii', 'Aloe macrocarpa', 'Aloe mandotoensis']);
  });
  it('2: "crassula c": the species whose own name goes on with c, by count, before the rest of the genus', () => {
    expect(order('crassula c')).toEqual(['Crassula columnaris', 'Crassula capitella', 'Crassula clavata', 'Crassula ovata', 'Crassula acinaciformis']);
  });
  it('3: a whole name typed comes first, counted or not', () => {
    expect(order('aloe vera')[0]).toBe('Aloe vera');
    expect(order('aloe mandotoensis')[0]).toBe('Aloe mandotoensis');
    expect(order('crassula clavata')[0]).toBe('Crassula clavata');
  });
  it('4: one to three letters keep the alphabet', () => {
    expect(order('c').slice(0, 2)).toEqual(['Conophytum bilobum', 'Crassula acinaciformis']);
  });
});
