/**
 * r374a (round 374; the reviewer's replies 85 and 86): what the other places as typical read, and its words.
 * 1. Counted by weather cell: many places in one are one reading, the middle of theirs, each at its own height.
 * 2. A weather cell mostly sea, too far above or below, or with no series is not a reading; one not fetched yet is counted unread.
 * 3. Under ten others the lowest and highest, the shown place in; from ten the 10th to the 90th percentile with the two ends.
 * 4. Each case's words, on the card, the sheet and the zone; none says there is no spread. 5. The comparison, inside, at an end, outside.
 * 6. Compare differs only where the spans do not meet and the figures are over 2 °C apart.
 * On 333681ae: FAILED (no `$climate/alike`, no `$core/alike-words`).
 */
import { describe, it, expect } from 'vitest';
import { alikeSpan, mostTypical, type Alike, type SquareLow, type TypicalPlace } from '$climate/alike';
import { cardLine, spanText, sheetLines, zoneWords, outside, within, spansApart } from '$core/alike-words';
import { coldBeside } from '$core/beside';

const at = (square: string, elevationM?: number, land = true): TypicalPlace => ({ square, elevationM, land });
const run = (others: TypicalPlace[], lows: Record<string, SquareLow | null>, meanC = -5) => alikeSpan({ shown: { square: 'S', meanC }, others, low: (q) => lows[q], maxM: 1000 });
const flat = (n: number, f = (i: number) => -i) => run(Array.from({ length: n }, (_, i) => at(`q${i}`)), Object.fromEntries(Array.from({ length: n }, (_, i) => [`q${i}`, { meanC: f(i) }])));

