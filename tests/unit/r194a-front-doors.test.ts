/**
 * Round 194 (docs/REVIEW-ROUND-194.md; the review hand-off's round 72, the home page, the owner's decision 5). Proves:
 *
 * 1. The doors are lists of Kew's families, never a group no source states (rule 3), and browse reads an address of
 *    several families as any of them: its count is the families' counts added, its title names each, and each family's
 *    pill takes that family alone off.
 * 2. "A few to start with" by its stated rule: of each door's species with a photograph, the seven most observed in
 *    cultivation, then the most photographed, then by name; one a day from each door, the day turning through the seven.
 *    The build writes the rule's list (`starters.json`) from the index it writes.
 * 3. The six cards' figures are read from a record one way (`sixPropsOf`), the way the species page passed them before
 *    the round; a record with no habitat climate gives none.
 *
 * On 941092c: 1 FAILED (an address of two families was read as none: `f` held one slug or nothing); 2 FAILED (no
 * $dossier/starters, no starters.json); 3 FAILED (no $lib/ui/ref/six-props).
 */
import { describe, it, expect } from 'vitest';
import { browseTableOf } from '$lib/browse/table';
import { prepared, runQuery, parseQuery, queryString, titleOf, pillsOf, famsOf } from '$lib/browse/engine';
import { DOORS, STARTERS_PER_DOOR, startersOf, startersOn } from '$dossier/starters';
import { buildProducts } from '$dossier/products';
import { sixPropsOf } from '$lib/ui/ref/six-props';

type E = { key: string; gbif?: number; slug: string; name: string; family?: string; origin: string[]; climate: string; grown?: number; thumb?: string; photos: number; open: number };
const e = (n: number, name: string, family: string, x: Partial<E> = {}): E => ({ key: `k${n}`, gbif: n, slug: name.toLowerCase().replace(/ /g, '-'), name, family, origin: ['Namibia'], climate: 'ok', photos: 1, open: 1, ...x });
const INDEX: E[] = [
  e(1, 'Lithops lesliei', 'Aizoaceae'), e(2, 'Conophytum minimum', 'Aizoaceae'),
  e(3, 'Narcissus poeticus', 'Amaryllidaceae'), e(4, 'Iris reticulata', 'Iridaceae'), e(5, 'Tulipa sprengeri', 'Liliaceae'),
  e(6, 'Aloe vera', 'Asphodelaceae'), e(7, 'Drosera capensis', 'Droseraceae')
];

describe('r194a 1: the doors, and browse by several families', () => {
  it("each door is Kew's families, and none is a group no source states", () => {
    expect(DOORS.map((d) => d.label)).toEqual(['Cacti', 'Mesembs', 'Orchids', 'Bulbs', 'Carnivorous plants', 'Aroids']);
    for (const d of DOORS) for (const f of d.families) expect(f, d.label).toMatch(/^[A-Z][a-z]+aceae$/);
    expect(DOORS.map((d) => d.label).join(' ')).not.toMatch(/succulent|alpine|houseplant/i);
  });
  it('an address of several families: any of them, the count added, each named, each pill its own', () => {
    const q = parseQuery(new URLSearchParams('f=amaryllidaceae,iridaceae,liliaceae'));
    expect(famsOf(q.f)).toEqual(['amaryllidaceae', 'iridaceae', 'liliaceae']);
    expect(queryString(q)).toBe('?f=amaryllidaceae,iridaceae,liliaceae');
    const p = prepared(browseTableOf(INDEX as never));
    const a = runQuery(p, q);
    expect(a.total).toBe(3);
    expect(a.families.filter((f) => f.on).map((f) => f.name).sort()).toEqual(['Amaryllidaceae', 'Iridaceae', 'Liliaceae']);
    expect(titleOf(p, q)).toBe('Amaryllidaceae, Iridaceae or Liliaceae');
    expect(pillsOf(p, q).map((x) => [x.label, x.query.f])).toEqual([['Family: Amaryllidaceae', 'iridaceae,liliaceae'], ['Family: Iridaceae', 'amaryllidaceae,liliaceae'], ['Family: Liliaceae', 'amaryllidaceae,iridaceae']]);
    // One family as before; a name the table does not hold matches nothing, never everything.
    expect(runQuery(p, parseQuery(new URLSearchParams('f=aizoaceae'))).total).toBe(2);
    expect(runQuery(p, parseQuery(new URLSearchParams('f=nosuchaceae'))).total).toBe(0);
    expect(parseQuery(new URLSearchParams('f=a,b,c,d,e,f,g,h,i,j')).f.split(',')).toHaveLength(8);
  });
});

