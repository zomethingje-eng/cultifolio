/**
 * Round 421 (docs/REVIEW-ROUND-421.md, the reviewer's reply 125): a plant's places are counted so that a grid line does not split one in
 * two, and over every in-range record, open or restricted.
 *
 * - the fewest squares on four grids: one small area that a line runs through is one place, on both sides of the equator and Greenwich;
 * - a build's mark: few places by all its records rounds a page; a few open ones among many restricted ones elsewhere do not;
 * - a record placed worse than 10 km, or that iNaturalist hides, never makes a page exact (reply 126);
 * - the mark is a yes or a no, with no position and no count of the restricted records' places in it;
 * - `--fill few-places` writes that mark alone, and nothing where the records are not the page's.
 *
 * On 1dacdb7c: FAILED (no `leastSquares`; four points about a grid corner were four places and shown exactly).
 */
import { describe, it, expect } from 'vitest';
import { asServed, fewPlaces, leastSquares, markFewPlaces, roundedWhy } from '$core/cites-points';
import { placesFillOf, placesLine, withListedMark } from '$dossier/places-fill';
import { saysWhere } from '$dossier/build';

// Invented places, none a plant's: about the corners of the grid.
const about = (lat: number, lon: number, by = 0.02) => [[lat - by, lon - by], [lat - by, lon + by], [lat + by, lon - by], [lat + by, lon + by]];
const far = (n: number) => Array.from({ length: n }, (_, i) => [10.03 + i, 20.03 + 2 * i]);
const page = (open: number[][], restricted = 0, climate: object = { status: 'none' }): any => ({ key: 'kTEST', cites: { status: 'none' }, climate, occurrences: { open: open.map((p) => [...p, 1990, 'XX', 'PRESERVED_SPECIMEN', 'by']), nOpenInRange: open.length, nRestrictedInRange: restricted } });
const built = (d: any, all?: { read: number; records: number; squares: number }, before: any = null) => { markFewPlaces(before, d, all); return d; };

