/**
 * Round 148 (GROWERS 42 d, the owner's decision of 30 November 2026; docs/REVIEW-ROUND-148.md): the lens says where the
 * reader's figure sits against the habitat's 10th to 90th percentile for the same months, one fixed phrase a measure.
 *
 * - On an edge is inside; below the 10th is "colder than nine in ten of the cells it is recorded in"; above the 90th
 *   "warmer"; each part names its months, a run across December and January one run.
 * - A month with no figure is left out, never guessed; nothing at all gives no line.
 * - No line says "too", "will", "needs", "safe" or "risk".
 *
 * On 3ca5a0f: FAILED (no lens-range).
 */
import { describe, it, expect } from 'vitest';
import { rangeLine, whereOf, NIGHTS, RAIN, LIGHT, ROOM_NIGHT, NEVER_SAID, RANGE_NOTE } from '$climate/lens-range';

const lo = [-2, -1, 1, 4, 8, 12, 14, 14, 10, 6, 2, -1];
const hi = lo.map((x) => x + 6);

describe('r148a: where the figure sits', () => {
  it('an edge is inside; under the 10th is below, over the 90th above', () => {
    expect(whereOf(-2, -2, 4)).toBe('in');
    expect(whereOf(4, -2, 4)).toBe('in');
    expect(whereOf(-2.01, -2, 4)).toBe('below');
    expect(whereOf(4.01, -2, 4)).toBe('above');
  });

  it('each part names its months, a winter run across the year end as one', () => {
    // Nights colder than the band from November to February, inside it otherwise.
    const yours = lo.map((x, k) => (k === 10 || k === 11 || k === 0 || k === 1 ? x - 3 : x + 1));
    expect(rangeLine(NIGHTS, yours, lo, hi)).toBe('Your nights. November to February: below it, colder than nine in ten of the cells it is recorded in; March to October: inside the range it is recorded in.');
  });

  it('every month inside, every month above, and the other words', () => {
    expect(rangeLine(RAIN, lo.map((x) => x + 1), lo, hi)).toBe('Your rain. Every month: inside the range it is recorded in.');
    expect(rangeLine(LIGHT, lo.map(() => 99), lo, hi)).toBe('Its light. Every month: above it, brighter than nine in ten of the cells it is recorded in.');
    expect(rangeLine(ROOM_NIGHT, lo.map(() => -50), lo, hi)).toBe('Your room at night. Every month: below it, colder than nine in ten of the cells it is recorded in.');
  });

  it('a month with no figure is left out; none gives no line', () => {
    const yours: Array<number | null> = lo.map((x) => x + 1); yours[5] = null;
    expect(rangeLine(NIGHTS, yours, lo, hi)).toBe('Your nights. July to May: inside the range it is recorded in.');
    expect(rangeLine(NIGHTS, lo.map(() => null), lo, hi)).toBeNull();
    expect(rangeLine(NIGHTS, lo, lo.map(() => null), hi)).toBeNull();
  });

  it('no line, and not the note under them, says too, will, needs, safe or risk', () => {
    const lines = [NIGHTS, RAIN, LIGHT, ROOM_NIGHT].flatMap((w) => [rangeLine(w, lo.map((x) => x - 9), lo, hi), rangeLine(w, lo.map((x) => x + 1), lo, hi), rangeLine(w, lo.map((x) => x + 99), lo, hi)]);
    for (const l of [...lines, RANGE_NOTE]) for (const w of NEVER_SAID) expect(` ${l} `.toLowerCase()).not.toMatch(new RegExp(`\\b${w}\\b`));
  });
});
