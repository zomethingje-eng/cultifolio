/**
 * Round 436, part A, 3 and 7 to 9 (three outside reviews of 28 December 2026), the rules behind the pages. Proves:
 *
 * 1. A measurement half typed is kept for its own plant, once, with the unit it was typed in; another plant's page leaves
 *    it, and one that cannot be read is nothing.
 * 2. Today's count is in plants, and the hemisphere line says how many of them it is about.
 * 3. The plants held longest come first, by the day acquired and then the number; one with no day comes after.
 * 4. A plant held under six months is named as left out of the photo count by the count's own rule.
 *
 * On b40a0736: all FAILED (none of these rules was there: the figures were dropped, Today counted spaces, the first eight
 * plants went by number, and the round said nothing of the plants it left out).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { keepMeasure, MEASURE_DRAFT, takeMeasure } from '$lib/ui/grow/measure-draft';
import { hemisphereAsk, plantsToLook } from '$lib/ui/grow/my-plants-head';
import { longestHeld } from '$lib/ui/grow/longest-held';
import { heldShort, photoDue, photoDueDays } from '$lib/ui/photo-due';

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('sessionStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) });
});

describe('r436a: the measuring draft', () => {
  const m = { acc: 'p1', d: '2026-12-01', note: 'in bud', measures: { h: 25, diam: null }, unit: 'mm' as const, line: null };
  it('is its own plant’s, once, with its unit', () => {
    keepMeasure(m);
    expect(takeMeasure('p2')).toBeNull();
    expect(takeMeasure('p1')).toEqual({ ...m, measures: { h: 25 } });
    expect(takeMeasure('p1')).toBeNull();
  });
  it('one with no unit, or that cannot be read, is nothing', () => {
    for (const bad of ['{', JSON.stringify({ ...m, unit: 'cm' }), JSON.stringify({ ...m, measures: 3 })]) {
      sessionStorage.setItem(MEASURE_DRAFT, bad);
      expect(takeMeasure('p1')).toBeNull();
      expect(sessionStorage.getItem(MEASURE_DRAFT)).toBeNull();
    }
  });
});

describe("r436a: Today's count", () => {
  it('in plants, and the hemisphere line of how many', () => {
    expect([plantsToLook(1), plantsToLook(3)]).toEqual(['1 plant to look at', '3 plants to look at']);
    expect(hemisphereAsk(1, 1)).toBe("Say which hemisphere you grow in to see it grouped by its habitat's season.");
    expect(hemisphereAsk(3, 3)).toBe("Say which hemisphere you grow in to see them grouped by their habitat's season.");
    expect(hemisphereAsk(1, 3)).toBe("For one of the 3: say which hemisphere you grow in to see it grouped by its habitat's season.");
    expect(hemisphereAsk(2, 3)).toBe("For 2 of the 3: say which hemisphere you grow in to see them grouped by their habitat's season.");
  });
});

it('r436a: the longest held first', () => {
  const p = (acc: string, acquired: string | null) => ({ id: acc, acc, acquired });
  expect(longestHeld([p('2026-0001', '2026-03-01'), p('2026-0002', null), p('2026-0010', '2019'), p('2026-0009', '2019'), p('2026-0004', '2021-05')]).map((a) => a.acc)).toEqual(['2026-0009', '2026-0010', '2026-0004', '2026-0001', '2026-0002']);
});

it('r436a: held under six months, by the photo count’s own rule', () => {
  const src = { photos: () => [], madeOn: () => '2026-12-01' }, days = photoDueDays('2026-12-28');
  const p = (acquired: string | null) => ({ id: 'x', status: 'growing', acquired });
  expect(['2024-01-01', '2026-06-28', '2026-06-29', '2026', null].map((d) => [heldShort(p(d), src, days), photoDue(p(d), src, days)])).toEqual([[false, true], [false, true], [true, false], [true, false], [true, false]]);
});
