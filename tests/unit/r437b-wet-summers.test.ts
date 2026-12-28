/**
 * Round 437 (the reviewer's reply 138): wet summers ask what wet winters ask. A wet season warmer than the year is wet summers only
 * where 55% of the year's rain or more falls in the summer half of its hemisphere's year; under that it is a rainy season, in the
 * tropics and out of them, and the page says the share and why. A month of it whose nights dip below freezing is not said, as it
 * never was of a wet summer. The How page says the rule. On 6167a638: all FAILED ("summer"; no such sentence).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { cultivationSheet, growingYear } from '$core/sheet';
import { seasonKey } from '$core/season-key';
import { suggestSeason } from '$core/season';
import { seasonWords } from '../../src/lib/ui/ref/season';

const south = <T,>(a: T[]) => [...a.slice(6), ...a.slice(0, 6)];
const T = [10, 11, 14, 18, 22, 25, 26, 26, 24, 21, 15, 11];
const mk = (t: number[], pr: number[], down = 5) => t.map((x, i) => ({ tmax: x + 5, tmin: x - down, tmean: x, precipMm: pr[i], rh: 55 })) as never;
/** Rain from August to November: warmer than the year, half of it past September. */
const LATE = [6, 6, 6, 6, 6, 6, 6, 60, 80, 90, 40, 6];
const SUMMER = [6, 6, 6, 10, 40, 60, 70, 60, 40, 10, 6, 6];
const half = (pr: number[]) => pr.slice(3, 9).reduce((a, b) => a + b, 0) / pr.reduce((a, b) => a + b, 0);
const row = (m: never, lat: number) => cultivationSheet({ scientific: 'Testia made', months: m, lat, readerLat: lat } as never).rows.find((r) => r.k === 'Its year')!;

describe('r437b: wet summers', () => {
  it('the two made years stand on either side of the rule', () => { expect(half(LATE)).toBeLessThan(0.55); expect(half(SUMMER)).toBeGreaterThan(0.55); });
  it('north, south and the tropics', () => {
    for (const [f, lat] of [[(x: number[]) => x, 35], [south, -35], [(x: number[]) => x, 15]] as const) {
      const y = growingYear(mk(f(T), f(LATE)), lat)!;
      expect([y.grow, seasonKey(y), y.winterRain], `${lat}`).toEqual(['rainy', 'even', undefined]);
      expect(y.summerRain).toBeCloseTo(half(LATE), 6);
      expect(seasonWords(y, lat).head).toBe('Rainy season');
      expect(growingYear(mk(f(T), f(SUMMER)), lat)!.grow, `summer, ${lat}`).toBe('summer');
    }
    expect(growingYear(mk(T, LATE), null)!.grow).toBe('summer'); // no telling which half is summer's
  });
  it('the words', () => {
    const r = row(mk(T, LATE), 35), s = row(mk(south(T), south(LATE)), -35);
    expect(r.plain!.lead).toMatch(/^A rainy season, .+, on average warmer than the dry months\.$/);
    expect(r.s).toContain('on average warmer than the dry months');
    expect(r.s).toContain("Under 55% of the year's rain falls in April to September, the summer half of the year there, so it is not called wet summers.");
    expect(s.s).toContain("Under 55% of the year's rain falls in October to March, the summer half of the year there, so it is not called wet summers.");
    expect(r.s + r.short).not.toMatch(/cooler than the dry|not called wet winters/);
    expect(suggestSeason(growingYear(mk(T, LATE), 35), 35)).toMatchObject({ rainy: true, rest: [1, 2, 3, 4, 5, 6, 7, 11, 12] });
  });
  it('a freezing month at its edge is not said', () => {
    const y = growingYear(mk(T.map((t) => t - 5), LATE, 11), 35)!;
    expect([y.grow, y.frozen, y.frozenMonths]).toEqual(['rainy', false, []]);
  });
  it('the How page', () => {
    expect(readFileSync('src/routes/about/how/+page.svelte', 'utf8')).toContain("Each needs 55% of the year's rain in its own half of the year");
  });
});
