/**
 * Round 378 (Design's reply 14 and the reviewer's reply 91, 7): the rows of the table on a space's page. Proves:
 * 1. a held or lowest temperature is set beside the average coldest night of the year, and the difference is that of the
 *    two printed figures, in either unit; a room's night is set beside the coldest month's average nightly low;
 * 2. inside the span the row says so and gives no difference; just outside it, the difference;
 * 3. a page with only a monthly figure is not set against a coldest night: it stands after the rows with its reason;
 * 4. every other plant not compared has its own reason, and one not read is never said as having none;
 * 5. the order: by how far outside the span, coldest first, from the figure where there is no span; by name while any page
 *    is still being read, and when asked for;
 * 6. a part-sea cell marks a year's figure alone; light is compared as a day's, and its missing hours are not assumed;
 * 7. a plant in an inner space with its own figure is not set beside the outer one's;
 * 8. the box and the table give one pair and one difference (`coldPair`, `apart`).
 * On f5dfdb10: FAILED (no `$core/space-table`).
 */
import { describe, it, expect } from 'vitest';
import { spaceRows, ownFigure, spaceLight, type TablePlant, type TableSpace } from '../../src/lib/core/space-table';
import { besideHabitat, coldBeside } from '../../src/lib/core/beside';
import type { SheetClimate } from '../../src/lib/dossier/sheet';
import type { Location } from '../../src/lib/db/types';

type Ok = Extract<SheetClimate, { status: 'ok' }>;
const months = (coldest: number, dark = 20) => Array.from({ length: 12 }, (_, i) => ({ tmax: 25, tmin: i === 6 ? coldest : coldest + 5, tmean: 18, precipMm: 10, dli: i === 5 ? dark : dark + 10 }));
const alike = (lo: number, hi: number, most = false) => ({ squares: 5, read: 5, lo, hi, ...(most ? { min: lo - 3, max: hi + 3 } : {}) });
const ok = (o: { year?: number | null; month?: number; dark?: number; span?: [number, number]; most?: boolean; land?: number; status?: string }): Ok => ({
  status: 'ok', cells: 1, records: 40, /* round 395: enough for no "from 1 record" */ at: { lat: -30 }, months: months(o.month ?? 8, o.dark), p10: [], p90: [],
  ...(o.year != null ? { extremes: { lows: { t: [o.year, o.year] } } } : {}), ...(o.span ? { alike: alike(o.span[0], o.span[1], o.most) } : {}), ...(o.land != null ? { landFraction: o.land } : {}), ...(o.status ? { extremesStatus: o.status } : {})
}) as unknown as Ok;
const p = (id: string, climate: SheetClimate | null, more: Partial<TablePlant> = {}): TablePlant => ({ id, name: id, found: climate ? { s: 'sheet', climate } : { s: 'none' }, ...more });
const held = (c: number): TableSpace => ({ floorC: c, floorHeld: true, ppfd: null, lightHours: null });
const flat = (s: string | null) => s?.replace(/\u00a0/g, ' ') ?? null;
const run = (space: TableSpace, plants: TablePlant[], more = {}) => { const r = spaceRows({ measure: 'cold', space, plants, units: 'metric', ...more }); return { ...r, rows: r.rows.map((x) => ({ ...x, figure: flat(x.figure)!, sub: flat(x.sub), said: flat(x.said)! })), out: r.out.map((x) => ({ ...x, why: flat(x.why)! })) }; };

