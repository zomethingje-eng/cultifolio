/**
 * Round 391: a weather cell's share of land is counted from the elevation map, not from 25 cells that hold any land. Proves: 1, the
 * table's known cells (an island alone in the sea, an inland cell, open ocean, the Dutch polders behind their dikes, land below the
 * sea with no way to it, the Caspian); 2, the cell is the one NASA POWER's is, over the date line too; 3, a build given the shares
 * reads its page by them, where the sample said otherwise: a cell under half land no longer stands before one over half.
 *
 * On b98431b2: 1 and 2 had nothing to read; 3 FAILED (the page read the cell that is 40% land, as one of 100%).
 */
import { describe, it, expect } from 'vitest';
import { makeHeader, cellOf, encodeCell } from '$climate/grid';
import { memoryGridSource } from '$climate/source';
import { makeClimateProvider } from '$climate/provider';
import { landShares } from '$climate/power-land';
import { powerCell, type PowerSeries } from '$climate/power';
import { fixtureFetcher } from '$dossier/fetch';
import { landShareOfFile } from '../../scripts/power-land-file';

describe('r391b the share of land', () => {
  const at = landShareOfFile();
  it('1: known cells', () => {
    expect(at(28, -15.6)).toBeCloseTo(0.47, 2); // Gran Canaria, 1,560 km² in a cell of 3,400
    expect([at(38, -98), at(0, -30), at(41.5, 50.6)]).toEqual([1, 0, 0]);
    expect([at(52.5, 5.6), at(36.3, -116.9), at(31.5, 35.5)]).toEqual([1, 1, 1]);
    expect(at(-25.5, -70.6)).toBeLessThan(0.5);
  });
  it('2: a table of another size is refused; 180° W and 180° E are one cell', () => {
    expect(() => landShares(new Uint8Array(10))).toThrow(/207936/);
    const t = new Uint8Array(361 * 576); t[180 * 576] = 60;
    const s = landShares(t); expect([s(0, 180), s(0.2, -179.8), s(0, 0)]).toEqual([0.6, 0.6, 0]);
  });
  it('3: the page is read by it', async () => {
    const h = makeHeader({ built: '2026-09-14T00:00:00Z' }), v: Record<string, number> = { elev: 100 };
    for (let m = 1; m <= 12; m++) { const k = String(m).padStart(2, '0'); v[`tasmax_${k}`] = 20; v[`tasmin_${k}`] = 5; v[`tas_${k}`] = 12; v[`pr_${k}`] = 50; }
    const buf = encodeCell(h, v), dates = Array.from({ length: 30 * 365 }, (_, i) => new Date(Date.UTC(1981, 0, 1) + i * 86_400_000).toISOString().slice(0, 10));
    const grid = new Map<string, ArrayBuffer>(), night = new Map<string, number>(), points: Array<[number, number]> = [];
    // Three weather cells the sample calls all land; the first, with the most records, is an island's.
    [[10, 9, 5], [11.25, 2, 3], [12.5, 2, 3]].forEach(([lon, low, n]) => {
      const pc = powerCell(40, lon); night.set(pc.id, low);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) grid.set(cellOf(h, pc.lat - 0.2 + i * 0.1, pc.lon - 0.25 + j * 0.125).id, buf);
      for (let i = 0; i < n; i++) points.push([pc.lat, pc.lon]);
    });
    const powerCache = { get: async (id: string) => ({ cell: id, elevationM: 100, series: { dates, tmin: dates.map(() => night.get(id)!), tmax: dates.map(() => 20) } }) as PowerSeries, set: async () => {} };
    const read = async (landShare?: (lat: number, lon: number) => number) => {
      const r = await makeClimateProvider({ grid: memoryGridSource(h, grid), fetcher: fixtureFetcher({}), powerCache, ...(landShare ? { landShare } : {}) }).envelope([...points, ...points, ...points], { today: '2027-01-02' });
      if (r.status !== 'ok') throw new Error('no climate'); return [r.landFraction, r.extremes?.minAbs];
    };
    expect((await read((_, lon) => (lon < 10.5 ? 0.4 : 0.9)))).toEqual([0.9, 2]);
    expect((await read((_, lon) => (lon < 10.5 ? 0.9 : 0.4)))).toEqual([0.9, 9]);
  });
});
