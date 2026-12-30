/**
 * r445a (round 445, docs/REVIEW-ROUND-445.md): "How we know" says how many wild spots are in Kew's native range, and why the
 * climate rests on fewer than half of them, by each page's own reason.
 *
 * On 5b5c7824: all four FAILED ("62 of the 188 wild spots in Kew's native range", whatever the reason).
 */
import { describe, it, expect } from 'vitest';
import { howWeKnow, leftOut, type SourceIn } from '../../src/lib/ui/ref/sourcing';

const src = (records: number, all: number, nVague: number, climate: object = {}, x: object = {}) =>
  ({ occurrences: { nOpenInRange: all, nRestrictedInRange: 0, nVague, funnel: { read: all, living: 0, introduced: 0, gardens: 0, defaults: 0, outside: 0, inRange: all } }, climate: { records, cells: 9, ...climate }, wild: true, ...x }) as unknown as SourceIn;

describe('r445a: which spots the climate rests on', () => {
  it('1: placed too roughly, the one reason', () => {
    expect(howWeKnow(src(62, 188, 126), 44)).toBe("188 wild spots in Kew's native range; the climate rests on the 62 placed to within 10\u00a0km. Cold from 44 years at one place.");
  });
  it('2: in cells with no land too, or that alone', () => {
    expect(howWeKnow(src(340, 1337, 991), null)).toBe("1,337 wild spots in Kew's native range; the climate rests on 340: those placed to within 10\u00a0km, but for any in cells with no land.");
    expect(howWeKnow(src(4, 10, 0), null)).toBe("10 wild spots in Kew's native range; the climate rests on 4: all but any in cells with no land.");
    expect(howWeKnow({ ...src(4, 10, 0), occurrences: { nOpenInRange: 10, nRestrictedInRange: 0 } } as never, null)).toBe("10 wild spots in Kew's native range; the climate rests on 4 of them."); // no count of the reason kept
  });
  it('3: across the equator', () => {
    expect(howWeKnow(src(44, 275, 202, { hemispheres: { north: 1, south: 2, used: 'south' } }), null)).toBe("275 wild spots in Kew's native range; the climate rests on 44: those placed to within 10\u00a0km, but for any across the equator or in cells with no land.");
  });
  it('4: a climate of roughly placed spots, and the closely placed ones counted apart', () => {
    const s = src(3, 16, 15, { coarse: { km: 30 } });
    expect(howWeKnow(s, null)).toBe("16 wild spots in Kew's native range; the climate rests on the 3 placed only to within 30\u00a0km, as too few are placed closer.");
    expect(leftOut(s)!.map((x) => [x.k, x.n])).toEqual([['close', 1], ['unread', 12]]);
  });
});