describe('r194a 2: "A few to start with", by its rule', () => {
  const cacti = Array.from({ length: 10 }, (_, i) => e(100 + i, `Mammillaria sp${String.fromCharCode(97 + i)}`, 'Cactaceae', { thumb: `t${i}`, grown: i === 3 ? 500 : 10, photos: i }));
  const idx = [...cacti, e(200, 'Ariocarpus nophoto', 'Cactaceae', { grown: 9999 }), ...INDEX.map((x) => ({ ...x, thumb: 't', grown: 5 }))]; // counted: required since round 351 (r351c 4)
  it("each door's seven with a photograph, most grown first, then the most photographed, then by name", () => {
    const s = startersOf(idx as never);
    expect(s.map((d) => d.label)).toEqual(DOORS.map((d) => d.label));
    const c = s[0].picks.map((x) => x.name);
    expect(c).toHaveLength(STARTERS_PER_DOOR);
    expect(c).not.toContain('Ariocarpus nophoto'); // no photograph, whatever its count
    expect(c.slice(0, 3)).toEqual(['Mammillaria spd', 'Mammillaria spj', 'Mammillaria spi']);
    expect(s[3].picks.map((x) => x.name)).toEqual(['Iris reticulata', 'Narcissus poeticus', 'Tulipa sprengeri']);
  });
  it('one a day from each door that has any, turning through the seven', () => {
    const s = startersOf(idx as never);
    const on = (d: number) => startersOn(s, d).map((x) => x.name);
    expect(on(0)).toEqual(['Mammillaria spd', 'Conophytum minimum', 'Iris reticulata', 'Drosera capensis']);
    expect(on(1).slice(0, 2)).toEqual(['Mammillaria spj', 'Lithops lesliei']);
    expect(on(42)).toEqual(on(0)); // the seven cacti, two mesembs and three bulbs all back at their first
  });
  it('the build writes the rule\'s list as starters.json', () => {
    const { files } = buildProducts(idx as never, JSON.stringify(idx), () => new Map());
    expect(JSON.parse(files.get('starters.json')!)).toEqual(startersOf(idx as never));
  });
});

describe('r194a 3: the six read one way', () => {
  const months = Array.from({ length: 12 }, () => ({ tmax: 30, tmin: 10, precipMm: 5 }));
  const ok = { climate: { status: 'ok', months, records: 40, cells: 4, place: 'Kunene, Namibia', src: { normals: 'CHELSA V2.1', elevation: 'ETOPO 2022: 452 m' }, extremes: { minP01: 5, minAbs: 2.1, years: 44 } }, upstream: { climate: { status: 'ok', at: '2026-10-21T00:00:00Z' } } };
  it("an ok record's figures, its sources and their days; few records marked; none for no climate", () => {
    const x = sixPropsOf(ok as never)!;
    expect([x.months, x.records, x.cells, x.spotPlace, x.elevation]).toEqual([months, 40, 4, 'Kunene, Namibia', 'ETOPO 2022: 452 m']);
    expect(x.extremes).toEqual({ minP01: 5, minAbs: 2.1, years: 44 });
    expect([x.src.climateDay, x.src.extremesDay]).toEqual(['2026-10-21T00:00:00Z', '2026-10-21T00:00:00Z']);
    expect(x.few).toEqual({ records: 40, cells: 4, place: 'Kunene, Namibia' }); // four cells, under the line of five
    expect(sixPropsOf({ climate: { status: 'none' }, upstream: {} } as never)).toBeNull();
  });
});
