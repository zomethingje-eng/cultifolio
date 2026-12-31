/**
 * r451a (round 451; the reviewer's replies 146 and 147): "A climate like yours", its rule and its rows.
 *
 * 1. Group A: nights within 2 °C, days within 3 °C, rain between three quarters and four thirds or within 50 mm.
 * 2. Group B: within the 10th to 90th percentiles, widened to A's limits, from 12 wild spots or more, and never a plant of A.
 * 3. The same season: the page's word, or half of the habitat's rainy months, six months on across the equator; not where either has rain
 *    through the year.
 * 4. Rows: same season first, then the most seen in cultivation; each row's marks; native, naturalised and invasive by the town's region;
 *    "Native to X only" counts and lists the natives alone.
 * 5. The marks pack and unpack, and a read that was not had says so.
 * 6. The table's file is refused where a column is short or a place is out of the index.
 *
 * New in round 451: none of it was there on 2f23036b.
 */
import { describe, it, expect } from 'vitest';
import { groupOf, isLikeTable, sameSeason, type LikeTable, type Town } from '$climate/like';
import { isListMarks, marksOf, unpack } from '$dossier/list-marks';
import { likeRows } from '$lib/browse/like-rows';
import type { BrowseTable } from '$lib/browse/table';

const TOWN: Town = { night: 0, day: 30, rain: 1000, yr: 'spread', wet: 0 };
type Row = Partial<{ night: number; day: number; rain: number; n: [number, number]; d: [number, number]; r: [number, number]; spots: number; wet: number; marks: number; low: number | null }>;
const table = (rows: Row[]): LikeTable => ({
  v: 1, at: rows.map((_, i) => i), night: rows.map((x) => (x.night ?? 0) * 10), day: rows.map((x) => (x.day ?? 30) * 10), rain: rows.map((x) => x.rain ?? 1000),
  nightLow: rows.map((x) => (x.n ? x.n[0] * 10 : null)), nightHigh: rows.map((x) => (x.n ? x.n[1] * 10 : null)), dayLow: rows.map((x) => (x.d ? x.d[0] * 10 : null)), dayHigh: rows.map((x) => (x.d ? x.d[1] * 10 : null)),
  rainLow: rows.map((x) => x.r?.[0] ?? null), rainHigh: rows.map((x) => x.r?.[1] ?? null), low: rows.map((x) => (x.low === undefined ? -50 : x.low)), spots: rows.map((x) => x.spots ?? 100), wet: rows.map((x) => x.wet ?? 0), marks: rows.map((x) => x.marks ?? 0)
});
const group = (x: Row, town = TOWN) => groupOf(table([x]), 0, town);

describe('r451a: the rule', () => {
  it('1: group A, at its edges', () => {
    for (const x of [{}, { night: 2 }, { night: -2 }, { day: 33 }, { day: 27 }, { rain: 750 }, { rain: 1333 }]) expect(group(x), JSON.stringify(x)).toBe('a');
    for (const x of [{ night: 2.1 }, { day: 33.1 }, { rain: 749 }, { rain: 1334 }]) expect(group(x), JSON.stringify(x)).toBeNull();
    expect(group({ rain: 90 }, { ...TOWN, rain: 40 })).toBe('a');
    expect(group({ rain: 91 }, { ...TOWN, rain: 40 })).toBeNull();
  });
  it('2: group B', () => {
    const wide: Row = { night: 8, n: [-3, 15] };
    expect(group(wide)).toBe('b');
    expect(group({ ...wide, spots: 12 })).toBe('b');
    expect(group({ ...wide, spots: 11 })).toBeNull();
    expect(group({ night: 8, n: [1, 15] })).toBeNull();
    expect(group({ night: 8 })).toBeNull(); // no percentiles: never guessed
    expect(group({ night: 8, n: [-3, 15], rain: 3000 })).toBeNull();
    expect(group({ night: 1, n: [-3, 15] })).toBe('a');
  });
  it('3: the same season', () => {
    const may = 0b000111110000; // May to September
    expect(sameSeason('spread', 0, TOWN)).toBe(true);
    expect(sameSeason('summer', may, TOWN)).toBe(false);
    expect(sameSeason('rainy' as never, 0b001111000000, { ...TOWN, yr: 'summer', wet: may })).toBe(true); // three of four
    expect(sameSeason('winter', 0b110000000111, { ...TOWN, yr: 'summer', wet: may })).toBe(false);
  });
});

