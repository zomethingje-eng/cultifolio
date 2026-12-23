/**
 * Round 376, part 3 (the reviewer's reply 92, 1; the station check). Proves: 1, a page with a typical place in a weather cell of 80% land or more
 * reads only such places, its figure, its span and its middle, and the others count as not read; 2, with none, it reads the part-sea one as before.
 * On 51e2f36e: 1 FAILED (the page read a part-sea cell while one of 100% land was as typical).
 */
import { describe, it, expect } from 'vitest';
import { makeHeader, cellOf, encodeCell } from '$climate/grid';
import { memoryGridSource } from '$climate/source';
import { LAND_BEST, LAND_MIN, makeClimateProvider } from '$climate/provider';
import { powerCell, type PowerSeries } from '$climate/power';
import { fixtureFetcher } from '$dossier/fetch';

const h = makeHeader({ built: '2026-09-14T00:00:00Z' }), v: Record<string, number> = { elev: 100 };
for (let m = 1; m <= 12; m++) { const k = String(m).padStart(2, '0'); v[`tasmax_${k}`] = 20; v[`tasmin_${k}`] = 5; v[`tas_${k}`] = 12; v[`pr_${k}`] = 50; }
const buf = encodeCell(h, v), dates = Array.from({ length: 30 * 365 }, (_, i) => new Date(Date.UTC(1981, 0, 1) + i * 86_400_000).toISOString().slice(0, 10));
/** Each place at the centre of its own weather cell: how many of the cell's 25 sampled points are land, and its nights. */
async function read(places: Array<{ land: number; night: number }>, landBest?: null) {
  const grid = new Map<string, ArrayBuffer>(), low = new Map<string, number>(), points: Array<[number, number]> = [];
  places.forEach(({ land, night }, i) => {
    const pc = powerCell(40, 10 + i * 1.25), all = Array.from({ length: 25 }, (_, k) => [pc.lat - 0.2 + (k % 5) * 0.1, pc.lon - 0.25 + Math.floor(k / 5) * 0.125] as [number, number]);
    // The place's own ground first, so that it is land however few of the points are.
    all.sort((a, b) => Math.hypot(a[0] - pc.lat, a[1] - pc.lon) - Math.hypot(b[0] - pc.lat, b[1] - pc.lon));
    for (const p of all.slice(0, land)) grid.set(cellOf(h, ...p).id, buf);
    low.set(pc.id, night); for (let n = 0; n < 3; n++) points.push(all[0]);
  });
  const powerCache = { get: async (id: string) => ({ cell: id, elevationM: 100, series: { dates, tmin: dates.map(() => low.get(id)!), tmax: dates.map(() => 20) } }) as PowerSeries, set: async () => {} };
  const r = await makeClimateProvider({ grid: memoryGridSource(h, grid), fetcher: fixtureFetcher({}), powerCache, ...(landBest === null ? { landBest } : {}) }).envelope(points, { today: '2027-01-02' });
  if (r.status !== 'ok') throw new Error('no climate');
  return { land: r.landFraction, low: r.extremes?.minAbs, squares: r.alike?.squares, read: r.alike?.read, unread: r.alike?.unread, mid: r.alike?.mid };
}
const COAST = [{ land: 15, night: 8 }, { land: 16, night: 9 }, { land: 17, night: 10 }];

describe('r376c the share of land a page is read at', () => {
  it('1: only the places in cells of 80% land, where the page has one', async () => {
    const with80 = [...COAST, { land: 25, night: 2 }, { land: 20, night: 3 }, { land: 25, night: 4 }];
    const before = await read(with80, null), now = await read(with80);
    expect([before.land! < 0.8, before.low! > 4]).toEqual([true, true]);
    expect([now.land! >= 0.8, now.low, now.mid, now.unread]).toEqual([true, 3, 3, 3]);
  });
  it('2: with none, as before', async () => expect(await read(COAST)).toEqual(await read(COAST, null)));
  it('the lines', () => expect([LAND_MIN, LAND_BEST]).toEqual([0.5, 0.8]));
});
