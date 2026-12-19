/**
 * Round 301 (DATA-1's track C): the maps under a page's places, on made-up maps (src/lib/dossier/ground.ts). Proves:
 * 1. the soil line: the median and the 10th to 90th percentile of the cells holding a value, the sea left out, a true
 *    minus sign, °F by the unit switch, the page's own word for its places; fewer than three cells, no line;
 * 2. a place is a climate cell read at its own records' points; the rock under most of them is the cell's; a cell
 *    whose records were all rounded is not read; water and unnamed units are not mapped, as are places off the map;
 * 3. the rock line in reply 11's words, round 277's floor (a tenth and at least two), three names at most, the rest
 *    counted, "not mapped here" with its count; under three places on the map, no line;
 * 4. a map with its own broader classes names the class with its leading rock types in brackets;
 * 5. the ultramafic line counts records, not places, leaves rounded records out, keeps to the climate's cells, and is
 *    drawn only over the floor;
 * 6. the entries: words where a source gives a line, nothing where it gives none (rule 2: never "none" in words), not
 *    asked (1) where the page has no tally or every record of it was rounded;
 * 8. a map's own name holding < and & is escaped where the row is drawn (round 291's listRowHtml);
 * 7. the four cards: not shown, their files' sizes and checksums; the longest line these rules can write within 430
 *    bytes (`GROUND_TEXT_BYTES`; 430 from round 343, with the not-read sentence), cut by its list and never by its credit (reply 11, part 4). Reply 11's budget is 600 bytes of markup a row; today's row shape (round 291's,
 *    inline styles) costs 394 to 502 bytes with no text at all, so the budget is met only by the board's classes,
 *    which round 297 and the species page's session give the rows: this holds the part that is this round's.
 *
 * On 27396b7d (round 301's base): FAILED (no src/lib/dossier/ground.ts).
 */
import { describe, expect, it } from 'vitest';
import { soilTally, soilWords, soilLine, rockTally, rockWords, rockIndex, hitTally, hitWords, groundEntries, groundParts, degrees, OFF_MAP, NOT_MAPPED, GROUND_TEXT_BYTES, type GroundInput, type GroundPoint, type RockMap } from '../../src/lib/dossier/ground';
import { GROUND_CARDS } from '../../src/lib/dossier/list-cards-ux4';
import { listRowHtml } from '../../src/lib/dossier/lists';

const layer = (v: Record<string, number | null>) => ({ at: (r: number, c: number) => v[`${r}:${c}`] ?? null });
const pt = (cell: string, lat: number, lon: number, o: Partial<GroundPoint> = {}): GroundPoint => ({ cell, lat, lon, key: Math.round(lat * 1000 + lon), rounded: false, ...o });

describe('r301a 1: the soil line', () => {
  it('reads the cells with a value, leaves the sea out, and words the line as reply 11 does', () => {
    const t = soilTally(['1:1', '1:2', '1:3', '1:4', '1:5'], layer({ '1:1': -2.04, '1:2': 0.4, '1:3': 3.6, '1:4': 1.2, '1:5': null }))!;
    expect(t.places).toBe(4);
    expect(t.p50).toBe(0.8);
    expect(soilWords(t)).toBe('median 0.8 °C across its 4 places · 10th to 90th percentile −1.3 to 2.9 °C');
    expect(soilWords(t, 'F', 'grid cells')).toBe('median 33.4 °F across its 4 grid cells · 10th to 90th percentile 29.7 to 37.2 °F');
    expect(degrees(-0.04)).toBe('0.0'); // no minus sign on a zero
  });
  it('gives no line under three cells', () => {
    expect(soilTally(['1:1', '1:2', '1:3'], layer({ '1:1': 5, '1:2': 6 }))).toBeNull();
  });
});

// A map in two halves: west of 0 limestone (1), east of it shale (2), north of 10 water (0), south of -10 off the map.
const halves: RockMap = {
  at: (lat, lon) => (lat < -10 ? OFF_MAP : lat > 10 ? NOT_MAPPED : lon < 0 ? 1 : 2),
  name: (c) => ({ 1: 'Limestone', 2: 'Shale', 3: 'Sand', 4: 'Clay', 5: 'Dolostone', 6: 'Granite' })[c] ?? `rock ${c}`
};

