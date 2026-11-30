/**
 * Round 144 (GROWERS 42 a to c; docs/REVIEW-ROUND-144.md): how often a year fell below the habitat's own zone line, and
 * the day to night difference by month.
 *
 * - belowZone counts the bars below the lower edge of the half zone (1a from −60 °F, 5 °F a half zone): a count, no curve;
 *   none where there is no zone, or the zone has no lower edge of its own (below 1a, above 13b).
 * - dayToNight is the median day less the median night (Welwitschia mirabilis' January: 29.0 less 16.4, 12.6), ×1.8 in °F.
 *
 * On 5dd35f4: FAILED (no belowZone, no dayToNight).
 */
import { describe, it, expect } from 'vitest';
import { yearLows, belowZone } from '../../src/lib/ui/ref/year-lows';
import { dayToNight } from '../../src/lib/ui/ref/day-night';

describe('r144a: below the zone line, and day to night', () => {
  // Ten years, one a gap: lows from −4.0 to 3.0 °C.
  const lows = { from: 2001, t: [-4, -2.5, null, 0.5, 1.6, 1.7, 2.0, -1.2, 3.0, -0.4] };
  const y = yearLows(lows)!;

  it('counts the bars below the lower edge of the half zone, in °C, of the years with a low', () => {
    // Zone 10b runs from 35 °F (1.667 °C): 1.6 is below it, 1.7 is not.
    const b = belowZone(y, '10b')!;
    expect(b.edgeF).toBe(35);
    expect(b.edgeC).toBeCloseTo(1.6667, 3);
    expect(b.n).toBe(9); // the gap is no year
    expect(b.k).toBe(6); // −4, −2.5, 0.5, 1.6, −1.2, −0.4
    // Zone 9a runs from 20 °F (−6.67 °C): none below.
    expect(belowZone(y, '9a')).toMatchObject({ edgeF: 20, k: 0, n: 9 });
    // 1a from −60 °F, 13b from 65 °F.
    expect(belowZone(y, '1a')!.edgeF).toBe(-60);
    expect(belowZone(y, '13b')!.edgeF).toBe(65);
  });

  it('says nothing where there is no zone, or the zone has no lower edge of its own', () => {
    expect(belowZone(y, null)).toBeNull(); // the series too short for a zone
    expect(belowZone(y, 'below 1a')).toBeNull();
    expect(belowZone(y, 'above 13b')).toBeNull();
    expect(belowZone(y, '14a')).toBeNull();
  });

  it('day to night is the difference of the two medians, to a tenth, ×1.8 in °F', () => {
    expect(dayToNight({ tmax: 29.0, tmin: 16.4 }, 'metric')).toBe(12.6);
    expect(dayToNight({ tmax: 29.0, tmin: 16.4 }, 'us')).toBe(22.7);
    expect(dayToNight({ tmax: -2, tmin: -9.35 }, 'metric')).toBe(7.4);
  });
});