describe('r374a the span of the typical places', () => {
  it('1: by weather cell, each place at its own height', () => {
    expect(run([at('A', 100), at('A', 300), at('A', 500), at('S')], { A: { meanC: -8, elevationM: 100 } })).toEqual({ squares: 1, read: 1, same: 1, lo: -9.3, hi: -9.3 });
    expect(run([at('A'), at('B')], { A: { meanC: -8 }, B: { meanC: -2 } })).toEqual({ squares: 2, read: 2, lo: -8, hi: -2 });
  });
  it('2: what is not a reading', () => {
    expect(run([at('A', 0, false), at('B', 1500), at('C')], { B: { meanC: 1, elevationM: 100 }, C: null })).toEqual({ squares: 0, read: 0, unread: 3 });
    expect(run([at('A'), at('B'), at('Z')], { A: { meanC: 1 }, B: { meanC: 3 } })).toEqual({ squares: 3, read: 2, lo: -5, hi: 3 });
    expect(run([], {})).toEqual({ squares: 0, read: 0 });
  });
  it('3: nine others keep their ends, ten give eight in ten with the ends beside it', () => {
    expect(flat(9)).toEqual({ squares: 9, read: 9, lo: -8, hi: 0 });
    expect(flat(10)).toEqual({ squares: 10, read: 10, lo: -8, hi: -1, min: -9, max: 0 });
  });
  const few: Alike = { squares: 4, read: 4, lo: -31.2, hi: -23.4 }, many: Alike = { squares: 30, read: 30, lo: -31.2, hi: -23.4, min: -36, max: -20 };
  const one: Alike = { squares: 1, read: 1, lo: -24.1, hi: -24.1 }, same: Alike = { squares: 0, read: 0, same: 3 }, none: Alike = { squares: 0, read: 0 }, part: Alike = { squares: 6, read: 4, lo: -8, hi: -2 };
  it('4: the words', () => {
    expect([few, many, one, same, none, null, { squares: 0, read: 0, unread: 2 }, { squares: 3, read: 1, lo: 1, hi: 1 }].map((a) => cardLine(a, 'metric'))).toEqual([
      'Typical places: −31\u00a0to\u00a0−23\u00a0°C', 'Most typical places: −31\u00a0to\u00a0−23\u00a0°C', 'Other typical place: −24.1\u00a0°C', 'Typical places share this weather cell', 'No other place is as typical', 'Typical places not worked out yet', 'Other typical places not read', 'Other typical places not read yet'
    ]);
    expect(sheetLines(many, -33, 'metric')).toEqual(['Eight in ten of the typical places read from −31.2 to −23.4\u00a0°C; all of them, from −36.0 to −20.0\u00a0°C.', 'The place shown is colder than most.']);
    expect(sheetLines(part, -5, 'metric')).toEqual(['4 of the 6 other weather cells are read so far. In those, the typical places, this one among them, read from −8.0 to −2.0\u00a0°C.']);
    expect([outside(many, -31.2), outside(many, -23), outside(few, -25), outside(null, 1)]).toEqual([null, 'milder', null, null]);
    expect(zoneWords(few, '4b', 'metric')).toBe('4b at the place shown. The typical places run from 4b to 5b.');
    expect(zoneWords({ ...many, lo: 1.8, hi: 2.4 }, '10b', 'metric')).toBe('10b at the place shown. Most typical places are in 10b too.');
    expect(zoneWords(one, '5b', 'metric')).toBe('5b at the place shown. The other typical place is in 5b too.');
    expect(zoneWords(none, '5b', 'metric')).toBe('5b at the place shown. No other place is as typical.');
    expect(zoneWords(null, '5b', 'metric')).toBe('5b at the place shown. Typical places not worked out yet.');
    expect(sheetLines(null, -5, 'metric')).toEqual(['The other typical places are not worked out for this page yet.']);
    // Whole degrees, unless they put the figure on the wrong side of an end.
    const m = { lo: 4.7, hi: 7.6 };
    expect([spanText(m, 4.8, 'metric'), spanText(m, 6, 'metric'), spanText(m, 4.4, 'metric'), spanText(m, 7.8, 'metric'), spanText(m, null, 'metric')].map((x) => x.replaceAll('\u00a0', ' '))).toEqual(['4.7 to 7.6 °C', '5 to 8 °C', '5 to 8 °C', '4.7 to 7.6 °C', '5 to 8 °C']);
  });
  it('5: the comparison', () => {
    const say = (floorC: number, alike: Alike | null) => coldBeside({ name: 'Windowsill', yours: { floorC, ppfd: null, lightHours: null }, habitat: { yearLowC: 12.5, years: 44, coldMonthC: 14, darkest: null, alike }, units: 'metric' })!.text;
    const a: Alike = { squares: 4, read: 4, lo: 10, hi: 15 };
    expect(say(13, a)).toBe("Your windowsill's coldest night, 13\u00a0°C, is within what this plant's typical places read, 10.0 to 15.0\u00a0°C. The place shown reads 12.5\u00a0°C.");
    expect([within(a, 15, 'metric'), within(a, 10, 'us'), within(a, 15.1, 'metric')]).toEqual([true, true, false]);
    expect(say(16, { ...a, min: 8, max: 17 })).toMatch(/is 3\.5\u00a0°C warmer than the average coldest night .*\(12\.5\u00a0°C\)\. Most typical places read from 10\.0 to 15\.0\u00a0°C\.$/);
    expect(say(13, same)).toMatch(/0\.5\u00a0°C warmer than .* The other typical places share this weather cell\.$/);
    expect(say(13, null)).toMatch(/\(12\.5\u00a0°C\)\.$/);
  });
  it('6: Compare', () => {
    expect(spansApart([{ meanC: -5, a: { squares: 3, read: 3, lo: -8, hi: -2 } }, { meanC: 1, a: { squares: 3, read: 3, lo: -3, hi: 4 } }])).toBe(false);
    expect(spansApart([{ meanC: -5, a: { squares: 3, read: 3, lo: -8, hi: -2 } }, { meanC: 1, a: { squares: 3, read: 3, lo: 0, hi: 4 } }])).toBe(true);
    expect(spansApart([{ meanC: 1, a: null }, { meanC: 2.5, a: null }])).toBe(false);
  });
});