describe('r301a 2: places and their rock', () => {
  it('reads each cell at its own records, the rock under most of them, and leaves rounded records out', () => {
    const input: GroundInput = {
      cells: ['a', 'b', 'c', 'd', 'e', 'f'],
      points: [
        pt('a', 0, -1), pt('a', 0, 1), pt('a', 0, 2), // two on shale, one on limestone: shale
        pt('b', 0, -1), pt('b', 0, 1), // a tie: the lower code, limestone
        pt('c', 0, 1, { rounded: true }), // only a rounded record: not read
        pt('d', 11, 1), // water: not mapped
        pt('e', -11, 1), // off the map
        pt('f', 0, -2), pt('f', 0, 3, { rounded: true }) // the rounded record is left out: limestone
      ]
    };
    expect(rockTally(input, halves)).toEqual({ places: 5, rounded: 1, by: [[1, 2], [2, 1]], notMapped: 1, offMap: 1 });
  });
});

const tally = (by: Array<[number, number]>, notMapped = 0, offMap = 0, rounded = 0) => ({ places: by.reduce((a, [, k]) => a + k, 0) + notMapped + offMap, rounded, by, notMapped, offMap });

describe('r301a 3: the rock line', () => {
  it('names three at most over the floor, counts the rest, and says what is not mapped', () => {
    const t = tally([[2, 52], [5, 38], [1, 37], [3, 20], [4, 1]], 4);
    // Round 301b (the reviewer's reply 29, a and b): semicolons between classes; the places inside the cover, then those
    // on no mapped unit and those outside the cover, each said apart.
    expect(rockWords(t, halves)).toBe('Of its 152 places inside the map’s cover: shale under 52; dolostone under 38; limestone under 37. 2 other rock types under the rest. 4 lie on no mapped unit.');
    expect(rockWords(tally([[2, 52], [5, 38], [1, 37], [3, 20], [4, 1]], 4, 9), halves)).toBe('Of its 152 places inside the map’s cover: shale under 52; dolostone under 38; limestone under 37. 2 other rock types under the rest. 4 lie on no mapped unit. 9 more of its places lie outside the cover.');
    expect(rockWords(tally([[2, 52]], 1, 1), halves)).toBe('Of its 53 places inside the map’s cover: shale under 52. 1 lies on no mapped unit. 1 more of its places lies outside the cover.');
    expect(rockWords(tally([[2, 52]], 0, 239), halves)).toBe('Of its 52 places inside the map’s cover: shale under 52. 239 more of its places lie outside the cover.');
  });
  it('names none under the floor and says the places are spread', () => {
    const t = tally([[1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2], [8, 2], [9, 2], [10, 2], [11, 2]]);
    // Reply 32, part 2: worded so it cannot be read as its opposite.
    expect(rockWords(t, halves)).toBe('Of its 22 places inside the map’s cover: 11 rock types, no one of them under as many as a tenth of the places.');
  });
  it('needs two places for a name however few the places, and draws no line under three on the map', () => {
    expect(rockWords(tally([[6, 3], [1, 1]], 1), halves)).toBe('Of its 5 places inside the map’s cover: granite under 3. 1 other rock type under the rest. 1 lies on no mapped unit.');
    expect(rockWords(tally([[6, 2]], 9), halves)).toBeNull();
  });
});