describe('r378a: a space beside each plant\'s habitat', () => {
  it('1: like beside like, the difference as printed, in either unit', () => {
    const pothos = p('pothos', ok({ year: 17.34, span: [15.2, 19.1], month: 20 }));
    expect(run(held(5), [pothos]).rows[0]).toMatchObject({ figure: '17.3 °C', sub: '15.2 to 19.1 °C', said: '12.3 °C colder' });
    expect(run(held(5), [pothos], { units: 'us' }).rows[0]).toMatchObject({ figure: '63.2 °F', said: '22.2 °F colder' }); // 63.2 less 41.0
    expect(run({ floorC: 5, ppfd: null, lightHours: null }, [pothos]).rows[0].said).toBe('12.3 °C colder');
    expect(run({ floorC: 21, floorRoom: true, ppfd: null, lightHours: null }, [pothos]).rows[0]).toMatchObject({ figure: '20.0 °C', sub: 'July', said: '1.0 °C warmer' });
    expect(run(held(17.3), [p('a', ok({ year: 17.34 }))]).rows[0].said).toBe('the same');
  });
  it('2: inside the span, its ends in it, no difference; just outside, the difference from the figure shown', () => {
    const jade = p('jade', ok({ year: 2.1, span: [0, 6] }));
    for (const t of [0, 5, 6]) expect(run(held(t), [jade]).rows[0], String(t)).toMatchObject({ said: 'within what its typical places read', off: 0 });
    expect(run(held(6.1), [jade]).rows[0]).toMatchObject({ said: '4.0 °C warmer', off: 0.1 });
    expect(run(held(5), [p('m', ok({ year: 2.1, span: [0, 6], most: true }))]).rows[0]).toMatchObject({ sub: 'most 0.0 to 6.0 °C', said: 'within what most of its typical places read' });
  });
  it('3: only a monthly figure: not set against a coldest night, its reason said', () => {
    const r = run(held(5), [p('a', ok({ month: 10.5 })), p('b', ok({ month: 10.5, status: 'refused' }))]);
    expect(r.rows).toEqual([]);
    expect(r.out.map((x) => x.why)).toEqual(["no yearly lows on its page; its coldest month's nights average 10.5 °C", "its yearly lows were not read when its page was built; its coldest month's nights average 10.5 °C"]);
    // the same page answers a room at night, whose figure is an average too
    expect(run({ floorC: 14, floorRoom: true, ppfd: null, lightHours: null }, [p('a', ok({ month: 10.5 }))]).rows[0].said).toBe('3.5 °C warmer');
  });
  it('4: each plant not compared has its reason; not read is not none', () => {
    const r = run(held(5), [p('a', null), p('b', null, { found: { s: 'unread' } }), p('c', null, { found: { s: 'hybrid' } }), p('d', null, { found: { s: 'cultivar' } }), p('e', { status: 'refused' }), p('f', { status: 'pending' }), p('g', { status: 'none' }), p('h', ok({ year: 5 }), { inside: 'in Bench 2, which has its own figure' })]);
    expect(Object.fromEntries(r.out.map((x) => [x.id, x.why]))).toEqual({
      a: 'no species page under this name', b: 'its species page was not reached', c: 'a hybrid: no species page of its own', d: 'a cultivar: its species is not set',
      e: 'its habitat climate was not read when its page was built', f: 'no habitat climate on its page yet', g: 'no habitat climate on its page', h: 'in Bench 2, which has its own figure'
    });
    expect(r.unread).toBe(1);
  });
  it('5: the order', () => {
    const plants = [p('d-warm', ok({ year: -10, span: [-12, -5] })), p('a-in', ok({ year: 4, span: [0, 6] })), p('c-cold', ok({ year: 17, span: [15, 19] })), p('b-nospan', ok({ year: 8 })), p('z-in', ok({ year: 5.5, span: [1, 9] }))];
    expect(run(held(5), plants).rows.map((x) => [x.id, x.off])).toEqual([['c-cold', -10], ['b-nospan', -3], ['a-in', 0], ['z-in', 0], ['d-warm', 10]]);
    expect(run(held(5), plants, { by: 'name' }).rows.map((x) => x.id)).toEqual(['a-in', 'b-nospan', 'c-cold', 'd-warm', 'z-in']);
    const half = run(held(5), [...plants, p('e', null, { found: { s: 'reading' } })]);
    expect(half.reading).toBe(1);
    expect(half.rows.map((x) => x.id)).toEqual(['a-in', 'b-nospan', 'c-cold', 'd-warm', 'z-in']);
  });
  it('6: part sea on a year\'s figure alone; light as a whole day\'s, its hours never assumed; outdoors, month beside month', () => {
    const sea = p('a', ok({ year: 8, month: 10, dark: 20, land: 0.6 }));
    expect(run(held(5), [sea]).rows[0].sea).toBe(true);
    expect(run({ floorC: 5, floorRoom: true, ppfd: null, lightHours: null }, [sea]).rows[0].sea).toBe(false);
    expect(spaceLight({ ppfd: 200, lightHours: null })).toBeNull();
    expect(spaceLight({ ppfd: 200, lightHours: 12 })).toBe(8.6);
    expect(run({ floorC: null, ppfd: 200, lightHours: 12 }, [sea], { measure: 'light' }).rows[0]).toMatchObject({ figure: '20.0', sub: 'June', said: '11.4 less' });
    expect(run({ floorC: 5, floorHeld: true, ppfd: null, lightHours: null, siteMonthC: -2 }, [sea], { measure: 'month' }).rows[0]).toMatchObject({ figure: '10.0 °C', sub: 'July', said: '12.0 °C colder' });
  });
  it('7: an inner space with its own figure', () => {
    const l = (o: Partial<Location>) => ({ id: o.name, ...o }) as Location;
    const gh = l({ name: 'Greenhouse', type: 'greenhouse', floorC: 5 }), b1 = l({ name: 'Bench 1', type: 'bench' }), b2 = l({ name: 'Bench 2', type: 'bench', floorC: 12 });
    expect(ownFigure('cold', [gh], [b1, gh])).toBeNull();
    expect(ownFigure('cold', [gh], [b2, gh])).toBe('in Bench 2, which has its own figure');
    expect(ownFigure('cold', [b1, gh], [b1, gh])).toBeNull(); // inherited by both
    const garden = l({ name: 'Garden', type: 'garden', lat: 40, lon: -80 }), frame = l({ name: 'Frame', type: 'coldframe' }), bed = l({ name: 'Bed', type: 'outdoor' });
    expect(ownFigure('month', [garden], [frame, garden])).toBe('in Frame, which is not outdoors');
    expect(ownFigure('month', [garden], [bed, garden])).toBeNull();
  });
  it('8: the table and the box give one difference', () => {
    const c = ok({ year: 6.24, span: [5.9, 7] });
    const box = flat(coldBeside({ name: 'Greenhouse', yours: { floorC: 5, floorHeld: true, ppfd: null, lightHours: null }, habitat: besideHabitat(c), units: 'metric' })!.text)!;
    expect(box).toContain('is 1.2 °C colder than the average coldest night of the year where it grows wild (6.2 °C)');
    expect(run(held(5), [p('a', c)]).rows[0]).toMatchObject({ figure: '6.2 °C', said: '1.2 °C colder' });
  });
});