describe('round 421: one place is not split by a grid line', () => {
  it('the fewest squares of four grids', () => {
    for (const [lat, lon] of [[10.1, 20.1], [10.05, 20.05], [10.1, 20.05], [10.05, 20.1], [-33.2, -70.4], [0, 0]]) expect(leastSquares(about(lat, lon))).toBe(1);
    expect(leastSquares(far(4))).toBe(4);
    expect(leastSquares([...about(10.1, 20.1), ...about(12.1, 20.1), ...about(14.1, 20.1)])).toBe(3);
    expect(leastSquares([])).toBe(0);
  });
  it('a page with no restricted record is counted from its own points, with a climate or without', () => {
    const ok = { status: 'ok', cells: 4 };
    for (const c of [undefined, ok]) {
      expect(roundedWhy(page(about(10.1, 20.1), 0, c))).toBe('few');
      expect(roundedWhy(page(far(4), 0, c))).toBeNull();
    }
    // A climate and restricted records not counted yet: by its cells, as before.
    expect(fewPlaces(page(about(10.1, 20.1), 2, ok))).toBe(false);
    // With no climate, by the nearest tenth of the open ones, as before: a mark first, then a change.
    expect([fewPlaces(page(about(10.05, 20.05), 2)), fewPlaces(page(about(10.1, 20.1), 2))]).toEqual([false, true]);
    expect(fewPlaces(page(far(9), 0, { status: 'ok', cells: 3 }))).toBe(true);
  });
  it('what a build counts of every record decides', () => {
    const ok = { status: 'ok', cells: 9 };
    // Two open places and forty restricted ones elsewhere are not few; few by all of them is.
    expect(built(page(far(2), 40), { read: 42, records: 42, squares: 30 }).occurrences.fewPlaces).toBe(false);
    expect(roundedWhy(built(page(far(2), 40), { read: 42, records: 42, squares: 30 }))).toBeNull();
    const few = built(page(about(10.1, 20.1), 5, ok), { read: 9, records: 9, squares: 2 });
    expect(roundedWhy(few)).toBe('few');
    const s: any = asServed(few);
    expect(s.occurrences.pointsRounded).toEqual({ deg: 0.1, few: true });
    expect('fewPlaces' in s.occurrences).toBe(false);
    // No open record at all, and the restricted ones on one hill: its marker and climate spot are rounded.
    expect(roundedWhy(built(page([], 6, ok), { read: 6, records: 6, squares: 1 }))).toBe('few');
    // Rounded before, and not yet 12 records in five places.
    expect([[42, 4], [11, 30], [12, 5]].map(([records, squares]) => roundedWhy(built(page(far(2), 40), { read: 42, records, squares }, page(far(2), 40))))).toEqual(['few', 'few', null]);
    // The page says it by itself: no mark. No count: the mark the page had.
    expect('fewPlaces' in built(page(far(2)), { read: 2, records: 2, squares: 2 }).occurrences).toBe(false);
    const carried = page(far(9), 4); carried.occurrences.fewPlaces = true;
    expect(built(carried).occurrences.fewPlaces).toBe(true);
  });
  it('a hidden record does not say where', () => {
    const inat = '50c9509d-22c7-4a22-a47d-8c48425ef4a7', other = '00000000-0000-0000-0000-000000000000';
    expect([[28_500, inat], [30, inat], [undefined, inat], [undefined, other], [10_000, other], [25_000, other]].map(([m, datasetKey]) => saysWhere({ coordinateUncertaintyInMeters: m, datasetKey } as never))).toEqual([false, true, false, true, true, false]);
    // Every record hidden: rounded, though the points shown lie far apart. Three placed ones among forty: by the three.
    expect(roundedWhy(built(page(far(9)), { read: 9, records: 0, squares: 0 }))).toBe('few');
    expect(roundedWhy(built(page(far(9), 31), { read: 40, records: 3, squares: 3 }))).toBe('few');
    // No record in range at all: nothing to round.
    expect(roundedWhy(built(page([]), { read: 0, records: 0, squares: 0 }))).toBeNull();
  });
  it('the list a count writes gives each page the same mark, and nothing to a page whose records have moved', () => {
    const prev = page(about(10.1, 20.1), 5, { status: 'ok', cells: 9 }), to = placesFillOf(prev, prev, { read: 9, records: 9, squares: 2 }).page!, line = placesLine('kTEST', to);
    expect(line).toBe('kTEST\tyes\t4\t5');
    expect(withListedMark(prev, line)).toEqual(to);
    expect(withListedMark(to, line)).toBeNull();
    expect(withListedMark(to, placesLine('kTEST', prev))).toEqual(prev);
    expect(withListedMark(page(about(10.1, 20.1), 6), line)).toBe('moved');
  });
  it('the fill writes the mark alone', () => {
    const prev = { ...page(about(10.1, 20.1), 5, { status: 'ok', cells: 9 }), photos: [1] }, was = JSON.stringify(prev);
    const f = placesFillOf(prev, prev, { read: 9, records: 9, squares: 2 });
    expect(f.why).toBe('few wild places');
    expect(f.page).toEqual({ ...prev, occurrences: { ...prev.occurrences, fewPlaces: true } });
    expect(JSON.stringify(prev)).toBe(was);
    expect(placesFillOf(f.page!, prev, { read: 9, records: 9, squares: 2 })).toEqual({ why: 'as it was' });
    expect(placesFillOf(prev, prev, { read: 9, records: 9, squares: 8 })).toEqual({ why: 'as it was' });
    expect(placesFillOf(prev, page(about(10.1, 20.1), 6), { read: 10, records: 10, squares: 1 })).toEqual({ why: 'records differ' });
    expect(placesFillOf(prev, prev, undefined)).toEqual({ why: 'not derived' });
    expect(placesFillOf(page(far(2), 40), page(far(2), 40), { read: 42, records: 42, squares: 30 }).why).toBe('exact again');
  });
});