describe('r301a 4: a map with its own classes', () => {
  const usgs: Omit<RockMap, 'at'> = {
    name: (c) => ({ 1: 'Limestone', 2: 'Shale', 5: 'Dolostone', 7: 'Sandstone' })[c]!,
    group: (c) => ({ 1: 10, 5: 10, 2: 20, 7: 20 })[c],
    groupName: (g) => ({ 10: 'Carbonate sedimentary rock', 20: 'Clastic sedimentary rock' })[g]!
  };
  it('names the class, then its leading rock types in brackets', () => {
    expect(rockWords(tally([[5, 38], [1, 37], [2, 20], [7, 5]]), usgs)).toBe('Of its 100 places inside the map’s cover: carbonate sedimentary rock under 75 (dolostone 38, limestone 37); clastic sedimentary rock under 25 (shale 20).');
  });
  it('over budget cuts a bracket\'s second rock first, from the last class back, and never a bracket whole (reply 32, part 1)', () => {
    const sgmc: Omit<RockMap, 'at'> = {
      name: (c) => ({ 1: 'Sand', 2: 'Granite', 3: 'Basalt', 4: 'Gravel', 5: 'Gneiss', 6: 'Andesite' })[c]!,
      group: (c) => ({ 1: 10, 4: 10, 2: 20, 5: 20, 3: 30, 6: 30 })[c],
      groupName: (g) => ({ 10: 'Unconsolidated, undifferentiated', 20: 'Igneous, intrusive', 30: 'Igneous, volcanic' })[g]!
    };
    const t = tally([[1, 40], [4, 30], [2, 25], [5, 20], [3, 18], [6, 16]], 3, 239);
    const full = rockWords(t, sgmc, 'places', Infinity)!;
    expect(full).toBe('Of its 152 places inside the map’s cover: unconsolidated, undifferentiated under 70 (sand 40, gravel 30); igneous, intrusive under 45 (granite 25, gneiss 20); igneous, volcanic under 34 (basalt 18, andesite 16). 3 lie on no mapped unit. 239 more of its places lie outside the cover.');
    const n = Buffer.byteLength(full, 'utf8');
    // One byte short: the last class's second rock goes.
    expect(rockWords(t, sgmc, 'places', n - 1)).toBe(full.replace(', andesite 16', ''));
    // Shorter: every second rock, last class first, each class keeping its leading rock.
    expect(rockWords(t, sgmc, 'places', n - 30)).toBe(full.replace(', andesite 16', '').replace(', gneiss 20', '').replace(', gravel 30', ''));
    // Shorter still: then the last class goes whole, with its bracket; a class named never loses its bracket.
    expect(rockWords(t, sgmc, 'places', n - 36)).toBe('Of its 152 places inside the map’s cover: unconsolidated, undifferentiated under 70 (sand 40); igneous, intrusive under 45 (granite 25). 1 other class of rock under the rest. 3 lie on no mapped unit. 239 more of its places lie outside the cover.');
  });
  it('says a USGS page with no leading class in its own word, classes of rock (reply 32, part 2)', () => {
    const many = tally([[1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2], [8, 2], [9, 2], [10, 2], [11, 2]].map(([c, k]) => [c, k] as [number, number]));
    const g: Omit<RockMap, 'at'> = { name: (c) => `Type ${c}`, group: (c) => c, groupName: (c) => `Class ${c}` };
    expect(rockWords(many, g)).toBe('Of its 22 places inside the map’s cover: 11 classes of rock, no one of them under as many as a tenth of the places.');
  });
  it('lowers every letter of a name, and keeps a class name\'s own commas apart from the list\'s semicolons (reply 29, a and c)', () => {
    const sgmc: Omit<RockMap, 'at'> = {
      name: (c) => ({ 1: 'Sand', 2: 'Granite', 3: 'Basalt', 4: 'Gravel' })[c]!,
      group: (c) => ({ 1: 10, 4: 10, 2: 20, 3: 30 })[c],
      groupName: (g) => ({ 10: 'Unconsolidated and Sedimentary, undifferentiated', 20: 'Igneous, intrusive', 30: 'Igneous, volcanic' })[g]!
    };
    expect(rockWords(tally([[1, 339], [4, 294], [2, 233], [3, 186]], 3, 239), sgmc)).toBe('Of its 1,055 places inside the map’s cover: unconsolidated and sedimentary, undifferentiated under 633 (sand 339, gravel 294); igneous, intrusive under 233 (granite 233); igneous, volcanic under 186 (basalt 186). 3 lie on no mapped unit. 239 more of its places lie outside the cover.');
    expect(rockIndex(tally([[1, 339], [4, 294], [2, 233], [3, 186]], 3, 239), sgmc)).toBe('unconsolidated and sedimentary, undifferentiated under 633 of 1,055 places');
  });
});

