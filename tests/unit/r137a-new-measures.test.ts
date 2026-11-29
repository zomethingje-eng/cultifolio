/**
 * Round 137 (SPECIES 24; docs/PLAN-SPECIES-24.md): the new measures read from a grid that holds them.
 *
 * - Cloud cover (CHELSA `clt`) is a month figure like humidity: the median and 10th to 90th percentile across the cells.
 * - The elevation's range across the cells (ETOPO's cell means), and CHELSA's snow cover days and frost change frequency
 *   a year, each as the 10th, 50th and 90th percentile and the cells read.
 * - A grid packed before, without the new layers, gives none of them: the page shows what it showed.
 *
 * On 4adeb15: FAILED (no cloudPct, elevationRange, snowDays or freezeThaw).
 */
import { describe, it, expect } from 'vitest';
import { makeHeader, cellOf, encodeCell } from '$climate/grid';
import { memoryGridSource } from '$climate/source';
import { makeClimateProvider } from '$climate/provider';
import { fixtureFetcher } from '$dossier/fetch';

const base = makeHeader({ built: '2026-11-29T00:00:00Z' });
const extended = makeHeader({
  built: '2026-11-29T00:00:00Z',
  layers: [
    ...base.layers,
    ...Array.from({ length: 12 }, (_, i) => ({ id: `clt_${String(i + 1).padStart(2, '0')}`, var: 'clt', month: i + 1, scale: 0.1, offset: 0, unit: '%' })),
    { id: 'scd', var: 'scd', scale: 1, offset: 0, unit: 'days a year' },
    { id: 'fcf', var: 'fcf', scale: 0.1, offset: 0, unit: 'events a year' }
  ]
});

function cell(k: number, withNew: boolean): Record<string, number> {
  const v: Record<string, number> = { elev: 100 * (k + 1) };
  for (let m = 1; m <= 12; m++) {
    const mm = String(m).padStart(2, '0');
    Object.assign(v, { [`tasmax_${mm}`]: 22, [`tasmin_${mm}`]: 10 + k, [`tas_${mm}`]: 16, [`pr_${mm}`]: 20, [`rsds_${mm}`]: 18, [`hurs_${mm}`]: 70, [`vpd_${mm}`]: 600, [`sfcWind_${mm}`]: 3 });
    if (withNew) v[`clt_${mm}`] = 20 + 10 * k;
  }
  if (withNew) Object.assign(v, { scd: 10 * k, fcf: 2.5 * k });
  return v;
}

async function envelope(withNew: boolean) {
  const h = withNew ? extended : base;
  const lat = -25.3, lon = -70.4;
  const cells = new Map<string, ArrayBuffer>();
  const points: Array<[number, number]> = [];
  for (let k = 0; k < 5; k++) {
    const c = cellOf(h, lat, lon - k * h.cell);
    cells.set(c.id, encodeCell(h, cell(k, withNew)));
    points.push([lat, lon - k * h.cell]);
  }
  const provider = makeClimateProvider({ grid: memoryGridSource(h, cells), fetcher: fixtureFetcher({}), noExtremes: true });
  return provider.envelope(points);
}

describe('the new measures', () => {
  it('a grid holding them: cloud cover by month, the elevation\'s range, snow cover days and freeze-thaw a year', async () => {
    const c = await envelope(true);
    expect(c.status).toBe('ok');
    if (c.status !== 'ok') return;
    expect(c.months[0].cloudPct).toBe(40); // 20, 30, 40, 50, 60: the median
    expect(c.p10[0].cloudPct).toBe(24);
    expect(c.elevationRange).toEqual({ p10: 140, p50: 300, p90: 460, cells: 5 });
    expect(c.snowDays).toEqual({ p10: 4, p50: 20, p90: 36, cells: 5 });
    expect(c.freezeThaw).toEqual({ p10: 1, p50: 5, p90: 9, cells: 5 });
  });
  it('a grid packed before: none of them, and the months as before', async () => {
    const c = await envelope(false);
    expect(c.status).toBe('ok');
    if (c.status !== 'ok') return;
    expect(c.months[0].cloudPct).toBeUndefined();
    expect(c.snowDays).toBeUndefined();
    expect(c.freezeThaw).toBeUndefined();
    expect(c.elevationRange?.p50).toBe(300); // the elevation is in every grid
  });
});
