/**
 * r372d (round 372; the reviewer's reply 83): a page keeps its typical spot while it still fits.
 * 1. A few records more hand the title to another cell: chosen afresh the spot moves, kept it stays, with its day and count.
 * 2. Each of the four conditions, failing alone, has it chosen afresh: no record there; more than 1 °C further off; half as
 *    many records again or half as many, counted from the day it was chosen; a weather cell mostly sea, or its ground over 1,000 m off.
 * 3. An older page's day is its build's, said as that day "or earlier", never as the day it was chosen.
 * 4. The day moves no page's `changed`. 5. The sheet's words.
 * On baabca86: FAILED (no `$climate/kept-spot`; `envelope` took no spot to keep).
 */
import { describe, it, expect } from 'vitest';
import { makeHeader, cellOf, encodeCell } from '$climate/grid';
import { memoryGridSource } from '$climate/source';
import { makeClimateProvider } from '$climate/provider';
import { powerCell, type PowerSeries } from '$climate/power';
import { chosenOf, keptSpotOf, changedALot, type KeptSpot } from '$climate/kept-spot';
import { substanceHash } from '$dossier/changed';
import { spotWhy, chosenWords } from '$lib/ui/ref/sourcing';
import { fixtureFetcher } from '$dossier/fetch';

const h = makeHeader({ built: '2026-09-14T00:00:00Z' });
const cell = (cold: number, elev: number | undefined = 400) => {
  const v: Record<string, number> = elev == null ? {} : { elev };
  for (let m = 1; m <= 12; m++) { const mm = String(m).padStart(2, '0'); v[`tasmax_${mm}`] = 24; v[`tasmin_${mm}`] = cold + (m === 1 ? 0 : 5); v[`tas_${mm}`] = 14; v[`pr_${mm}`] = 60; }
  return v;
};
type P = [number, number];
const BERN: P = [47.075, 7.625], SHANDONG: P = [36.175, 120.275];
type Site = [P, number, number];
/** Shandong's is nearest the middle and holds most; Bern's is 0.7 °C further off. */
const SITES: Site[] = [[[60.1, 10.1], -9, 3], [[55.1, 37.1], -6, 3], [SHANDONG, -2, 40], [BERN, -1.3, 10], [[40.1, -3.1], 1, 4]];
const id = (p: P) => cellOf(h, ...p).id;
async function build(sites: Site[], keep?: KeptSpot, o: { sea?: P; ground?: number } = {}) {
  const grid = new Map<string, ArrayBuffer>(), points: P[] = [];
  for (const [p, cold, n] of sites) {
    // The whole weather cell around each place is land, but where the test makes it sea.
    const pc = powerCell(...p);
    if (p !== o.sea) for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) grid.set(cellOf(h, pc.lat - 0.2 + i * 0.1, pc.lon - 0.25 + j * 0.125).id, encodeCell(h, cell(cold)));
  }
  for (const [p, cold, n] of sites) { grid.set(id(p), encodeCell(h, cell(cold))); for (let i = 0; i < n; i++) points.push(p); }
  const dates = Array.from({ length: 44 * 365 }, (_, i) => new Date(Date.UTC(1981, 0, 1) + i * 86_400_000).toISOString().slice(0, 10));
  const series = { dates, tmin: dates.map(() => 5), tmax: dates.map(() => 20) };
  const power = o.ground == null ? undefined : { get: async (cellId: string) => ({ cell: cellId, elevationM: o.ground, series }) as PowerSeries, set: async () => {} };
  const c = await makeClimateProvider({ grid: memoryGridSource(h, grid), fetcher: fixtureFetcher({}), ...(power ? { powerCache: power } : { noExtremes: true }) }).envelope(points, { today: '2027-01-02', ...(keep ? { keep } : {}) });
  if (c.status !== 'ok') throw new Error(JSON.stringify(c));
  return c;
}
const bern = (records = 60): KeptSpot => ({ cell: id(BERN), on: '2026-12-22', records });

describe('r372d the typical spot kept while it fits', () => {
  it('1: chosen afresh it is Shandong; a page that has Bern keeps Bern, its day and its count', async () => {
    const fresh = await build(SITES), kept = await build(SITES, bern());
    expect([fresh.cell, fresh.chosen]).toEqual([id(SHANDONG), { on: '2027-01-02', records: 60, alike: 0 }]);
    expect([kept.cell, kept.chosen]).toEqual([id(BERN), { on: '2026-12-22', records: 60, kept: true, alike: 1 }]);
    expect(kept.src.envelope).toMatch(/close to the median across cells; kept, as it still fits/);
    expect(kept.months).toEqual(fresh.months);
  });
  it('2a, 2b: no record there, or more than 1 °C further off', async () => {
    expect((await build(SITES.map((s) => (s[0] === BERN ? [[46.5, 9.9], s[1], s[2]] : s)) as Site[], bern())).cell).toBe(id(SHANDONG));
    expect((await build(SITES.map((s) => (s[0] === BERN ? [BERN, -0.9, 10] : s)) as Site[], bern())).cell).toBe(id(SHANDONG));
  });
  it('2c: the records up or down by half, from the day it was chosen', async () => {
    expect([[60, 89], [60, 90], [60, 31], [60, 30]].map(([a, b]) => changedALot(a, b))).toEqual([false, true, false, true]);
    expect((await build(SITES, bern(40))).chosen).toEqual({ on: '2027-01-02', records: 60, alike: 0 });
    // Small steps add up: the count carried is the first day's, not the last build's.
    const one = await build(SITES, bern(45));
    expect(keptSpotOf({ climate: one })?.records).toBe(45);
  });
  it('2d: its weather cell mostly sea, or its ground more than 1,000 m off', async () => {
    expect((await build(SITES, bern(), { sea: BERN })).cell).toBe(id(SHANDONG));
    expect((await build(SITES, bern(), { ground: 1300 })).cell).toBe(id(BERN));
    expect((await build(SITES, bern(), { ground: 1500 })).cell).toBe(id(SHANDONG));
  });
  it('3: an older page says the first build known, not the day it was chosen', () => {
    const old = { built: '2026-12-23T01:00:00Z', climate: { status: 'ok', cell: '1:2', records: 9 }, upstream: { climate: { at: '2026-12-22T18:00:00Z' } } };
    expect(chosenOf(old)).toEqual({ on: '2026-12-22', records: 9, first: true });
    expect(chosenOf({ climate: { status: 'none' } })).toBeNull();
    expect(chosenOf({ ...old, climate: { ...old.climate, coarse: { km: 30 } } })).toBeNull();
    expect(chosenWords(chosenOf(old)!)).toBe('This page has read it since 22 December 2026 or earlier; it then rested on 9 records.');
  });
  it('4: the day a spot was chosen moves no page\'s day', () => {
    const d = { climate: { status: 'ok', cell: '1:2' } };
    expect(substanceHash({ climate: { ...d.climate, chosen: { on: '2026-12-22', records: 9 } } })).toBe(substanceHash(d));
  });
  it('5: the sheet\'s words', () => {
    expect(spotWhy(true)).toBe('Its coldest month is close to the middle of all the places where the plant grows wild. The page keeps this place while it still fits, so the figures do not jump when a few records are added.');
    expect(chosenWords({ on: '2026-12-22', records: 1236, kept: true })).toBe('Chosen on 22 December 2026, on 1,236 records, and kept since.');
  });
});
