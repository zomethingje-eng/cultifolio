/**
 * r451a (round 451; the reviewer's replies 146 and 147): "A climate like yours", its rule and its rows.
 *
 * 1. Group A: nights within 2 °C, days within 3 °C, rain between three quarters and four thirds or within 50 mm.
 * 2. Group B: within the 10th to 90th percentiles, widened to A's limits, from 12 wild spots or more, and never a plant of A.
 * 3. The same season: the page's word, or half of the habitat's rainy months, six months on across the equator; not where either has rain
 *    through the year. "Rainy season" never matches by the word, months are not read from both sides of the equator, and even warmth is
 *    compared with even warmth alone, on one side (reply 148).
 * 4. Rows: same season first, then the most seen in cultivation; each row's marks; native, naturalised and invasive by the town's region;
 *    "Native to X only" counts and lists the natives alone.
 * 5. The marks pack and unpack, and a read that was not had says so.
 * 7. Whether GloNAF's lists for a region name its invasive plants, only its naturalised ones, or there is none.
 * 6. The table's file is refused where a column is short or a place is out of the index.
 *
 * New in round 451: none of it was there on 2f23036b.
 */
import { describe, it, expect } from 'vitest';
import { groupOf, isLikeTable, sameSeason, type LikeTable, type Town } from '$climate/like';
import { sideOf } from '$dossier/like-table';
import { glonafLists } from '../../scripts/lists/descriptions';
import { isListMarks, marksOf, unpack } from '$dossier/list-marks';
import { likeRows } from '$lib/browse/like-rows';
import type { BrowseTable } from '$lib/browse/table';

const TOWN: Town = { night: 0, day: 30, rain: 1000, yr: 'spread', wet: 0, side: 1 };
type Row = Partial<{ night: number; day: number; rain: number; n: [number, number]; d: [number, number]; r: [number, number]; spots: number; wet: number; side: number; marks: number; low: number | null }>;
const table = (rows: Row[]): LikeTable => ({
  v: 1, at: rows.map((_, i) => i), night: rows.map((x) => (x.night ?? 0) * 10), day: rows.map((x) => (x.day ?? 30) * 10), rain: rows.map((x) => x.rain ?? 1000),
  nightLow: rows.map((x) => (x.n ? x.n[0] * 10 : null)), nightHigh: rows.map((x) => (x.n ? x.n[1] * 10 : null)), dayLow: rows.map((x) => (x.d ? x.d[0] * 10 : null)), dayHigh: rows.map((x) => (x.d ? x.d[1] * 10 : null)),
  rainLow: rows.map((x) => x.r?.[0] ?? null), rainHigh: rows.map((x) => x.r?.[1] ?? null), low: rows.map((x) => (x.low === undefined ? -50 : x.low)), spots: rows.map((x) => x.spots ?? 100), wet: rows.map((x) => x.wet ?? 0), side: rows.map((x) => x.side ?? 1), marks: rows.map((x) => x.marks ?? 0)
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
    const miami: Town = { ...TOWN, yr: 'summer', wet: may };
    expect(sameSeason('spread', 0, 0, TOWN)).toBe(true);
    expect(sameSeason('summer', may, 1, TOWN)).toBe(false);
    expect(sameSeason('even', 0b001111000000, 1, miami)).toBe(true); // three of four
    expect(sameSeason('winter', 0b110000000111, 1, miami)).toBe(false);
    expect(sameSeason('summer', 0, 0, miami)).toBe(true); // the word names a season, so it holds on both sides of the equator
  });
  it('3: "Rainy season" never matches by the word, and months are not read from both sides of the equator (reply 148, 1)', () => {
    const nov = 0b110000000111, may = 0b000111110000, wet: Town = { ...TOWN, yr: 'even', wet: nov }, sanDiego: Town = { ...TOWN, yr: 'winter', wet: nov };
    expect(sameSeason('even', may, 1, wet)).toBe(false);
    expect(sameSeason('even', nov, 1, wet)).toBe(true);
    expect(sameSeason('even', nov, -1, wet)).toBe(true); // the table holds both as a northern year
    expect(sameSeason('even', nov, 0, wet)).toBe(false);
    // Tara spinosa, Cyclanthera pedata, Coleus barbatus: even warmth, on both sides.
    for (const side of [0, 1, -1]) expect(sameSeason('flat', nov, side, sanDiego), String(side)).toBe(false);
    // A town of even warmth: the months as they stand, so only a habitat of even warmth on its own side.
    const quito: Town = { ...TOWN, yr: 'flat', wet: nov, side: -1 };
    expect([1, -1, 0].map((side) => sameSeason('flat', nov, side, quito))).toEqual([false, true, false]);
    expect(sameSeason('flat', may, -1, quito)).toBe(false);
    expect(sameSeason('winter', nov, -1, quito)).toBe(false);
  });
  it('3: a page\'s side is that of every spot it holds, its climate\'s cell and the build\'s count', () => {
    const d = (open: number[], at: number, hemispheres?: { north: number; south: number }) => sideOf({ occurrences: { open: open.map((x) => [x, 1]) }, climate: { status: 'ok', at: { lat: at }, hemispheres } } as never);
    expect([d([1, 5], 3), d([-1, -5], -3), d([1, -5], 3), d([1], -3), d([], 3), d([4], 3, { north: 9, south: 1 }), d([4], 3, { north: 9, south: 0 })]).toEqual([1, -1, 0, 0, 1, 0, 1]);
  });
});

const browse = (n: number, grown: number[], yr: string): BrowseTable => ({ n, name: grown.map((_, i) => `Testus plant${i}`), key: grown.map((_, i) => i + 1), slug: {}, common: grown.map(() => ''), grown, yr, origins: ['Pennsylvania', 'California'], origin: grown.map((_, i) => (i === 1 ? [0] : [1])) }) as unknown as BrowseTable;
const MARKS = marksOf(['k3'], new Map([['k3', { all: ['PEN'], invasive: [] }], ['k4', { all: ['PEN'], invasive: ['PEN'] }], ['k2', { all: ['PEN'], invasive: [] }]]), { lists: ['PEN', 'WAS'], asksInvasive: ['PEN'] });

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
  it('7: what the lists of the region say of invasive plants (reply 148, 2)', () => {
    const says = (region: string | null) => likeRows(like, t, TOWN, MARKS, { region, group: 'a', at: 0 }).lists;
    expect([says('PEN'), says('WAS'), says('CAL'), says(null)]).toEqual(['invasive', 'naturalised', 'none', undefined]);
    expect(likeRows(like, t, TOWN, null, { region: 'PEN', group: 'a', at: 0 }).lists).toBeUndefined();
    const region = [['id', 'code', 'tdwg4_id', 'parent_id'], ['1', 'US-WA', 'WAS-OO', ''], ['2', 'US-PA', 'PEN-OO', ''], ['3', 'US-PA-X', '', '2'], ['4', 'QQ', '', '']];
    const list = [['id', 'region_id', 'invasives_only', 'invasives_listed'], ['1', '1', '0', '0'], ['2', '2', '0', '0'], ['3', '3', '0', '1'], ['4', '4', '0', '1'], ['5', '9', '0', '1']];
    expect(glonafLists(region, list)).toEqual({ lists: ['WAS', 'PEN'], asksInvasive: ['PEN'] });
  });
  it('6: a broken table is refused', () => {
    expect(isLikeTable(like, 5)).toBe(true);
    expect(isLikeTable(like, 4)).toBe(false);
    expect(isLikeTable({ ...like, wet: [0] }, 5)).toBe(false);
  });
});
