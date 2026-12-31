/**
 * r451b (round 451; the reviewer's reply 147): the plants native to a region recorded in flower there in a month.
 *
 * 1. Listed: native there, 10 or more observations in the region, two or more and one in twenty in the month; the most observed first.
 * 2. Cone-bearing plants and ferns are not counted; an observation in another region is not either.
 * 3. The page's sentences, for each kind of none.
 * 4. A town's region is found on the device; a square with two gives both to choose from; the sea has none.
 *
 * New in round 451: none of it was there on 2f23036b.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { flowersOf, flowerTable, inFlower, isFlowerTable } from '$dossier/flowering-regions';
import { flowerFew, flowerHead, flowerSaid, monthOf } from '$lib/browse/flowering-page';
import { regionIn, type Squares } from '$lib/where/region-at';

const row = (species: number, region: string, month: number, n: number) => ({ taxon: species, species, month, n, region });
const tableOf = (rows: ReturnType<typeof row>[]) => ({ rows, byKey: new Map([...new Set(rows.map((r) => r.species))].map((k) => [k, rows.flatMap((r, i) => (r.species === k ? [i] : []))])) });
describe('r451b: the count', () => {
  it('1, 2: who is listed', () => {
    expect([inFlower(2, 40), inFlower(2, 41), inFlower(1, 10), inFlower(5, 9)]).toEqual([true, false, false, false]);
    const rows = [row(1, 'PEN', 4, 6), row(1, 'PEN', 5, 5), row(1, 'NWJ', 7, 50), row(2, 'PEN', 4, 9), row(3, 'PEN', 4, 30), row(4, 'PEN', 4, 20), row(5, 'PEN', 4, 11), row(5, 'PEN', 9, 1)];
    const page = (k: number, family = 'Asteraceae', regions = ['PEN']) => ({ family, regions, keys: { own: k, extra: [] } });
    const t = flowerTable(tableOf(rows) as never, { doi: 'd', made: 'm' }, [page(1), page(2), page(3, 'Pinaceae'), page(4, 'Asteraceae', ['CAL']), page(5)] as never);
    expect(isFlowerTable(t)).toBe(true);
    expect([t.regions.PEN.native, t.regions.PEN.enough]).toEqual([3, 2]);
    expect(flowersOf(t.regions.PEN, 3)).toEqual([{ at: 4, n: 11 }, { at: 0, n: 6 }]);
    expect(flowersOf(t.regions.PEN, 4)).toEqual([{ at: 0, n: 5 }]);
    expect(flowersOf(t.regions.PEN, 8)).toEqual([]);
    expect(t.regions.CAL).toMatchObject({ native: 1, enough: 0 });
    expect(JSON.stringify(t)).not.toMatch(/USA|\d+\.\d/); // nothing finer than the region
  });
});
describe('r451b: the words', () => {
  const at = { region: 'Pennsylvania', month: 3, native: 1910, enough: 516, n: 148 };
  it('3: what the page says', () => {
    expect(flowerHead('Pennsylvania', 3)).toBe('Recorded in flower in Pennsylvania in April');
    expect(flowerSaid(at)).toBe('Of the 1,910 flowering plants here that Kew gives as native to Pennsylvania, 516 have 10 or more flowering observations there. These 148 have at least two of them, and at least one in twenty, in April, all years together. A plant not listed may still be in flower.');
    expect(flowerSaid({ ...at, month: 0, n: 0 })).toBe('None of the 516 plants with enough records here was recorded in flower often enough in January to be listed.');
    expect(flowerSaid({ ...at, enough: 0, n: 0 })).toMatch(/^No plant native here has enough records to say\./);
    expect(flowerFew(at)).toBe('1,394 more native plants have too few records there to say.');
    expect([monthOf('april'), monthOf('April'), monthOf('avril'), monthOf(null)]).toEqual([3, 3, null, null]);
  });
});
describe('r451b: the region of a town', () => {
  const s = JSON.parse(readFileSync('src/lib/where/region-squares.json', 'utf8')) as Squares;
  it('4', () => {
    const at = (la: number, lo: number) => regionIn(s, la, lo)?.code ?? null;
    expect([at(39.952, -75.164), at(39.94, -75.1), at(42.33, -83.05), at(48.58, 7.75), at(52.52, 13.4), at(-33.87, 151.21), at(-33.93, 18.42)]).toEqual(['PEN', 'NWJ', 'MIC', 'FRA', 'GER', 'NSW', 'CPP']);
    expect(regionIn(s, 39.952, -75.164)!.near).toContain('NWJ');
    expect(at(-40, -30)).toBeNull(); // the open sea
  });
});
