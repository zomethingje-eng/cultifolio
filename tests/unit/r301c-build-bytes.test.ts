/**
 * Round 301 (the coordinator's question of 17 December): a build with the fill off writes the same dossier, byte for byte,
 * as before round 301's hook (BuildOptions.ground, EnvelopeOptions.onUsed, the records' ids and flags kept beside the
 * points in readRecords); and with the fill on, too, since the hook only reads. Each page is built on both paths the hook
 * touches, through a real climate provider over round 277's grid of land cells, so the climate is read (status ok):
 * - GBIF's path (build.ts): Dipcadi-like records in Benin from r72b's fixture fetcher, one carrying dataGeneralizations;
 * - Kew's path (build-kew.ts): r79m's Abelia parvifolia, its records under the key Kew's synonymy gives it.
 * The bytes compared are tests/unit/fixtures/r301c-built.json, written by this file at a92ef4f3 (round 297's interface,
 * round 301's base, before the hook) with R301C_WRITE=1; there the `ground` option is unknown and ignored. Also: the
 * fill is handed the climate's own cells, as many as the page's climate says, and the flags each record carries.
 * Round 356 added one field to a built page, where each record read went (`occurrences.funnel`): it is taken out before the
 * bytes are compared, and held to be there, and the same with the fill off and on. Round 372 added another, the day the
 * typical spot was chosen (`climate.chosen`), and says the spot "close to" the median where it said "nearest": each held here too.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { buildDossier } from '$dossier/build';
import { KewNamesIndex, type KewRow } from '$dossier/kew-names';
import { extraKeysFor, formatExtraKeys, parseExtraKeys, type Usage, type Backbone } from '$dossier/extra-keys';
import { buildKewDossier, type KewSpecies } from '$dossier/build-kew';
import { makeClimateProvider } from '../../src/lib/climate/provider';
import type { GridSource } from '../../src/lib/climate/source';
import type { FetchResult, JsonFetcher } from '../../src/lib/dossier/fetch';
import type { Dossier } from '../../src/lib/dossier/schema';

const FIXTURE = 'tests/unit/fixtures/r301c-built.json';

// Round 277's grid: every cell land, every layer 10, elevation 100.
const header = { v: 1, built: 'test', cell: 0.05, cols: 7200, rows: 3600, north: 90, west: -180, nodata: -32768, bytesPerValue: 2, sources: [], layers: [...['tasmax', 'tasmin', 'tas', 'pr'].flatMap((v) => Array.from({ length: 12 }, (_, i) => ({ id: `${v}_${String(i + 1).padStart(2, '0')}`, var: v, month: i + 1, scale: 0.1, offset: 0, unit: '' }))), { id: 'elev', var: 'elev', scale: 1, offset: 0, unit: 'm' }] } as const;
const buf = () => { const b = new ArrayBuffer(header.layers.length * 2); const dv = new DataView(b); header.layers.forEach((_l, i) => dv.setInt16(i * 2, 100, true)); return b; };
const grid: GridSource = { header: async () => header as never, cell: async (lat: number, lon: number) => { const row = Math.floor((90 - lat) / 0.05), col = Math.floor((lon + 180) / 0.05); return { id: `${row}:${col}`, buf: buf() }; } } as never;
const climate = () => makeClimateProvider({ grid, fetcher: (async () => { throw new Error('no network'); }) as never, noExtremes: true });
const now = () => new Date('2026-12-17T00:00:00Z');
type Got = { page: string; cells: string[]; points: Array<{ key: number; rounded: boolean; search?: boolean }> };

// ---- GBIF's path: r72b's fixture, four records in Benin in three cells, one rounded by its publisher -----------------
const gbifFetcher = (async (url: string) => (/\/distributions/.test(url) ? { status: 'ok', data: { results: [
  { locationId: 'TDWG:BEN', locality: 'Benin', establishmentMeans: 'NATIVE', source: 'World Checklist of Vascular Plants (WCVP), RBG Kew' }
], rangeVia: { kind: 'own', entry: 'Dipcadi viride (L.) Moench', name: 'Dipcadi viride', file: '2026-06-04' }, kewFile: '2026-06-04' } } : /occurrence\/search/.test(url) ? { status: 'ok', data: { results: [
  { key: 9, decimalLatitude: 9.3, decimalLongitude: 2.3, basisOfRecord: 'HUMAN_OBSERVATION', license: 'CC_BY_4_0', coordinateUncertaintyInMeters: 30 },
  { key: 10, decimalLatitude: 9.6, decimalLongitude: 2.4, basisOfRecord: 'HUMAN_OBSERVATION', license: 'CC_BY_4_0', coordinateUncertaintyInMeters: 30 },
  { key: 11, decimalLatitude: 9.9, decimalLongitude: 2.5, basisOfRecord: 'HUMAN_OBSERVATION', license: 'CC_BY_4_0', coordinateUncertaintyInMeters: 30, dataGeneralizations: 'Coordinates rounded to 0.1 degree' },
  { key: 12, decimalLatitude: 9.31, decimalLongitude: 2.31, basisOfRecord: 'HUMAN_OBSERVATION', license: 'CC_BY_4_0', coordinateUncertaintyInMeters: 30 }
], endOfRecords: true, count: 4 } } : /\/species\/1$/.test(url) ? { status: 'ok', data: { key: 1, canonicalName: 'Dipcadi viride', scientificName: 'Dipcadi viride (L.) Moench', authorship: '(L.) Moench', rank: 'SPECIES', taxonomicStatus: 'ACCEPTED', family: 'Asparagaceae' } } : { status: 'none' })) as never;
const buildGbif = async (ground?: (g: Got) => void) => {
  const r = await buildDossier(1, { fetcher: gbifFetcher, builtBy: 'node', now, climate: climate(), skip: ['wikidata', 'wikipedia', 'inat', 'commons', 'openalex', 'gbif.media'], ...(ground ? { ground } : {}) } as never);
  if (!r.ok) throw new Error(`build: ${JSON.stringify(r).slice(0, 300)}`);
  return r.dossier;
};

// ---- Kew's path: r79m's fixture --------------------------------------------------------------------------------------
const K = (id: string, name: string, authors: string, status: string, accepted: string, homotypic = false): KewRow => ({ id, name, authors, status, rank: 'Species', accepted, parent: '', powo: '', ...(homotypic ? { homotypic: true } : {}) });
const idx = new KewNamesIndex();
for (const r of [K('2609490', 'Abelia parvifolia', 'Hemsl.', 'Accepted', '2609490'), K('9000001', 'Linnaea parvifolia', '(Hemsl.) Christenh.', 'Synonym', '2609490', true), K('9000002', 'Abelia koehneana', 'Graebn.', 'Synonym', '2609490'), K('2609000', 'Abelia uniflora', 'R.Br.', 'Accepted', '2609000')]) idx.add(r);
const U = (key: number, label: string, canonical: string, author: string, status: string, parent?: number): Usage => ({ key, parent, status, rank: 'SPECIES', canonical, author, label });
const usages = [U(5599083, 'Abelia parvifolia Hemsl.', 'Abelia parvifolia', 'Hemsl.', 'SYNONYM', 2888001), U(7000001, 'Linnaea parvifolia (Hemsl.) Christenh.', 'Linnaea parvifolia', '(Hemsl.) Christenh.', 'ACCEPTED', 3000), U(7000002, 'Abelia koehneana Graebn.', 'Abelia koehneana', 'Graebn.', 'SYNONYM', 2888001), U(2888001, 'Abelia uniflora R.Br.', 'Abelia uniflora', 'R.Br.', 'ACCEPTED', 3000)];
const bb: Backbone = {
  usagesOf: (w) => usages.filter((u) => u.canonical.toLowerCase() === w),
  usage: (k) => usages.find((u) => u.key === k),
  lineage: (k) => { const u = usages.find((x) => x.key === k); return u && /SYNONYM/.test(u.status) && u.parent ? [k, u.parent] : [k]; },
  under: () => []
};
const page = { key: null, entry: '2609490', id: 'k2609490' };
const parvifolia: KewSpecies = {
  id: '2609490', name: 'Abelia parvifolia', authors: 'Hemsl.', family: 'Caprifoliaceae', genus: 'Abelia', synonyms: [],
  range: [{ locationId: 'TDWG:CHC', locality: 'China South-Central', establishmentMeans: 'NATIVE', source: 'World Checklist of Vascular Plants (WCVP), RBG Kew' }] as KewSpecies['range'], file: '2026-06-04'
};
const rec = (key: number, lat: number, lon: number) => ({ key, taxonKey: 5599083, decimalLatitude: lat, decimalLongitude: lon, year: 2021, countryCode: 'CN', basisOfRecord: 'HUMAN_OBSERVATION', license: 'http://creativecommons.org/licenses/by/4.0/legalcode', datasetKey: 'd1', coordinateUncertaintyInMeters: 30 });
const kewFetcher = (async <T,>(url: string): Promise<FetchResult<T>> => (url.includes('/occurrence/search?taxonKey=5599083') ? { status: 'ok', data: { results: [rec(1, 27.9, 102.3), rec(2, 28.1, 102.9), rec(3, 26.5, 103.1)], endOfRecords: true } as T } : { status: 'skipped', detail: 'not asked here' })) as JsonFetcher;
const keys = parseExtraKeys(formatExtraKeys(extraKeysFor(page, idx, bb, new Set(), new Map()).keys)).filter((k) => k.key === 5599083);
const buildKew = async (ground?: (g: Got) => void) => {
  const r = await buildKewDossier(parvifolia, { builtBy: 'node', now, skip: ['wikidata', 'wikipedia', 'inat', 'commons'] as never, fetcher: kewFetcher, extraKeys: keys, climate: climate(), ...(ground ? { ground } : {}) } as never);
  if (!r.ok) throw new Error(`build: ${JSON.stringify(r).slice(0, 300)}`);
  return (r as { ok: true; dossier: Dossier }).dossier;
};

describe('r301c: the fill off, the same bytes as before the hook; the fill on, the same again', () => {
  it('builds both paths with the fill off and on', async () => {
    const off = { gbif: JSON.stringify(await buildGbif()), kew: JSON.stringify(await buildKew()) };
    const got: Got[] = [];
    const on = { gbif: JSON.stringify(await buildGbif((g) => got.push(g))), kew: JSON.stringify(await buildKew((g) => got.push(g))) };
    if (process.env.R301C_WRITE) writeFileSync(FIXTURE, JSON.stringify(off, null, 1) + '\n');
    const before = JSON.parse(readFileSync(FIXTURE, 'utf8')) as typeof off;
    // Both pages read an ok climate, so the hook's branch ran.
    for (const s of [off.gbif, off.kew]) expect((JSON.parse(s) as Dossier).climate.status).toBe('ok');
    // Round 453: the page under Kew's name is asked for the photographs of the same records, and these hold none.
    const less = (x: typeof off) => Object.fromEntries(Object.entries(x).map(([k, s]) => { const m = /"funnel":\{[^{}]*\},/g; expect(s.match(m), k).toHaveLength(1); const c = /"chosen":\{"on":"2026-12-17","records":\d+,"alike":\d+\},/g; expect(s.match(c), k).toHaveLength(1); const w = 'mean nightly low close to the median across cells'; expect(s.split(w), k).toHaveLength(2); const media = /"gbif\.media":\{"status":"none","at":"[^"]*"\}/; if (k === 'kew') expect(s).toMatch(media); return [k, (k === 'kew' ? s.replace(media, /"gbif\.media":\{[^{}]*\}/.exec(before.kew)![0]) : s).replace(m, '').replace(c, '').replace(w, w.replace('close to', 'nearest'))]; }));
    expect(less(off)).toEqual(before);
    expect(on).toEqual(off);
    if (process.env.R301C_WRITE) return; // at a92ef4f3 the hook is not there to hand anything over
    // The fill is handed the cells the climate rests on, and each record's flags.
    expect(got.map((g) => g.page)).toEqual(['g1', 'k2609490']);
    expect(got[0].cells).toHaveLength((JSON.parse(on.gbif) as Dossier & { climate: { cells: number } }).climate.cells);
    expect(got[1].cells).toHaveLength((JSON.parse(on.kew) as Dossier & { climate: { cells: number } }).climate.cells);
    expect(got[0].points.map((p) => [p.key, p.rounded, p.search])).toEqual([[9, false, true], [10, false, true], [11, true, true], [12, false, true]]);
    expect(got[1].points.every((p) => !p.rounded && p.search)).toBe(true);
  });
});