const browse = (n: number, grown: number[], yr: string): BrowseTable => ({ n, name: grown.map((_, i) => `Testus plant${i}`), key: grown.map((_, i) => i + 1), slug: {}, common: grown.map(() => ''), grown, yr, origins: ['Pennsylvania', 'California'], origin: grown.map((_, i) => (i === 1 ? [0] : [1])) }) as unknown as BrowseTable;
const MARKS = marksOf(['k3'], new Map([['k3', { all: ['PEN'], invasive: [] }], ['k4', { all: ['PEN'], invasive: ['PEN'] }], ['k2', { all: ['PEN'], invasive: [] }]]));

describe('r451a: the rows', () => {
  const t = browse(5, [5, 1, 9, 7, 3], '     '), like = table([{}, {}, { marks: 4 }, { marks: 1 | 2 }, { night: 9 }]);
  it('4: order, marks, regions', () => {
    const a = likeRows(like, t, TOWN, MARKS, { region: 'PEN', group: 'a', at: 0 });
    expect([a.n, a.native, a.unread]).toEqual([4, 1, undefined]);
    expect(a.rows.map((r) => r.slug)).toEqual(['testus-plant2', 'testus-plant3', 'testus-plant0', 'testus-plant1']);
    expect(a.rows.map((r) => r.where)).toEqual(['naturalised', 'invasive', undefined, 'native']); // a native is never also called naturalised
    expect(a.rows[0]).toMatchObject({ planted: 1, high: 1 }); // the lists' food note
    expect(a.rows[1]).toMatchObject({ outside: 1 }); expect(a.rows[1].planted).toBeUndefined(); // one of the two, as on its page
    expect(a.rows[0].range).toBeUndefined();
    const own = likeRows(like, t, TOWN, MARKS, { region: 'PEN', group: 'a', at: 0, nativeOnly: true });
    expect([own.n, own.rows.map((r) => r.slug)]).toEqual([1, ['testus-plant1']]);
    expect(likeRows(like, t, TOWN, MARKS, { region: null, group: 'a', at: 0 }).rows.every((r) => !r.where)).toBe(true);
    expect(likeRows(like, t, TOWN, MARKS, { region: 'PEN', group: 'a', at: 3, size: 2 }).rows).toHaveLength(1);
  });
  it('4: a habitat with rain in the town\'s season stands before a better known one', () => {
    const may = 0b000111110000, town = { ...TOWN, yr: 'summer' as const, wet: may };
    const x = likeRows(table([{ wet: 0b110000000111 }, { wet: may }]), browse(2, [90, 1], '  '), town, MARKS, { region: null, group: 'a', at: 0 });
    expect(x.rows.map((r) => r.slug)).toEqual(['testus-plant1', 'testus-plant0']);
  });
  it('5: the marks', () => {
    expect([...unpack(marksOf(['k30', 'k2', 'g9', 'k2616329'], new Map()).food)]).toEqual(['k2', 'k30', 'k2616329']);
    expect([...unpack(undefined)]).toEqual([]);
    expect([isListMarks(MARKS), isListMarks({ v: 1 }), isListMarks(null)]).toEqual([true, false, false]);
    expect(likeRows(like, t, TOWN, null, { region: 'PEN', group: 'a', at: 0 }).unread).toBe(1);
  });
  it('6: a broken table is refused', () => {
    expect(isLikeTable(like, 5)).toBe(true);
    expect(isLikeTable(like, 4)).toBe(false);
    expect(isLikeTable({ ...like, wet: [0] }, 5)).toBe(false);
  });
});
