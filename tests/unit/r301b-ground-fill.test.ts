/**
 * Round 301: `--fill ground`'s run (scripts/ground/fill.ts, src/lib/dossier/ground-fill.ts) and the maps' readers
 * (scripts/ground/maps.ts, proj.ts), on small made-up files. Proves:
 * 1. a page takes figures only where the climate derived for it is the page's (round 283's rule), and is otherwise "not
 *    asked" with its reason; the tally file is a header naming each map, then one line a page; no page is written;
 * 2. round 300's file of records with rounded coordinates is joined on the GBIF id, and a record's own flag holds too;
 * 3. the run's last line counts the pages tallied, each source's lines and the pages left, by why;
 * 4. the projections give EPSG's own worked example (LAEA Europe) and their origins;
 * 5. a shapefile's polygons are read with their holes, a point in a hole is outside, and the one-degree index finds them;
 * 6. a prepared raster is read by its header, and a file of the wrong size is refused;
 * 7. the climate tells the fill the cells it rests on, the ones its tally counts, and places a point on them as it does;
 * 8. the USGS raster's scanline fill sets exactly the pixels whose centres the even-odd rule puts inside, holes left out,
 *    and a later polygon never takes a pixel an earlier one holds;
 * 9. the shards' entries: the words, nothing where a source has no line (none), 1 where the page was not read or has no
 *    figures (not asked), the counts adding up to the index; a reader read by place refuses to be read by name.
 *
 * On 27396b7d (round 301's base): FAILED (no scripts/ground/).
 */
import { describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { groundRun, loadRounded, OFF_SHIFT, CLASS1, recordClass, readTally, fileLines, RoundedTable, type GroundReader } from '../../scripts/ground/fill';
import { loadWithheldTable, withheldClass } from '../../scripts/ground/withheld';
import { drawnLine, groundEntries, groundParts, type GroundLine } from '../../src/lib/dossier/ground';
import { askedLines, listSpots, listState, GROUND_NO_MAP, LIST_SECTIONS_ALL, NOT_ASKED, NO_ENTRY, type ListEntry } from '../../src/lib/dossier/lists';
type RockTallyLike = { places: number; rounded: number; by: Array<[number, number]>; notMapped: number; offMap: number };
import { albersUsgs, laeaEurope } from '../../scripts/ground/proj';
import { polygonsOf, insidePoly, hitMapOf, soilLayer, egdiMap, NOT_GROUND } from '../../scripts/ground/maps';
import { loadCover, coverTest } from '../../scripts/ground/cover';
import { regionTester, SHAPES_FILE, type ShapesFile } from '../../src/lib/dossier/tdwg-shapes';
import { existsSync } from 'node:fs';
import { unzipSync } from 'fflate';
import { rockTally, OFF_MAP, WITHHELD, type RockMap } from '../../src/lib/dossier/ground';
import { groundWhy } from '../../src/lib/dossier/ground-fill';
import { makeClimateProvider } from '../../src/lib/climate/provider';
import { fillPolygon, type Grid } from '../../scripts/ground/rasterise';
import { groundLoaded, GROUND_LIST_READERS } from '../../scripts/ground/shards';
import { GROUND_CARDS, SOIL_GLOSSARY } from '../../src/lib/dossier/list-cards-ux4';
import { continentOf, EGDI_COVER, EGDI_PARTLY, ULTRAMAFIC_COVER } from '../../src/lib/dossier/ground-covers';
import { regionOf } from '../../src/lib/browse/tdwg';
import type { GridSource } from '../../src/lib/climate/source';

const dir = () => mkdtempSync(join(tmpdir(), 'r301b-'));
const climate = (cells: number, records: number, cell = '10:10') => ({ status: 'ok', cells, records, cell }) as never;

// West of 0 limestone (1), east shale (2).
const halves: RockMap = { at: (_lat, lon) => (lon < 0 ? 1 : 2), name: (c) => ['', 'Limestone', 'Shale'][c] };
const rockReader: GroundReader = { id: 'rock-usgs', label: 'made-up halves', names: halves, read: (i, l) => { (l.rock ??= {})['rock-usgs'] = rockTally(i, halves); } };

describe('r301b 1: the run', () => {
  it('tallies a page whose derived climate is the page\'s, and leaves the others with their reason', () => {
    const d = dir(), tally = join(d, 't.jsonl');
    const run = groundRun({ readers: [rockReader], rounded: new Map(), tally, day: '2026-12-17' });
    const pts = (n: number, lon: number) => Array.from({ length: n }, (_, i) => ({ lat: 0, lon, key: 100 + i + (lon < 0 ? 0 : 50), rounded: false, cell: `c${i}${lon < 0 ? 'w' : 'e'}` }));
    run.sink({ page: 'g1', cells: ['c0w', 'c1w', 'c2w', 'c0e'], points: [...pts(3, -1), ...pts(1, 1)] });
    expect(run.take('g1', { climate: climate(4, 4) }, climate(4, 4)).why).toBeUndefined();
    run.sink({ page: 'g2', cells: ['a'], points: [] });
    expect(run.take('g2', { climate: climate(4, 4) }, climate(5, 4)).why).toBe('cells differ');
    expect(run.take('g3', { climate: climate(4, 4) }, climate(4, 4)).why).toBe('not derived'); // the build gave no cells
    expect(run.take('k4', null, undefined).why).toBe('no climate');
    const t = readTally(tally);
    expect(t.head).toEqual({ v: 1, day: '2026-12-17', maps: { 'rock-usgs': 'made-up halves' }, rounded: 0 });
    expect(t.lines.map((l) => l.key)).toEqual(['g1', 'g2', 'g3', 'k4']);
    expect(t.lines[0].rock!['rock-usgs']).toEqual({ places: 4, rounded: 0, by: [[1, 3], [2, 1]], notMapped: 0, offMap: 0 });
    expect(run.end()).toBe('--fill ground: 4 pages read, 1 tallied; lines: rock-usgs 1; left without figures: 1 no climate, 1 not derived, 1 cells differ.');
  });
  it('follows round 283\'s checks in their order', () => {
    expect(groundWhy({ climate: { status: 'ok', coarse: true } as never }, climate(1, 1), true)).toBe('coarse');
    expect(groundWhy({ climate: climate(4, 4) }, climate(4, 5), true)).toBe('records differ');
    expect(groundWhy({ climate: climate(4, 4) }, climate(4, 4, '1:1'), true)).toBe('typical cell differs');
    expect(groundWhy({ climate: climate(4, 4) }, climate(4, 4), true)).toBeNull();
  });
});

describe('r301b 2: rounded coordinates', () => {
  it('reads round 300\'s file by its first field and its field, its # lines and header allowed, and refuses a line with no id', () => {
    const d = dir();
    writeFileSync(join(d, 'a.tsv'), '# round 300\'s habitat pass: GBIF download 0006111\ngbifID\tpage\tfield\tvalue\n101\tg1\tdataGeneralizations\tIFBL 1km\n102\tg1\tinformationWithheld\tLibre acceso\n');
    expect([...loadRounded(join(d, 'a.tsv'))].map(([k, x]) => [k, x & 7])).toEqual([[101, WITHHELD.dataGeneralizations], [102, WITHHELD.informationWithheld]]);
    // Several files, one map: round 300 writes the archive's and the SQL download's apart; a record with both, both bits.
    writeFileSync(join(d, 'c.tsv'), 'gbifID\tpage\tfield\n102\tg9\tdataGeneralizations\n103\tg9\n');
    expect([...loadRounded([join(d, 'a.tsv'), join(d, 'c.tsv')])].sort((a, b) => a[0] - b[0]).map(([k, x]) => [k, x & 7])).toEqual([[101, 1], [102, 3], [103, WITHHELD.unnamed]]);
    writeFileSync(join(d, 'b.csv'), '101,g1\nx,g2\n');
    expect(() => loadRounded(join(d, 'b.csv'))).toThrow(/does not begin with a GBIF id/);
  });
  it('leaves out a record the file names, and one whose own record says so', () => {
    const d = dir(), tally = join(d, 't.jsonl');
    const run = groundRun({ readers: [rockReader], rounded: new Map([[1, WITHHELD.informationWithheld]]), tally, day: '2026-12-17' });
    run.sink({ page: 'g1', cells: ['a', 'b', 'c'], points: [{ lat: 0, lon: -1, key: 1, rounded: false, cell: 'a' }, { lat: 0, lon: -1, key: 2, rounded: true, withheld: 3, search: true, cell: 'b' }, { lat: 0, lon: 1, key: 3, rounded: false, cell: 'c' }] });
    const line = run.take('g1', { climate: climate(3, 3) }, climate(3, 3));
    expect(line.rock!['rock-usgs']).toEqual({ places: 1, rounded: 2, by: [[2, 1]], notMapped: 0, offMap: 0 });
    // Which path each record took, and how its rounding was known: said on the line for the dry run's record.
    // And by which field, kept apart (both on one record counted once, as both).
    expect(line.via).toEqual({ search: 1, download: 2, ownField: 1, fromFile: 1, left: { dataGeneralizations: 0, informationWithheld: 1, both: 1, unnamed: 0 } });
    expect(JSON.parse(readFileSync(tally, 'utf8').split('\n')[0]).rounded).toBe(1);
  });
});

describe('r301b 4: the projections', () => {
  it('gives EPSG\'s worked example for LAEA Europe and each origin', () => {
    const [x, y] = laeaEurope(50, 5); // EPSG Guidance Note 7-2, 1.3.11: 3962799.45 m E, 2999718.85 m N
    expect(x).toBeCloseTo(3962799.45, 1);
    expect(y).toBeCloseTo(2999718.85, 1);
    expect(laeaEurope(52, 10).map((v) => Math.round(v))).toEqual([4321000, 3210000]);
    expect(albersUsgs(23, -96).map((v) => Math.abs(Math.round(v)))).toEqual([0, 0]);
    const [ax] = albersUsgs(40, -90);
    expect(ax).toBeGreaterThan(0);
  });
});

/** A one-record shapefile of polygons: a ring and, inside it, a hole. */
function shp(rings: Array<Array<[number, number]>>): Buffer {
  const pts = rings.flat(), parts = rings.length;
  const content = 44 + 4 * parts + 16 * pts.length;
  const b = Buffer.alloc(100 + 8 + content);
  b.writeInt32BE(9994, 0); b.writeInt32BE((100 + 8 + content) / 2, 24); b.writeInt32LE(1000, 28); b.writeInt32LE(5, 32);
  b.writeInt32BE(1, 100); b.writeInt32BE(content / 2, 104);
  const o = 108, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  b.writeInt32LE(5, o); [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].forEach((v, i) => b.writeDoubleLE(v, o + 4 + 8 * i));
  b.writeInt32LE(parts, o + 36); b.writeInt32LE(pts.length, o + 40);
  let start = 0;
  rings.forEach((r, i) => { b.writeInt32LE(start, o + 44 + 4 * i); start += r.length; });
  pts.forEach(([x, y], i) => { b.writeDoubleLE(x, o + 44 + 4 * parts + 16 * i); b.writeDoubleLE(y, o + 44 + 4 * parts + 16 * i + 8); });
  return b;
}

describe('r301b 5: polygons', () => {
  const polys = polygonsOf(shp([[[-80, 10], [-80, 14], [-76, 14], [-76, 10], [-80, 10]], [[-79, 11], [-77, 11], [-77, 13], [-79, 13], [-79, 11]]]));
  it('reads the rings and keeps a hole a hole', () => {
    expect(polys).toHaveLength(1);
    expect(insidePoly(polys[0], -79.5, 10.5)).toBe(true);
    expect(insidePoly(polys[0], -78, 12)).toBe(false);
    expect(insidePoly(polys[0], -70, 12)).toBe(false);
  });
  it('finds a polygon from any of the squares it covers', () => {
    // The cover is given, never read off the polygons' box (the coordinator, 17 December).
    const m = hitMapOf(polys, (_lat, lon) => lon < -77.5);
    expect([m.hit(13.5, -76.5), m.hit(12, -78), m.hit(0, 0)]).toEqual([true, false, false]);
    expect([m.covers!(12, -78), m.covers!(13.5, -76.5)]).toEqual([true, false]);
  });
});

describe('r301b 6: prepared rasters', () => {
  it('reads the soil grid by its header, the sea as no value, and refuses a file of the wrong size', () => {
    const d = dir();
    const h = { v: 1, cell: 0.05, cols: 7200, rows: 3600, north: 90, west: -180, scale: 0.1, nodata: -32768, built: '2026-12-17T00:00:00Z', source: { file: 'SBIO6.tif', sha256: 'd7676f0c'.padEnd(64, '0') } };
    writeFileSync(join(d, 'soiltemp-005.json'), JSON.stringify(h));
    const b = Buffer.alloc(7200 * 3600 * 2);
    b.writeInt16LE(-123, (10 * 7200 + 20) * 2);
    b.writeInt16LE(-32768, (10 * 7200 + 21) * 2);
    writeFileSync(join(d, 'soiltemp-005.i16'), b);
    const l = soilLayer(d)!;
    expect(l.at(10, 20)).toBeCloseTo(-12.3, 6);
    expect(l.at(10, 21)).toBeNull();
    expect(l.at(-1, 0)).toBeNull();
    writeFileSync(join(d, 'soiltemp-005.i16'), Buffer.alloc(10));
    expect(() => soilLayer(d)).toThrow(/not 51840000/);
    expect(soilLayer(join(d, 'none'))).toBeNull();
  });
  it('reads the EGDI raster, its gaps off the map and water not mapped', () => {
    const d = dir();
    mkdirSync(d, { recursive: true });
    // Two by two pixels of 1 km from the LAEA origin's north-west: classes 3 (a rock), 9 (water), 0 (a gap), 3.
    const [x, y] = laeaEurope(52, 10);
    writeFileSync(join(d, 'egdi-250m.json'), JSON.stringify({ v: 1, cols: 2, rows: 2, x0: x - 1000, y0: y + 1000, res: 1000, built: '2026-12-17', source: { file: 'egdi.tif', sha256: 'c'.repeat(64) }, classes: { 3: 'granite', 9: 'water body' }, notRock: [9] }));
    writeFileSync(join(d, 'egdi-250m.u8'), Buffer.from([3, 9, 0, 3]));
    const m = egdiMap(d)!;
    expect(m.at(52.004, 9.995)).toBe(3); // north-west pixel
    expect(m.at(52.004, 10.005)).toBe(0); // north-east: water, not mapped
    expect(m.at(51.996, 9.995)).toBe(OFF_MAP); // south-west: a gap
    expect(m.at(40, 10)).toBe(OFF_MAP); // off the raster
    expect(m.name(3)).toBe('granite');
  });
});

describe('r301b 7: the climate hands over its cells', () => {
  // Round 277's grid of land cells (every layer 10, elevation 100).
  const header = { v: 1, built: 'test', cell: 0.05, cols: 7200, rows: 3600, north: 90, west: -180, nodata: -32768, bytesPerValue: 2, sources: [], layers: [...['tasmax', 'tasmin', 'tas', 'pr'].flatMap((v) => Array.from({ length: 12 }, (_, i) => ({ id: `${v}_${String(i + 1).padStart(2, '0')}`, var: v, month: i + 1, scale: 0.1, offset: 0, unit: '' }))), { id: 'elev', var: 'elev', scale: 1, offset: 0, unit: 'm' }] } as const;
  const buf = () => { const b = new ArrayBuffer(header.layers.length * 2); const dv = new DataView(b); header.layers.forEach((_l, i) => dv.setInt16(i * 2, 100, true)); return b; };
  const grid: GridSource = { header: async () => header as never, cell: async (lat: number, lon: number) => { const row = Math.floor((90 - lat) / 0.05), col = Math.floor((lon + 180) / 0.05); return { id: `${row}:${col}`, buf: buf() }; } } as never;
  it('gives the cells the climate counts, and the rule that places a point on them', async () => {
    const p = makeClimateProvider({ grid, fetcher: (async () => { throw new Error('no network'); }) as never, noExtremes: true });
    let got: { cells: string[]; at: string } | null = null;
    const c = await p.envelope([[20.01, -99.99], [20.02, -99.98], [20.11, -99.99], [20.21, -99.99]], { onUsed: (cells, cellOf) => { got = { cells, at: cellOf(20.02, -99.98) }; } });
    expect(c.status).toBe('ok');
    if (c.status !== 'ok' || !got) throw new Error('no cells handed over');
    const g = got as { cells: string[]; at: string };
    expect(g.cells).toHaveLength(c.cells);
    expect(new Set(g.cells).size).toBe(c.cells);
    expect(g.cells).toContain(g.at);
    expect(g.at).toBe(`${Math.floor((90 - 20.02) / 0.05)}:${Math.floor((-99.98 + 180) / 0.05)}`);
  });
});

describe('r301b 8: the scanline fill', () => {
  // An irregular ring with a hole, drawn on 1 m pixels from (0, 40) to (40, 0).
  const outer: Array<[number, number]> = [[2.3, 3.1], [37.2, 5.7], [30.4, 21.9], [38.6, 36.2], [6.1, 33.3], [12.7, 18.4], [2.3, 3.1]];
  const hole: Array<[number, number]> = [[15.2, 8.4], [25.9, 9.1], [20.3, 16.8], [15.2, 8.4]];
  const xy = [...outer, ...hole].flat();
  const starts = [0, outer.length];
  it('sets the pixels whose centres are inside, and no other', () => {
    const g: Grid = { cols: 40, rows: 40, x0: 0, y0: 40, res: 1, px: new Uint16Array(1600) };
    const set = fillPolygon(g, starts, xy, 7);
    const poly = { box: [0, 0, 40, 40] as [number, number, number, number], starts: [...starts, outer.length + hole.length], xy: Float64Array.from(xy) };
    let inside = 0;
    for (let r = 0; r < 40; r++) for (let c = 0; c < 40; c++) {
      const want = insidePoly(poly, c + 0.5, 40 - (r + 0.5));
      if (want) inside++;
      expect(g.px[r * 40 + c], `pixel ${r}, ${c}`).toBe(want ? 7 : 0);
    }
    expect(set).toBe(inside);
    expect(g.px[(40 - 12) * 40 + 20]).toBe(0); // in the hole
  });
  it('keeps the first polygon where a second covers it', () => {
    const g: Grid = { cols: 10, rows: 10, x0: 0, y0: 10, res: 1, px: new Uint16Array(100) };
    expect(fillPolygon(g, [0], [0, 0, 5, 0, 5, 10, 0, 10, 0, 0], 1)).toBe(50);
    expect(fillPolygon(g, [0], [3, 0, 10, 0, 10, 10, 3, 10, 3, 0], 2)).toBe(50);
    expect([g.px[4], g.px[5]]).toEqual([1, 2]);
  });
});

describe('r301b 9: the shards\' entries', () => {
  const ds = GROUND_CARDS.map((card) => ({ card, reader: GROUND_LIST_READERS.find((r) => r.id === card.id)! }));
  it('words, none and not asked, for every page of the index', () => {
    const lines = [
      { key: 'g1', soil: { places: 5, p10: -3, p50: -1, p90: 2 }, rock: { 'rock-usgs': { places: 5, rounded: 0, by: [[1, 4], [2, 1]] as Array<[number, number]>, notMapped: 0, offMap: 0 }, 'rock-egdi': { places: 5, rounded: 0, by: [], notMapped: 0, offMap: 5 } }, hit: { 'rock-ultramafic': { records: 9, hits: 0, rounded: 0 } } },
      { key: 'k2', why: 'coarse' as const }
    ];
    const byWhy = {} as Record<string, Record<number, number>>;
    const loaded = groundLoaded(ds, lines, { 'rock-usgs': halves, 'rock-egdi': halves }, [{ key: 'g1' }, { key: 'k2' }, { key: 'g3' }], byWhy);
    const by = Object.fromEntries(loaded.map((l) => [l.id, l]));
    expect(by['soil-temperature'].entries.get('g1')).toBe('median {\u22121.0\u00a0°C|30.2\u00a0°F} across its 5 places · 10th to 90th percentile {\u22123.0 to 2.0\u00a0°C|26.6 to 35.6\u00a0°F}');
    expect(by['rock-usgs'].entries.get('g1')).toBe('Of its 5 places inside the map’s cover: limestone under 4. 1 other rock type under the rest\nlimestone under 4 of 5 places');
    expect(by['rock-egdi'].entries.get('g1')).toBe(20); // every place off the map: not asked, outside
    // Read, no record on the map: round 323 (reply 38, part 4) stores 51, "under none of its records"; still none, nothing drawn.
    expect(by['rock-ultramafic'].entries.get('g1')).toBe(51);
    expect(by['rock-ultramafic'].count).toMatchObject({ taken: 0, none: 1, notAsked: 2 });
    expect(byWhy['rock-ultramafic']).toEqual({ 1: 1, 26: 1, 51: 1 });
    for (const l of loaded) {
      expect(l.entries.get('k2'), l.id).toBe(26); // its climate is of areas (round 301b, reply 16 part 3)
      expect(l.entries.get('g3'), l.id).toBe(1);
      expect(l.count.taken + l.count.none + l.count.notAsked + l.count.notMatched + l.count.notShown, l.id).toBe(3);
      expect(byWhy[l.id][26], l.id).toBe(1);
    }
    // A code is never counted as taken: EGDI's outside (20) and the code of areas (26) and the page not read (1) are not asked.
    expect(by['rock-egdi'].count).toMatchObject({ taken: 0, notAsked: 3, notShown: 0 });
    expect(byWhy['rock-egdi']).toEqual({ 1: 1, 20: 1, 26: 1 });
    expect(by['rock-usgs'].count).toMatchObject({ taken: 1, notAsked: 2 });
  });
  it('a reader by place is never read by name', () => {
    expect(() => GROUND_LIST_READERS[0].rows('x')).toThrow(/read by place/);
  });
});

// r301b 10 runs everywhere but its fourth test, which reads geodatabase_Americas.zip and runs only where the archive is on
// disk (the PC; bulk\data1 is not in the repository). GitHub's runners therefore do not check that every one of the
// dataset's 1,617 polygons has a point in the cover file's regions: a cover file changed without the archive at hand is
// checked there only for its codes and the points named here. Run it on the PC after any change to the cover file.
describe('r301b 10: source 19\'s cover and the classes that are no ground', () => {
  const cover = loadCover('scripts/ground/ultramafic-cover.txt');
  const regions = regionTester(JSON.parse(readFileSync(SHAPES_FILE, 'utf8')) as ShapesFile);
  const inCover = coverTest(cover, regions);
  it('lists the README\'s ten source maps as level-3 regions, and none of the regions ruled out', () => {
    expect(cover.size).toBe(96);
    expect(new Set([...cover.values()].map((s) => s.slice(0, s.indexOf(']') + 1)))).toEqual(new Set(['[1]', '[2]', '[3]', '[4]', '[5]', '[6]', '[7]', '[8]', '[9]', '[10]']));
    for (const out of ['ASK', 'HAW', 'BLZ', 'HON', 'ELS', 'NIC', 'PAN', 'HAI', 'JAM', 'BAH', 'LEE', 'WIN', 'GNL', 'MXI', 'GAL', 'FAL', 'TRT']) expect(cover.has(out), out).toBe(false);
    for (const inn of ['MXN', 'PER', 'URU', 'GUY', 'SUR', 'PAR', 'CUB', 'DOM', 'PUE', 'QUE', 'CAL']) expect(cover.has(inn), inn).toBe(true);
  });
  it('tests a point by the region whose shape holds it: Hispaniola split, Alaska and Panama out', () => {
    expect(inCover(18.47, -69.9)).toBe(true); // Santo Domingo
    expect(inCover(18.54, -72.34)).toBe(false); // Port-au-Prince
    expect(inCover(61.22, -149.9)).toBe(false); // Anchorage
    expect(inCover(8.98, -79.52)).toBe(false); // Panama City
    expect(inCover(-12.05, -77.04)).toBe(true); // Lima: South America, by the continent's map
    expect(inCover(37.77, -122.42)).toBe(true); // San Francisco
    expect(inCover(51.5, -0.13)).toBe(false); // London
  });
  it('refuses a code that is no level-3 region, and one listed twice', () => {
    const d = dir();
    writeFileSync(join(d, 'a.txt'), '# x\nXXX\t[1] nowhere\n');
    expect(() => loadCover(join(d, 'a.txt'))).toThrow(/not a TDWG level-3 region/);
    writeFileSync(join(d, 'b.txt'), 'GUA\t[1] a\nGUA\t[1] b\n');
    expect(() => loadCover(join(d, 'b.txt'))).toThrow(/listed twice/);
  });
  // Every polygon of the dataset lies in the cover (a polygon outside would show the cover is wrong): read where the
  // archive is on disk (bulk\data1 is not in the repository), so on the PC and not on GitHub's runners.
  const zip = ['bulk', '../Cultifolio v3/bulk'].map((b) => join(b, 'data1', '19-ultramafic-americas', 'geodatabase_Americas.zip')).find((f) => existsSync(f));
  it.skipIf(!zip)('every polygon of geodatabase_Americas.zip has a point in the cover', () => {
    const z = unzipSync(readFileSync(zip!), { filter: (f) => f.name.endsWith('serp_comb_americas.shp') });
    const m = Object.values(z)[0];
    const polys = polygonsOf(Buffer.from(m.buffer, m.byteOffset, m.byteLength));
    expect(polys.length).toBeGreaterThan(1500);
    const outside = polys.filter((p) => { for (let i = 0; i < p.xy.length; i += 2) if (inCover(p.xy[i + 1], p.xy[i])) return false; return true; });
    expect(outside.map((p) => [p.xy[1], p.xy[0]])).toEqual([]);
  });
  it('counts water, ice, a glacier and a dam as no ground, by whole words', () => {
    for (const w of ['Water', 'Ice', 'Dam', 'glacier ice']) expect(NOT_GROUND.test(w), w).toBe(true);
    for (const r of ['non clastic siliceous sedimentary rock', 'Pumice', 'Melange', 'Amsterdam Formation', 'Icelandite']) expect(NOT_GROUND.test(r), r).toBe(false);
  });
});

describe('r301b 11: step 2, the table of withheld wordings (the reviewer\'s reply 13)', () => {
  const table = loadWithheldTable('tests/unit/fixtures/r301-withheld-table.tsv');
  const TAXREF = 'Taxon initialement rattaché au référentiel TAXREF v5 n\'ayant pas subit de modifications depuis / taxon initially attached to the Taxonomic repository TAXREF v5. This taxon hasn\'t undergone changes since';
  it('reads a wording against the two lists, rounded first, an unknown wording rounded, "é" matched from a file', () => {
    expect(withheldClass(table, TAXREF)).toBe(2);
    expect(withheldClass(table, TAXREF.toUpperCase())).toBe(2); // "RATTACHÉ" lower-cased is the file's "rattaché"
    expect(withheldClass(table, '  Libre acceso ')).toBe(2);
    expect(withheldClass(table, 'Libre acceso; coordinates generalized to 10 km')).toBe(1); // both: rounded, checked first
    expect(withheldClass(table, 'Géographie soumise à floutage à la demande du producteur')).toBe(1);
    expect(withheldClass(table, 'One or more of location, time, personally identifiable and/or other information withheld.')).toBe(1);
    expect(withheldClass(table, 'Location of the herbarium sheet')).toBe(3); // "location" alone is neither
    expect(withheldClass(table, 'see metadata')).toBe(3);
    expect(withheldClass(table, undefined)).toBe(3);
  });
  it('keeps a record only when every wording it carries is "not the place"', () => {
    const v = [...loadRounded('tests/unit/fixtures/r301-withheld.tsv', { table })].sort((a, b) => a[0] - b[0]);
    expect(v.map(([k, x]) => [k, recordClass(x)])).toEqual([
      [201, 2], // TAXREF's sentence in capitals
      [202, 1], // TAXREF's, and the producer's blur ("Géographie … floutage") in the other field
      [203, 2], // "  Libre acceso  "
      [204, 2], // "Libre acceso, salvo la localidad": holds "libre acceso" and no pattern of the first list
      [205, 3] // no field named
    ]);
  });
  it('reads the real table: 24 patterns rounded, 24 not the place, every count given', () => {
    const real = loadWithheldTable('scripts/ground/withheld-table.tsv');
    expect([real.rounded.length, real.notPlace.length]).toEqual([24, 24]);
    expect(real.rounded).toContainEqual({ kind: 'holds', parts: ['location', 'not given'] });
    const lines = readFileSync('scripts/ground/withheld-table.tsv', 'utf8').split('\n').filter((l) => l && !l.startsWith('#'));
    for (const l of lines) expect(l.split('\t')[4], l).toMatch(/^\d+$/);
    expect(withheldClass(real, TAXREF)).toBe(2);
  });
  it('refuses a line of no class, no kind, no reason, in capitals, parts on a kind but holds, or a date not so written', () => {
    const d = dir();
    for (const [name, text] of [['a', 'rounded\tholds\tgrid\n'], ['b', 'maybe\tholds\tgrid\twhy\t1\n'], ['c', 'rounded\tholds\tGrid\twhy\t1\n'],
      ['d', 'rounded\tgrid\twhy\t1\n'], ['e', 'rounded\tnear\tgrid\twhy\t1\n'], ['f', 'rounded\twhole\ta + b\twhy\t1\n'],
      ['g', 'not the place\tdate\t1/1/2018\twhy\t1\n'], ['h', 'rounded\twhole\t na\twhy\t1\n']]) {
      writeFileSync(join(d, name), text);
      expect(() => loadWithheldTable(join(d, name)), name).toThrow();
    }
  });
  const run = (t: typeof table | null) => {
    const d = dir(), tally = join(d, 't.jsonl');
    const r = groundRun({ readers: [rockReader], rounded: loadRounded('tests/unit/fixtures/r301-withheld.tsv', { table: t }), tally, day: '2026-12-17', table: t });
    r.sink({ page: 'g1', cells: ['a', 'b', 'c', 'd', 'e'], points: [
      { lat: 0, lon: -1, key: 201, rounded: false, cell: 'a' }, // from the file: class 2
      { lat: 0, lon: -1, key: 202, rounded: false, cell: 'b' }, // from the file: class 1
      { lat: 0, lon: 1, key: 9, rounded: true, withheld: 2, values: { informationWithheld: 'Libre acceso' }, search: true, cell: 'c' }, // its own field: class 2
      { lat: 0, lon: 1, key: 8, rounded: true, withheld: 1, values: { dataGeneralizations: 'see metadata' }, search: true, cell: 'd' }, // class 3
      { lat: 0, lon: 1, key: 10, rounded: false, cell: 'e' }
    ] });
    return r.take('g1', { climate: climate(5, 5) }, climate(5, 5));
  };
  it('keeps two tallies on both paths, draws the table\'s, and counts the records in each class', () => {
    const line = run(table);
    expect(line.rock!['rock-usgs']).toEqual({ places: 1, rounded: 4, by: [[2, 1]], notMapped: 0, offMap: 0 });
    expect(line.byTable).toEqual({ in: 2, rock: { 'rock-usgs': { places: 3, rounded: 2, by: [[2, 2], [1, 1]], notMapped: 0, offMap: 0 } } });
    expect(drawnLine(line).rock!['rock-usgs']).toEqual(line.byTable!.rock!['rock-usgs']);
    expect(line.via!.classes).toEqual({ rounded: 1, notPlace: 2, neither: 1 });
  });
  it('never changes the presence tally, and an empty table draws what presence does', () => {
    const none = run(null), empty = run({ rounded: [], notPlace: [] }), full = run(table);
    expect(full.rock).toEqual(none.rock);
    expect(empty.rock).toEqual(none.rock);
    expect(empty.byTable).toBeUndefined();
    expect(drawnLine(empty)).toEqual(empty);
    expect(empty.via!.classes).toEqual({ rounded: 0, notPlace: 0, neither: 4 });
  });
});

describe('r301b 12: round 300\'s files streamed, not held as one string', () => {
  it('reads lines across chunk edges, an "é" split between two chunks included', () => {
    const d = dir();
    writeFileSync(join(d, 'a.tsv'), 'ab\r\ncdé\nfg\n\nhij');
    for (const chunk of [1, 2, 3, 4, 7, 64]) expect([...fileLines(join(d, 'a.tsv'), chunk)], String(chunk)).toEqual(['ab', 'cdé', 'fg', '', 'hij']);
  });
  it('gives the same table at any chunk size, ids merged across lines and files', () => {
    const big = 4_999_999_999_999; // above 2^32
    const d = dir();
    writeFileSync(join(d, 'a.tsv'), `# x\ngbifID\tpage\tfield\tvalue\n7\tg1\tinformationWithheld\tLibre acceso\n${big}\tg2\tdataGeneralizations\tIFBL 1km\n7\tg1\tdataGeneralizations\tcoordinates generalized\n`);
    writeFileSync(join(d, 'b.tsv'), `gbifID\tpage\tfield\tvalue\n3\tg1\tinformationWithheld\tsee metadata\n${big}\tg2\tinformationWithheld\tsee metadata\n`);
    const table = loadWithheldTable('tests/unit/fixtures/r301-withheld-table.tsv');
    const want = [[3, 2 | (2 << OFF_SHIFT)], [7, 3 | (1 << OFF_SHIFT) | CLASS1], [big, 3 | (3 << OFF_SHIFT)]];
    for (const chunk of [5, 13, 1 << 20]) {
      const t = loadRounded([join(d, 'a.tsv'), join(d, 'b.tsv')], { table, chunk });
      expect([...t], String(chunk)).toEqual(want);
      expect(t.size).toBe(3);
      expect(t.get(big)).toBe(want[2][1]);
      expect(t.get(5)).toBeUndefined();
    }
  });
  it('holds a million ids and finds each', () => {
    const t = new RoundedTable(16);
    for (let i = 1_000_000; i > 0; i--) t.add(i * 4099, i % 7);
    t.seal();
    expect(t.size).toBe(1_000_000);
    for (const i of [1, 2, 500_000, 1_000_000]) expect(t.get(i * 4099)).toBe(i % 7);
    expect(t.get(4100)).toBeUndefined();
  });
  it('refuses loudly an id x 128 could not hold exactly, and an id that is no number: never rounded', () => {
    const t = new RoundedTable();
    expect(() => t.add(2 ** 46, 1)).toThrow(/below 2\^46/);
    expect(() => t.add(-1, 1)).toThrow(/out of range/);
    expect(() => t.add(1.5, 1)).toThrow(/out of range/);
    t.add(2 ** 46 - 1, 1);
    expect(t.seal().get(2 ** 46 - 1)).toBe(1);
    const d = dir();
    writeFileSync(join(d, 'a.tsv'), 'gbifID\tpage\tfield\n99999999999999999\tg1\tdataGeneralizations\n');
    expect(() => loadRounded(join(d, 'a.tsv'))).toThrow(/out of range/);
    writeFileSync(join(d, 'b.tsv'), 'gbifID\tpage\tfield\n12\tg1\tdataGeneralizations\n12a\tg1\tdataGeneralizations\n');
    expect(() => loadRounded(join(d, 'b.tsv'))).toThrow(/does not begin with a GBIF id/);
  });
});

describe('r301b 13: step 3, the reviewer\'s reply 16, part 1: a test a row added to the table', () => {
  const real = loadWithheldTable('scripts/ground/withheld-table.tsv');
  const is = (w: string, c: 1 | 2 | 3) => expect(withheldClass(real, w), w).toBe(c);
  it('rounds the eight wordings added to "rounded"', () => {
    is('Coordinates UTM 1x1 km', 1);
    is('Coordinates were not provided', 1); // "coordinat"
    is('Locality information is sensitive', 1); // "localit"
    is('Localidad suprimida', 1); // "localidad" (and "localit")
    is('La ubicación no es provista por ser especie amenazada', 1); // "ubicaci"
    is('Location of the herbarium sheet', 1); // "location", alone now
    is('Undisclosed', 1);
    is('Available upon request', 1);
    // His check: rounded is tested first, so a wording that also withholds a person's name is rounded by "utm"
    is('Identity of observers is whithheld. Only one record provided by UTM 1x1 km', 1);
  });
  it('keeps the whole wordings, and only when whole', () => {
    for (const w of ['NA', 'n/a', ' No ', 'None', 'Gift', 'Purchase', 'Donation', 'Staff collection']) is(w, 2);
    is('No coordinates', 1); // not whole, and "coordinat" is rounded
    is('none given', 3); // not whole, in neither list
    is('Gift of the collector', 3);
  });
  it('keeps a whole date of digits and two slashes, and nothing more', () => {
    for (const w of ['1/1/2018', ' 12/31/1999 ', '2018/1/1']) is(w, 2);
    for (const w of ['1/1', '1-1-2018', '1/1/2018 collected', 'a/b/c']) is(w, 3);
  });
  it('keeps the accession notes by how they begin', () => {
    is('[Acquisition: purchased from a nursery 1998]', 2);
    is('Permit: 2019-44', 2);
    is('Name checked by D. Smith', 2);
    is('No permit: given', 3); // "permit:" not at the beginning
    is('[Acquisition: locality withheld]', 1); // rounded first
  });
  it('keeps the two that say nothing was withheld, a count withheld, and the two whole person wordings', () => {
    is('No se retuvo información', 2);
    is('Sin restricción', 2);
    is('Species abundance', 2);
    is('Species abundance and location', 1);
    is('Personally identifiable information withheld.', 2);
    is('Personally identifiable information withheld', 3); // whole means whole: no full stop, not this row
  });
  it('keeps the wordings that hold a person or an event\'s link withheld', () => {
    is('Collector identity withheld', 2);
    is('Identidad de los colectores reservada', 2);
    is('recordedBy identifiedBy information withheld', 2);
    is('Identifier obsfucation applied', 2); // the source's spelling
    is('Collector identity and locality withheld', 1); // rounded first
  });
  it('leaves "see metadata" rounded tonight (class 3)', () => is('see metadata', 3));
});

describe('r301b 14: round 301b, the five states (the reviewer\'s reply 16, parts 2 and 3)', () => {
  const ds = GROUND_CARDS.map((card) => ({ card, reader: GROUND_LIST_READERS.find((r) => r.id === card.id)! }));
  // As drawn once shown: the cards with shown set, read at their own versions.
  const shown = GROUND_CARDS.map((c) => ({ ...c, shown: true }));
  const asked = (entries: Record<string, ListEntry>) => askedLines({ cards: shown, now: { v: 1, set: 'open', read: 'r301b-test', day: '2026-12-17', shards: 256, sources: shown.map((c) => ({ id: c.id, version: c.version })) }, entries }, LIST_SECTIONS_ALL);
  it('every card passes the card checks once shown (rows, parts, credit)', () => expect(asked({}).map((l) => l.id)).toEqual(GROUND_CARDS.map((c) => c.id)));
  it('says each page left in its own words, and a rounded-only page is not shown and counted so', () => {
    const lines: GroundLine[] = [
      { key: 'a', why: 'not derived' }, { key: 'b', why: 'no climate' }, { key: 'c', why: 'coarse' }, { key: 'd', why: 'records differ' },
      { key: 'e', soil: null, rock: { 'rock-usgs': { places: 0, rounded: 3, by: [], notMapped: 0, offMap: 0 } }, hit: { 'rock-ultramafic': { records: 0, hits: 0, rounded: 3 } } }
    ];
    const byWhy = {} as Record<string, Record<number, number>>;
    const loaded = groundLoaded(ds, lines, { 'rock-usgs': halves }, lines.map((l) => ({ key: l.key })), byWhy);
    const usgs = loaded.find((l) => l.id === 'rock-usgs')!;
    const says = (key: string) => asked({ 'rock-usgs': usgs.entries.get(key)! }).find((l) => l.id === 'rock-usgs')!.says;
    expect(says('a')).toBe('not asked: its records are not in the download that was read');
    expect(says('b')).toBe('not asked: the page has no habitat climate, so there are no places to read a map at');
    expect(says('c')).toBe('not asked: its climate is read across its native areas, not at recorded places');
    expect(says('d')).toBe('not asked: its places could not be read again in this pass');
    expect(says('e')).toBe('not shown: every record at its places has rounded coordinates');
    expect(usgs.count).toMatchObject({ notAsked: 4, notShown: 1, taken: 0 });
    expect(byWhy['rock-usgs']).toEqual({ 22: 1, 24: 1, 25: 1, 26: 1, 38: 1 });
    for (const k of 'abcde') expect(says(k)).not.toMatch(/no (ultramafic )?rock/);
  });
  it('the ultramafic line counts inside the cover, says those outside, and under the floor is "no entry" in its words', () => {
    const e = groundEntries({ key: 'u', hit: { 'rock-ultramafic': { records: 141, hits: 21, rounded: 0, outside: 12 } } }, {});
    const [line, fact] = groundParts(e['rock-ultramafic'] as string);
    expect(line).toBe('Mapped ultramafic rock under 21 of its 141 records with exact coordinates inside the map’s cover. 12 more of its records lie outside the cover');
    expect(fact).toBe('ultramafic rock under 21 of 141 records');
    const under = groundEntries({ key: 'u', hit: { 'rock-ultramafic': { records: 141, hits: 2, rounded: 0, outside: 12 } } }, {});
    expect(under['rock-ultramafic']).toBeUndefined();
    expect(asked({}).find((l) => l.id === 'rock-ultramafic')!.says).toBe('no entry: mapped ultramafic rock under fewer than a tenth of its records');
    // Outside the cover entirely: not asked, in the card's words (part 2), never "no ultramafic rock".
    const out = groundEntries({ key: 'u', hit: { 'rock-ultramafic': { records: 0, hits: 0, rounded: 0, outside: 9 } } }, {});
    expect(asked(out as Record<string, ListEntry>).find((l) => l.id === 'rock-ultramafic')!.says).toBe('not asked: its places lie outside the map’s cover, the 96 regions of the Americas listed on the data page');
  });
  it('a map\'s own line, three cases and no fourth (the reviewer\'s reply 26)', () => {
    const usgs = (rock: RockTallyLike) => {
      const e = groundEntries({ key: 'p', rock: { 'rock-usgs': rock } }, { 'rock-usgs': halves })['rock-usgs'];
      return asked({ 'rock-usgs': e as ListEntry }).find((l) => l.id === 'rock-usgs')!;
    };
    // No place inside the cover: not asked, the map's cover said.
    expect(usgs({ places: 4, rounded: 0, by: [], notMapped: 0, offMap: 4 })).toMatchObject({ state: 'not-asked', says: 'not asked: its places lie outside the map’s cover, the lower 48 states of the United States' });
    // Places inside it, none on a mapped unit (a lake, a gap): the map was asked and had nothing to say.
    expect(usgs({ places: 4, rounded: 0, by: [], notMapped: 3, offMap: 1 })).toMatchObject({ state: 'none', says: 'no entry: none of its places lies on a mapped unit' });
    // Every record rounded: not shown.
    expect(usgs({ places: 0, rounded: 4, by: [], notMapped: 0, offMap: 0 })).toMatchObject({ state: 'not-shown', says: 'not shown: every record at its places has rounded coordinates' });
    // The page-wide words are on no map's line.
    for (const r of [{ places: 4, rounded: 0, by: [], notMapped: 0, offMap: 4 }, { places: 4, rounded: 0, by: [], notMapped: 3, offMap: 1 }]) expect(usgs(r).says).not.toContain('none of the maps read');
    expect(listState({ x: NO_ENTRY.noUnit }, 'x')).toEqual({ state: 'none', why: 50 });
    // An unused number inside the opened range (56 to 59; round 323 gave 51 and 52 the ultramafic map's words, round 435 gave 53 to 55 GRIN's) is no
    // entry with a reason the words do not hold: the line says the card's own words for none, or "no entry", and never
    // an unnamed reason.
    expect(listState({ x: 56 }, 'x')).toEqual({ state: 'none', why: 56 });
    expect(asked({ 'rock-usgs': 56 }).find((l) => l.id === 'rock-usgs')!.says).toBe('no entry: fewer than three of its places lie on a mapped unit'); // round 325: the card's own words (wording B)
    expect(asked({ 'rock-ultramafic': 59 }).find((l) => l.id === 'rock-ultramafic')!.says).toBe('no entry: mapped ultramafic rock under fewer than a tenth of its records');
    for (const n of [53, 59]) expect(asked({ 'rock-usgs': n }).find((l) => l.id === 'rock-usgs')!.says).not.toMatch(/undefined|\d/);
  });
  it('"What it grows on"\'s foot says no map read covers its places only where another kind draws the section', () => {
    const now = { v: 1 as const, set: 'open' as const, read: 'r301b-test', day: '2026-12-17', shards: 256, sources: shown.map((c) => ({ id: c.id, version: c.version })) };
    const outside = { 'rock-usgs': NOT_ASKED.outside, 'rock-egdi': NOT_ASKED.outside, 'rock-ultramafic': NOT_ASKED.outside } as Record<string, ListEntry>;
    // A wild photograph draws the section (photoAlone): the foot names mapped rock among the kinds not found.
    const withPhoto = listSpots([{ cards: shown, now, entries: outside }], { lifeform: null, wildPhoto: true }, LIST_SECTIONS_ALL, true);
    expect(withPhoto.ground!.foot).toBe(`Not found for this species: ${GROUND_NO_MAP}.`);
    expect(GROUND_NO_MAP).toBe('mapped rock (no map read covers its places)');
    // No kind draws it: no section, so the words appear nowhere.
    const none = listSpots([{ cards: shown, now, entries: outside }], { lifeform: null, wildPhoto: false }, LIST_SECTIONS_ALL, true);
    expect(none.ground).toBeNull();
    expect(JSON.stringify(none)).not.toContain('no map read covers');
    // One map covers a place (it has nothing on a unit there): mapped rock is not said not found for want of a map.
    const oneIn = listSpots([{ cards: shown, now, entries: { ...outside, 'rock-usgs': NO_ENTRY.noUnit } }], { lifeform: null, wildPhoto: true }, LIST_SECTIONS_ALL, true);
    expect(oneIn.ground!.foot).toBe('');
  });
});

describe('r301b 15: the reviewer\'s reply 29', () => {
  it('(d) the three maps\' "outside the cover" lines take one form, and the covers they point to are listed', () => {
    const covers = Object.fromEntries(GROUND_CARDS.map((c) => [c.id, c.asked?.covers]));
    // One opening; then a comma and the cover named (USGS, ultramafic) or, by reply 34, a semicolon and the data page (EGDI).
    for (const id of ['soil-temperature', 'rock-usgs', 'rock-egdi', 'rock-ultramafic']) expect(covers[id], id).toMatch(/^its places lie outside the map’s cover[,;] /);
    expect(covers['rock-usgs']).toBe('its places lie outside the map’s cover, the lower 48 states of the United States');
    // Reply 31: the site's word for the areas read, no adjective not true of every one; "of the Americas" only as all 96 lie there.
    expect(covers['rock-egdi']).toBe('its places lie outside the map’s cover; the data page lists the regions the map covers');
    expect(covers['rock-ultramafic']).toBe('its places lie outside the map’s cover, the 96 regions of the Americas listed on the data page');
    for (const [c] of ULTRAMAFIC_COVER) expect(['7', '8'], c).toContain(continentOf(c));
    // The ultramafic list is the fill's own cover file, region for region, with its source map.
    const file = readFileSync('scripts/ground/ultramafic-cover.txt', 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((l) => l.split('\t'));
    expect(ULTRAMAFIC_COVER.map((r) => [...r])).toEqual(file.map(([c, m]) => [c, m.replace(/'/g, '’')]));
    expect(EGDI_COVER.length, 'the EGDI cover is read from the map before this round is committed').toBeGreaterThan(0);
    for (const c of [...EGDI_COVER, ...ULTRAMAFIC_COVER.map(([c]) => c)]) expect(regionOf(c)?.name, c).toBeTruthy();
    // On /about/data each list is a closed disclosure under the row, every region by name.
    const um = GROUND_CARDS[3].terms![0];
    expect(um.closed).toBe(true);
    expect(um.rows).toHaveLength(96);
    expect(um.rows.map(([n]) => n)).toContain(regionOf('CAL')!.label);
    expect(um.title).toMatch(/The source names its ten source maps, not regions: this site placed .* \(read 17 December 2026\)\.$/);
    const eg = GROUND_CARDS[2].terms![0];
    expect(eg.closed).toBe(true);
    expect(eg.rows).toHaveLength(EGDI_COVER.length);
    expect(eg.title).toMatch(/^The \d+ regions inside the map’s cover\. The source does not state its cover as a list: this site read .* \(read 18 December 2026\)\. Each place is read against the map itself, not against this list: a place in a listed region can lie in a gap of the map, and a place in another region can lie on a mapped unit\.$/);
    // Reply 34: the partly covered regions, the cover file's "partly" line for line with their shares, then Turkey.
    const partly = readFileSync('scripts/ground/egdi-cover.txt', 'utf8').split('\n').filter((l) => l.endsWith('\tpartly')).map((l) => l.split('\t'));
    expect([...EGDI_PARTLY].sort()).toEqual(partly.map(([c]) => c).sort());
    for (const [c, , share] of partly) {
      const pct = Number(share) * 100;
      const said = pct < 0.1 ? 'under 0.1%' : `${pct.toFixed(1)}%`;
      expect(eg.after![0], c).toContain(`${c === 'BLT' ? 'the Baltic States' : regionOf(c)!.label} (${said})`);
    }
    expect(eg.after![0]).toMatch(/^Partly covered, under half of the region: NW\. Balkan Pen\. \(7\.9%\), Switzerland \(1\.9%\), /); // YUG by Kew's name since round 313
    expect(eg.after![1]).toBe('The source’s record names Turkey; version 2 as downloaded holds no unit there.');
    expect(readFileSync('src/routes/about/data/+page.svelte', 'utf8')).toContain('{#each t.after ?? [] as line (line)}<p>{line}</p>{/each}');
    // Each region outside Europe (TDWG's continent 1) is marked so, with its continent.
    for (const c of EGDI_COVER) expect(eg.rows.find(([n]) => n === regionOf(c)!.label)![1], c).toEqual(continentOf(c) === '1' ? 'in Europe' : expect.stringMatching(/^outside Europe \(.+\)$/));
    // The list is the cover file's "held" regions, region for region.
    const held = readFileSync('scripts/ground/egdi-cover.txt', 'utf8').split('\n').filter((l) => l.endsWith('\theld')).map((l) => l.split('\t')[0]);
    expect([...EGDI_COVER]).toEqual(held);
    expect(GROUND_CARDS[2].part).toBe('The mapped rock under its places inside the map’s cover');
    const page = readFileSync('src/routes/about/data/+page.svelte', 'utf8');
    expect(page).toMatch(/\{#if t\.closed\}\s*<details class="terms-closed"[^>]*><summary>\{t\.title\}<\/summary>/);
  });
  it('(e) as reply 31 changed it: the two rock maps\' labels name their map, so a page with both draws two labels', () => {
    expect(GROUND_CARDS.map((c) => c.label)).toEqual(['Soil, coldest month’s minimum · modelled · 0 to 5 cm deep', 'Mapped rock under its places · USGS map', 'Mapped rock under its places · EGDI map', 'Mapped rock under its records · ultramafic map']); // reply 36's label, round 323
  });
  it('(f) the soil figure is the source\'s minimum, said once on the data page in its record\'s words', () => {
    const soil = GROUND_CARDS[0];
    expect(soil.source).toContain('“Min Temperature of Coldest Month”');
    expect(soil.source.match(/minimum|Min /gi)).toHaveLength(1);
    // The reviewer's reply 33: the glossary's line, word for word; on /glossary since round 326 (r198a holds it there).
    expect(SOIL_GLOSSARY.text).toMatch(/the paper's words, "the 5% lowest … instantaneous measurement in that month"/);
    expect(SOIL_GLOSSARY.text).toContain('It is not a record low.');
    expect(SOIL_GLOSSARY.text).not.toMatch(/CHELSA|TerraClimate|5th percentile|lowest 5% of/);

  });
});
