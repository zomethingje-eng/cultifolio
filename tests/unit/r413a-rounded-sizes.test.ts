/**
 * Round 413, 1 (the reviewer's reply 108): a size this site's rounding changed is known from the collection's log.
 *
 * From round 203 to round 410 a saved line's size was shown in inches to one decimal and stored back so. On 786dfb04 there
 * was no such reading: the round's record said the sizes could not be told from sizes typed. FAILED (no module).
 */
import { describe, it, expect } from 'vitest';
import { couldBeRounded, roundedBack, roundedIn, ROUNDED_FROM } from '$core/rounded-sizes';
import type { Change } from '$core/log';

const KEYS = new Set(['h', 'diam', 'pot']);
const DAY = 86_400_000;
const stamp = (at: number) => `${String(at).padStart(13, '0')}-0001-devdevdevdev01`;
const m = (at: number, value: Record<string, number> | null): Change => ({ t: stamp(at), kind: 'event', id: 'e1', field: 'measures', value });
const T = ROUNDED_FROM + 5 * DAY;

describe('the old form\'s arithmetic', () => {
  it('is what round 410 found', () => {
    expect(roundedBack(4)).toBe(5.1);
    expect(roundedBack(5.1)).toBe(5.1); // saved again, it stays
    expect(roundedBack(120)).toBe(119.4);
    expect(couldBeRounded(5.1)).toBe(true);
    expect(couldBeRounded(4)).toBe(false);
    expect(couldBeRounded(null)).toBe(false);
  });
});

describe('a line\'s sizes', () => {
  it('changed by a Save that touched nothing: each found with what it was', () => {
    expect(roundedIn([m(T, { h: 4, diam: 50.8 }), m(T + DAY, { h: 5.1, diam: 50.8 })], KEYS)).toEqual([{ key: 'h', from: 4, to: 5.1 }]);
  });
  it('found through later saves that left it so, and in whatever order the log is read', () => {
    expect(roundedIn([m(T + 2 * DAY, { h: 5.1, diam: 12 }), m(T, { h: 4 }), m(T + DAY, { h: 5.1 })], KEYS)).toEqual([{ key: 'h', from: 4, to: 5.1 }]);
  });
  it('a size typed again since is the grower\'s', () => {
    expect(roundedIn([m(T, { h: 4 }), m(T + DAY, { h: 5.1 }), m(T + 2 * DAY, { h: 6 })], KEYS)).toEqual([]);
    expect(roundedIn([m(T, { h: 4 }), m(T + DAY, { h: 5.1 }), m(T + 2 * DAY, { h: 4 })], KEYS)).toEqual([]);
  });
  it('a size changed to another figure, or first written, is no rounding', () => {
    expect(roundedIn([m(T, { h: 4 }), m(T + DAY, { h: 7.6 })], KEYS)).toEqual([]);
    expect(roundedIn([m(T, { h: 5.1 })], KEYS)).toEqual([]);
    expect(roundedIn([m(T, null), m(T + DAY, { h: 5.1 })], KEYS)).toEqual([]);
  });
  it('outside the days the form did it, the same arithmetic is the grower\'s own', () => {
    expect(roundedIn([m(ROUNDED_FROM - 9 * DAY, { h: 4 }), m(ROUNDED_FROM - DAY, { h: 5.1 })], KEYS)).toEqual([]);
    expect(roundedIn([m(T, { h: 4 }), m(Date.UTC(2026, 11, 28), { h: 5.1 })], KEYS)).toEqual([]);
  });
  it('a change the fold has not applied is not read; heads and leaves are never sizes', () => {
    const c = m(T + DAY, { h: 5.1 });
    expect(roundedIn([m(T, { h: 4 }), c], KEYS, new Set([c.t]))).toEqual([]);
    expect(roundedIn([m(T, { heads: 4 }), m(T + DAY, { heads: 5.1 })], KEYS)).toEqual([]);
  });
});
