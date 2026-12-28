/**
 * Round 436, part C (an outside review), two rules of the habitat. Proves:
 *
 * 1. A wet season cooler than the year is wet winters only where 55% of the year's rain or more falls in the winter half of its
 *    hemisphere's year (October to March, or April to September); under that it is a rainy season, offered as one, and the sheet
 *    says the share and why. The hemispheres mirror. Freezing nights keep their word, a year under 120 mm its own, the tropics their reason.
 * 2. The How page says that rule.
 * 3. On a page whose points are rounded the typical spot's place, where its province is finer than the rounding, is the country, or the
 *    region and its country; so on the page, in its JSON and in the export (`asServed`), and a second time changes nothing. The dossier is an
 *    invented one, of an invented province.
 *
 * On b40a0736: 1 to 3 FAILED ("winter" for both hemispheres' split rains; no such rule on the page; the province as stored).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { cultivationSheet, growingYear } from '$core/sheet';
import { seasonKey } from '$core/season-key';
import { seasonWords } from '../../src/lib/ui/ref/season';
import { suggestSeason } from '$core/season';
import { asServed } from '../../src/lib/core/cites-points';

const south = <T,>(a: T[]) => [...a.slice(6), ...a.slice(0, 6)];
const T = [17, 18, 20, 23, 26, 28, 29, 29, 28, 25, 21, 18];
const mk = (t: number[], pr: number[], down = 5) => t.map((x, i) => ({ tmax: x + 5, tmin: x - down, tmean: x, precipMm: pr[i], rh: 55 })) as never;
const total = (pr: number[]) => pr.reduce((a, b) => a + b, 0), half = (pr: number[]) => (pr[0] + pr[1] + pr[2] + pr[9] + pr[10] + pr[11]) / total(pr);
/** Rain in late winter and spring: cooler than the year, half of it past March. */
const SPLIT = [30, 30, 30, 60, 30, 2, 2, 2, 2, 2, 10, 10];
/** The same rain a little earlier. */
const WINTER = [40, 40, 40, 40, 10, 2, 2, 2, 2, 5, 15, 25];
const row = (m: never, lat: number) => cultivationSheet({ scientific: 'Testia made', months: m, lat, readerLat: lat } as never).rows.find((r) => r.k === 'Its year')!;

describe('r436c 1: wet winters', () => {
  it('the two made years stand on either side of the rule', () => {
    expect(half(SPLIT)).toBeLessThan(0.55); expect(half(WINTER)).toBeGreaterThan(0.55);
  });
  it('north and south', () => {
    for (const [f, lat] of [[(x: number[]) => x, 30], [south, -30]] as const) {
      expect(growingYear(mk(f(T), f(SPLIT)), lat)!.grow, `split, ${lat}`).toBe('rainy');
      expect(growingYear(mk(f(T), f(WINTER)), lat)!.grow, `winter, ${lat}`).toBe('winter');
      // The other hemisphere's halves are not this one's.
      expect(growingYear(mk(f(T), f(SPLIT)), lat)!.winterRain).toBeCloseTo(half(SPLIT), 6);
    }
  });
  it('the words', () => {
    const y = growingYear(mk(T, SPLIT), 30)!, r = row(mk(T, SPLIT), 30), rs = row(mk(south(T), south(SPLIT)), -30);
    expect(r.plain!.lead).toMatch(/^A rainy season, /);
    expect(r.s).toContain('Under 55% of the year\'s rain falls in October to March, the winter half of the year there, so it is not called wet winters.');
    expect(rs.s).toContain('Under 55% of the year\'s rain falls in April to September, the winter half of the year there');
    expect(r.s).not.toContain('in the tropics and its coldest nights');
    expect(suggestSeason(y, 30)).toMatchObject({ rainy: true, grow: [1, 2, 3, 4] }); // offered as rainy months, never as a winter's
    expect(row(mk(T, WINTER), 30).plain!.lead).toMatch(/^Wet winters: /);
  });
  it('freezing nights, a year of fog, and the tropics as before', () => {
    const cold = growingYear(mk(T.map((t) => t - 14), SPLIT, 8), 45)!;
    expect([cold.grow, cold.frozen, seasonKey(cold)]).toEqual(['rainy', true, 'even']); // the reviewer's reply 137: frost does not move the rain
    const r = row(mk(T.map((t) => t - 14), SPLIT, 8), 45);
    expect(r.plain!.lead).toMatch(/^A rainy season, .+, with nights below freezing\.$/);
    expect(r.s).toMatch(/below freezing in .+\. Under 55% of the year's rain falls in October to March, .+ so it is not called wet winters\./);
    expect(seasonWords(cold, 45)).toMatchObject({ head: 'Rainy season', months: expect.stringMatching(/; nights below freezing$/) });
    expect(suggestSeason(cold, 45)).toBeNull();
    expect(growingYear(mk(T.map((t) => t - 14), WINTER, 8), 45)).toMatchObject({ grow: 'winter', frozen: true });
    expect(growingYear(mk(T, SPLIT.map((x) => x / 3)), 30)!.fog).toBe(true);
    const tropic = growingYear(mk(T, SPLIT), 15)!;
    expect(tropic.winterRain === undefined || tropic.grow === 'rainy').toBe(true);
  });
  it('2: the How page', () => {
    const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8');
    expect(how).toContain("Each needs 55% of the year's rain in its own half of the year, winter's being October to March (south, April to September). Under that it is a rainy season, as are cooler rains within 23.5° of the equator where the month of the coldest nights is dry.");
    expect(how).toContain('Where a month of the cooler wet season has a mean nightly low below 0&nbsp;°C, the words add nights below freezing.');
  });
});

describe('r436c 3: the typical spot\'s place on a page of rounded points', () => {
  type P = { climate: { place: string } };
  const made = (place: string, native: string[], rounded = true) => ({ key: 'k0', name: { scientific: 'Testia made' }, cites: rounded ? { status: 'ok', appendix: 'I' } : { status: 'none' }, distribution: { native: native.map((code) => ({ code, name: code })) }, occurrences: { open: Array.from({ length: 12 }, (_, i) => [i + 0.123, i + 0.456]) }, climate: { status: 'ok', cells: 12, at: { lat: 1.234, lon: 2.345 }, place } }) as unknown as P;
  const said = (d: P) => asServed(d).climate.place;
  it('is the country, or the region and its country', () => {
    expect(said(made('Inventedshire, Nauru', ['NRU']))).toBe('Nauru');
    expect(said(made('Inventedshire, Tuvalu', []))).toBe('Tuvalu');
    expect(said(made('Inventedshire, Portugal', ['MDR']))).toBe('Madeira, Portugal');
    const once = asServed(made('Inventedshire, Nauru', ['NRU']));
    expect(asServed(once).climate.place).toBe('Nauru');
  });
  it('and the How page says so', () => {
    expect(readFileSync('src/routes/about/how/+page.svelte', 'utf8')).toContain("The climate's spot names only its country or island group where its province is smaller than the rounding.");
  });
  it('a province of a large region stays, as does every place on a page whose points are not rounded', () => {
    expect(said(made('Inventedshire, Portugal', ['POR']))).toBe('Inventedshire, Portugal');
    expect(said(made('Inventedshire, Atlantis', ['NRU']))).toBe('Inventedshire, Atlantis');
    expect(said(made('Inventedshire, Nauru', ['NRU'], false))).toBe('Inventedshire, Nauru');
  });
});