/** 7 (the reviewer's reply 89). Eleven places as typical; the most recorded is the coldest of them. Chosen afresh the page takes the one nearest the middle of the eleven; a spot it has is kept within 3 °C of the middle, and no further. */
import { makeHeader, cellOf, encodeCell } from '$climate/grid';
import { memoryGridSource } from '$climate/source';
import { makeClimateProvider } from '$climate/provider';
import { powerCell, type PowerSeries } from '$climate/power';
import { fixtureFetcher } from '$dossier/fetch';
describe('r374a the place a page chooses', () => {
  const h = makeHeader({ built: '2026-09-14T00:00:00Z' });
  const buf = (() => { const v: Record<string, number> = { elev: 100 }; for (let m = 1; m <= 12; m++) { const k = String(m).padStart(2, '0'); v[`tasmax_${k}`] = 20; v[`tasmin_${k}`] = 5; v[`tas_${k}`] = 12; v[`pr_${k}`] = 50; } return encodeCell(h, v); })();
  const P = Array.from({ length: 11 }, (_, i): [number, number] => [40.1, 10.1 + i * 1.25]);
  const dates = Array.from({ length: 30 * 365 }, (_, i) => new Date(Date.UTC(1981, 0, 1) + i * 86_400_000).toISOString().slice(0, 10));
  const build = (keep?: { cell: string; on: string; records: number }, first = P.length, lows = (i: number) => (i === 0 ? -30 : -i)) => {
    const grid = new Map<string, ArrayBuffer>(), points: Array<[number, number]> = [], low = new Map<string, number>();
    P.slice(0, first).forEach((p, i) => {
      const pc = powerCell(...p); low.set(pc.id, lows(i));
      for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) grid.set(cellOf(h, pc.lat - 0.2 + a * 0.1, pc.lon - 0.25 + b * 0.125).id, buf);
      grid.set(cellOf(h, ...p).id, buf);
      for (let n = 0; n < (i === 0 ? 9 : i === 4 ? 5 : 1); n++) points.push(p);
    });
    const powerCache = { get: async (id: string) => { const t = low.get(id) ?? 0, on = Number.isNaN(t) ? dates.slice(0, 300) : dates; return { cell: id, elevationM: 100, series: { dates: on, tmin: on.map(() => t), tmax: on.map(() => 20) } } as PowerSeries; }, set: async () => {} };
    return makeClimateProvider({ grid: memoryGridSource(h, grid), fetcher: fixtureFetcher({}), powerCache }).envelope(points, { today: '2027-01-02', ...(keep ? { keep } : {}) });
  };
  it('7: afresh, the nearest to the middle; kept, within 3 °C of it', async () => {
    const at = (k: number) => cellOf(h, ...P[k]).id, keep = (k: number) => build({ cell: at(k), on: '2026-12-22', records: 23 });
    const [a, near, far] = [await build(), await keep(8), await keep(0)];
    if (a.status !== 'ok' || near.status !== 'ok' || far.status !== 'ok') throw new Error('no climate');
    expect([a.cell, a.alike?.mid, a.alike?.squares, outside(a.alike, -6)]).toEqual([at(6), -6, 10, null]);
    expect(a.src.envelope).toContain('the one whose average coldest night is nearest the middle of theirs is taken');
    // (e) of `kept-spot.ts`: -8 is within 3 °C of the middle and is kept with its day; -30 is not, and the page chooses afresh.
    expect([near.cell, near.chosen?.on, near.chosen?.kept]).toEqual([at(8), '2026-12-22', true]);
    expect([far.cell, far.chosen?.on]).toEqual([at(6), '2027-01-02']);
  });
  it('9: of two places, each as far from their middle as the other, the one a page has is kept however far apart they are', async () => {
    const at = (k: number) => cellOf(h, ...P[k]).id, two = await build({ cell: at(1), on: '2026-12-22', records: 11 }, 3, (i) => [-26.64, -13.34, NaN][i]); // the third place's weather cell has no series to read
    if (two.status !== 'ok') throw new Error('no climate');
    expect([two.cell, two.chosen?.kept]).toEqual([at(1), true]);
  });
  it('8: the middle is of the weather cells, a tie goes to the most records, and one weather cell has none', () => {
    const p = (id: string, square: string, meanC: number, n = 1) => ({ id, square, meanC, n });
    expect(mostTypical([p('a', 'x', -30, 9), p('b', 'y', -10), p('c', 'z', -8), p('d', 'z', -7.9, 3), p('e', 'z', -8.1)])?.place.id).toBe('b');
    expect(mostTypical([p('a', 'x', -10, 1), p('b', 'y', -6, 4)])?.place.id).toBe('b');
    expect(mostTypical([p('a', 'x', -10), p('b', 'x', -6)])).toBeNull();
  });
});