describe('r301a 5: ultramafic rock, by records', () => {
  const serp = { hit: (lat: number) => lat > 5 };
  it('counts records with exact coordinates in the climate\'s cells, and draws over the floor only', () => {
    const input: GroundInput = { cells: ['a', 'b'], points: [pt('a', 6, 0), pt('a', 7, 0), pt('a', 8, 0, { rounded: true }), pt('b', 0, 0), pt('b', 1, 0), pt('z', 9, 0)] };
    const t = hitTally(input, serp);
    expect(t).toEqual({ records: 4, hits: 2, rounded: 1 });
    // Round 301b (the reviewer's reply 16, part 2): the count is of records inside the cover, and those outside are said.
    expect(hitWords(t)).toBe('Mapped ultramafic rock under 2 of its 4 records with exact coordinates inside the map’s cover.');
    expect(hitWords({ records: 141, hits: 21, rounded: 0, outside: 12 })).toBe('Mapped ultramafic rock under 21 of its 141 records with exact coordinates inside the map’s cover. 12 more of its records lie outside the cover.');
    expect(hitWords({ records: 141, hits: 21, rounded: 0, outside: 1 })).toMatch(/ 1 more of its records lies outside the cover\.$/);
    expect(hitWords({ records: 428, hits: 2, rounded: 0 })).toBeNull();
    expect(hitWords({ records: 10, hits: 1, rounded: 0 })).toBeNull();
  });
});

describe('r301a 6: the entries', () => {
  const maps = { 'rock-usgs': halves, 'rock-egdi': halves };
  it('writes the words where there is a line and nothing where there is none, never "none" in words', () => {
    const e = groundEntries({ key: 'k1', soil: { places: 4, p10: 1, p50: 2, p90: 3 }, rock: { 'rock-usgs': tally([[1, 5]]), 'rock-egdi': { places: 6, rounded: 0, by: [], notMapped: 0, offMap: 6 } }, hit: { 'rock-ultramafic': { records: 40, hits: 1, rounded: 0 } } }, maps);
    // Round 301b: the soil's temperatures by listTemp, both units in one part; the rock's line then the index's few words,
    // its two parts (GROUND_SEP, a new line); no full stop at the end. EGDI's places are all off its map: not asked,
    // outside (20). The ultramafic map was read and has one record of 40: none.
    expect(e).toEqual({
      'soil-temperature': 'median {2.0\u00a0°C|35.6\u00a0°F} across its 4 places · 10th to 90th percentile {1.0 to 3.0\u00a0°C|33.8 to 37.4\u00a0°F}',
      'rock-usgs': 'Of its 5 places inside the map’s cover: limestone under 5\nlimestone under 5 of 5 places',
      'rock-egdi': 20
    });
    expect(groundParts(e['rock-usgs'] as string)).toEqual(['Of its 5 places inside the map’s cover: limestone under 5', 'limestone under 5 of 5 places']);
    for (const v of Object.values(e)) expect(String(v)).not.toMatch(/\bnone\b/i);
  });
  it('says not asked where the page has no tally, or where every record was rounded', () => {
    // Round 301b (the reviewer's reply 16, part 3): each reason its own code; the three "differ" keep 22; every record
    // rounded is not shown (38).
    const all = (n: number) => ({ 'soil-temperature': n, 'rock-usgs': n, 'rock-egdi': n, 'rock-ultramafic': n });
    expect(groundEntries({ key: 'k2', why: 'not derived' }, maps)).toEqual(all(24));
    expect(groundEntries({ key: 'k2', why: 'no climate' }, maps)).toEqual(all(25));
    expect(groundEntries({ key: 'k2', why: 'coarse' }, maps)).toEqual(all(26));
    for (const why of ['cells differ', 'records differ', 'typical cell differs'] as const) expect(groundEntries({ key: 'k2', why }, maps)).toEqual(all(22));
    const e = groundEntries({ key: 'k3', soil: null, rock: { 'rock-usgs': { places: 0, rounded: 7, by: [], notMapped: 0, offMap: 0 } }, hit: { 'rock-ultramafic': { records: 0, hits: 0, rounded: 7 } } }, maps);
    expect(e).toEqual({ 'rock-usgs': 38, 'rock-egdi': 1, 'rock-ultramafic': 38 });
    // A map that covers none of the records: outside (20), never none.
    expect(groundEntries({ key: 'k5', hit: { 'rock-ultramafic': { records: 0, hits: 0, rounded: 0, outside: 9 } } }, {})['rock-ultramafic']).toBe(20);
  });
});

