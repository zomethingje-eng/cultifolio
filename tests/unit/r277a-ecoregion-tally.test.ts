/**
 * Round 277 (UX-4's round 112): a habitat climate's cells tallied by RESOLVE Ecoregions 2017, in the climate's own unit.
 *
 * 1. `tallyEcoregions` counts each cell once by the ecoregion its centre falls in; a cell in no polygon or in "Rock and
 *    Ice" is counted apart (`ice`, never an ecoregion), a cell in no polygon as outside; `by`, `outside` and `ice` sum to
 *    the cells given (the page's two counts agree).
 * 2. The order is most cells first, then the lower ECO_ID, so a rebuild names the same ecoregion first.
 * 3. The provider's envelope carries the tally with the map's label, its cells summing to `cells`, and a provider with no
 *    ecoregion source carries none.
 * 4. The names table (src/lib/dossier/ecoregions.json) holds the map's 847 records letter for letter, Latin-1 read as the
 *    map writes it ("Alto Paraná Atlantic forests"), each with the map's own biome name.
 * 5. A coast's cell, its centre in no polygon, takes the ecoregion covering the largest part of it (`largestCover`, the
 *    owner's decision of 15 December, row 12): ties to the lower id; Rock and Ice only where no ecoregion touches it; none
 *    where nothing does.
 *
 * On 251c5694: 1 to 4 FAILED (no ecoregion-source.ts, no tally on a climate, no names table); 5 FAILED on
 * the trial's grid of the morning of 15 December (no largestCover: a cell centred in the sea was outside).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { tallyEcoregions, largestCover, ROCK_AND_ICE } from '../../src/lib/climate/ecoregion-source';
import { makeClimateProvider } from '../../src/lib/climate/provider';
import type { GridSource } from '../../src/lib/climate/source';

const map = new Map<string, number | null>([['1:1', 535], ['1:2', 535], ['1:3', 420], ['2:1', null], ['2:2', ROCK_AND_ICE], ['2:3', 420], ['3:3', 535]]);
const src = { at: (r: number, c: number) => map.get(`${r}:${c}`) ?? null };

describe('r277a 1-2: the tally', () => {
  it('counts each cell once and sums to the cells given', () => {
    const t = tallyEcoregions([...map.keys()], src);
    expect(t.by).toEqual([[535, 3], [420, 2]]);
    expect(t.outside).toBe(1);
    expect(t.ice).toBe(1);
    expect(t.by.reduce((a, [, n]) => a + n, 0) + t.outside + t.ice!).toBe(map.size);
  });
  it('orders ties by the lower id', () => {
    expect(tallyEcoregions(['1:3', '1:1'], src).by).toEqual([[420, 1], [535, 1]]);
  });
  it('an empty list is an empty tally', () => {
    expect(tallyEcoregions([], src)).toEqual({ by: [], outside: 0 });
  });
});

describe('r277a 3: the envelope carries it', () => {
  // A grid of three land cells (every layer 10, elevation 100): the envelope reads all three.
  const header = { v: 1, built: 'test', cell: 0.05, cols: 7200, rows: 3600, north: 90, west: -180, nodata: -32768, bytesPerValue: 2, sources: [], layers: [...['tasmax', 'tasmin', 'tas', 'pr'].flatMap((v) => Array.from({ length: 12 }, (_, i) => ({ id: `${v}_${String(i + 1).padStart(2, '0')}`, var: v, month: i + 1, scale: 0.1, offset: 0, unit: '' }))), { id: 'elev', var: 'elev', scale: 1, offset: 0, unit: 'm' }] } as const;
  const buf = () => { const b = new ArrayBuffer(header.layers.length * 2); const dv = new DataView(b); header.layers.forEach((l, i) => dv.setInt16(i * 2, l.id === 'elev' ? 100 : 100, true)); return b; };
  const grid: GridSource = { header: async () => header as never, cell: async (lat: number, lon: number) => { const row = Math.floor((90 - lat) / 0.05), col = Math.floor((lon + 180) / 0.05); return { id: `${row}:${col}`, buf: buf() }; } } as never;
  const pts: Array<[number, number]> = [[20.01, -99.99], [20.11, -99.99], [20.21, -99.99]];
  const cellOf = (lat: number, lon: number) => `${Math.floor((90 - lat) / 0.05)}:${Math.floor((lon + 180) / 0.05)}`;
  const eco = new Map([[cellOf(20.01, -99.99), 535], [cellOf(20.11, -99.99), 535]]);
  it('with a source: the tally, summing to cells, and the map named', async () => {
    const p = makeClimateProvider({ grid, fetcher: (async () => { throw new Error('no network'); }) as never, noExtremes: true, ecoregions: { label: 'RESOLVE Ecoregions 2017, CC BY 4.0', at: (r, c) => eco.get(`${r}:${c}`) ?? null } });
    const c = await p.envelope(pts);
    expect(c.status).toBe('ok');
    if (c.status !== 'ok') return;
    expect(c.ecoregions).toEqual({ by: [[535, 2]], outside: 1, map: 'RESOLVE Ecoregions 2017, CC BY 4.0' });
    expect(c.ecoregions!.by.reduce((a, [, n]) => a + n, 0) + c.ecoregions!.outside).toBe(c.cells);
  });
  it('without one: no tally', async () => {
    const p = makeClimateProvider({ grid, fetcher: (async () => { throw new Error('no network'); }) as never, noExtremes: true });
    const c = await p.envelope(pts);
    expect(c.status === 'ok' && c.ecoregions).toBeFalsy();
  });
});

describe('r277a 4: the names table is the map', () => {
  const t = JSON.parse(readFileSync('src/lib/dossier/ecoregions.json', 'utf8')) as { source: string; ecoregions: Array<[number, string, number, string]> };
  it('847 records, ids unique, Rock and Ice among them', () => {
    expect(t.ecoregions).toHaveLength(847);
    expect(new Set(t.ecoregions.map((e) => e[0])).size).toBe(847);
    expect(t.ecoregions.find((e) => e[0] === ROCK_AND_ICE)?.[1]).toBe('Rock and Ice');
  });
  it('names letter for letter, Latin-1 read', () => {
    const names = new Set(t.ecoregions.map((e) => e[1]));
    for (const n of ['Alto Paraná Atlantic forests', 'Meseta Central matorral', 'Fynbos shrubland', "Hawai'i tropical high shrublands", 'São Tomé, Príncipe, and Annobón forests']) expect(names.has(n), n).toBe(true);
    expect([...names].some((n) => n.includes('�'))).toBe(false);
  });
  it("the map's own biome names, fourteen and N/A", () => {
    expect(new Set(t.ecoregions.map((e) => e[3])).size).toBe(15);
    expect(t.ecoregions.some((e) => e[3] === 'Deserts & Xeric Shrublands')).toBe(true);
    expect(t.source).toMatch(/CC BY 4\.0/);
  });
});

describe('r277a 5: a coast cell takes the ecoregion covering most of it', () => {
  it('the largest part wins, ties to the lower id', () => {
    expect(largestCover(new Map([[420, 30], [535, 120]]))).toBe(535);
    expect(largestCover(new Map([[535, 50], [420, 50]]))).toBe(420);
  });
  it('one point is enough', () => {
    expect(largestCover(new Map([[535, 1]]))).toBe(535);
  });
  it('Rock and Ice only where no ecoregion touches it, and nothing where nothing does', () => {
    expect(largestCover(new Map([[ROCK_AND_ICE, 300], [535, 2]]))).toBe(535);
    expect(largestCover(new Map([[ROCK_AND_ICE, 3]]))).toBe(ROCK_AND_ICE);
    expect(largestCover(new Map())).toBeNull();
  });
});