describe('r301a 7: the cards', () => {
  /** The cards shown: the ultramafic map (round 323), then one a round, 324 to 326 (D108). */
  const SHOWN = ['soil-temperature', 'rock-usgs', 'rock-egdi', 'rock-ultramafic'];
  it('the cards shown are SHOWN, and they name their files by size and checksum', () => {
    expect(GROUND_CARDS.map((c) => c.id)).toEqual(['soil-temperature', 'rock-usgs', 'rock-egdi', 'rock-ultramafic']);
    for (const c of GROUND_CARDS) {
      expect(c.shown, c.id).toBe((SHOWN as readonly string[]).includes(c.id));
      expect(c.files.length).toBeGreaterThan(0);
      for (const f of c.files) expect(f.sha256).toMatch(/^[0-9a-f]{64}$/);
      // Round 301b: one row, the line (part 0); the rock's few words are part 1; the credit ends with what it is not.
      expect(c.rows).toHaveLength(1);
      expect(c.rows![0]).toMatchObject({ section: c.section, label: c.label, parts: [0] });
      expect(c.rows![0].fact).toBe(c.section === 'ground' ? 1 : undefined);
      expect(c.rows![0].credit).toMatch(new RegExp(`^\\{${c.credit}\\}, ${c.version.replace(/[()]/g, '\\$&')}, ${c.licence.replace('.', '\\.')} · \\S`));
    }
    expect(GROUND_CARDS[3].asked?.none).toBe('mapped ultramafic rock under fewer than a tenth of its records');
  });
  it('write no line over GROUND_TEXT_BYTES on the longest page these rules can draw, cut by the list', () => {
    const names = ['', 'Impure carbonate sedimentary rock', 'Siliciclastic sedimentary rock', 'Unconsolidated deposit', 'Clastic sediment', 'Metamorphic rock of mixed origin', 'Plutonic rock (phaneritic)', 'Coarse-detrital'];
    const big = tally([[1, 12345], [2, 11234], [3, 10987], [4, 10], [5, 10]], 12345, 12345, 12345); // reply 29: both tails, the longest line; round 343: and the not-read sentence
    const plain = rockWords(big, { name: (c) => names[c] })!;
    const classes = rockWords(tally([[1, 12345], [5, 11234], [2, 10987], [6, 10876], [3, 10765], [7, 10654], [4, 10]], 12345, 0, 12345), {
      name: (c) => names[c],
      group: (c) => [0, 10, 20, 30, 40, 10, 20, 30][c],
      groupName: (g) => ({ 10: 'Carbonate sedimentary rock', 20: 'Clastic sedimentary rock', 30: 'Unconsolidated material', 40: 'Igneous and metamorphic' })[g]!
    })!;
    expect(classes).toContain('(');
    const lines: Record<string, string> = { 'soil-temperature': soilLine({ places: 12345, p10: -23.4, p50: -12.3, p90: -1.2 }, 'grid cells'), 'rock-usgs': classes, 'rock-egdi': plain, 'rock-ultramafic': hitWords({ records: 12345, hits: 12000, rounded: 0, outside: 12345 })! };
    for (const c of GROUND_CARDS) expect(Buffer.byteLength(lines[c.id], 'utf8'), `${c.id}: ${lines[c.id]}`).toBeLessThanOrEqual(GROUND_TEXT_BYTES);
    // Cut by the list, never by the credit: the brackets went first, the names after, and the count of the rest says so.
    expect(classes).toMatch(/^Of its 79,216 places inside the map’s cover: carbonate sedimentary rock under 23,579 .*\d other class(es)? of rock under the rest\. 12,345 lie on no mapped unit\. 12,345 more of its places were not read: their points are rounded or withheld\.$/);
  });
});

describe('r301a 8: escaped where drawn', () => {
  it('a rock name holding < and & reaches the row escaped', () => {
    const odd = { name: () => 'Sand <b>& gravel</b>' };
    const [text] = groundParts(groundEntries({ key: 'g1', rock: { 'rock-usgs': { places: 4, rounded: 0, by: [[1, 4]], notMapped: 0, offMap: 0 } } }, { 'rock-usgs': odd })['rock-usgs'] as string);
    const c = GROUND_CARDS[1];
    // Round 297: a row carries its form, its few words and its credit (null: the card's full credit), and a row of "Where it
    // grows wild" is an item of the page's list, its label a line of its own with no colon (the reviewer's reply 12, 1c).
    const html = listRowHtml({ id: c.id, section: 'wild', label: c.label, state: 'taken', text, fact: text, form: 'words', credit: null, order: undefined, card: c, day: '2026-12-17' });
    expect(html).toContain('<b>Mapped rock under its places · USGS map</b>Of its 4 places inside the map’s cover: sand &lt;b&gt;&amp; gravel&lt;/b&gt; under 4<span');
    expect(html).not.toContain('sand <b>');
  });
});
