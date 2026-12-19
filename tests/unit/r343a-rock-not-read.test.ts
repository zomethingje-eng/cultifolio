/**
 * Round 343 (the reviewer's reply 52): the mapped-rock line ends by counting the places it did not read, those whose
 * every record is rounded or withheld, so that its counts add up to the page's places:
 * 1. "N more of its places were not read: their points are rounded or withheld." and, for one, "1 more of its places was
 *    not read: its point is rounded or withheld." (reply 53: the words of "N more of its places lie outside the cover"), said last, after the places on no mapped unit and those outside the cover;
 * 2. no sentence where no place was left unread, and no line where fewer than three places lie on a unit, however many
 *    were not read (the rule of round 301 unchanged);
 * 3. the stored entry: the sentence is in the line, the index phrase is not changed, and the entry drops its last full
 *    stop as every entry does;
 * 4. the limit (GROUND_TEXT_BYTES, 430; reply 53, b): a line of the length k2469306's makes keeps every class it names
 *    when the sentence is added, as no line of the 17 December fill is cut by it;
 * 5. the row's ceiling (GROUND_ROW_BYTES; replies 53, c, and 54): 800 bytes of markup for a US row, 620 for an EGDI
 *    row, measured as the species page draws the row; a row over it is found, so the build stops.
 *
 * On c73c5249 (round 343's base): FAILED (no sentence; the limit 360; no ceiling).
 */
import { describe, expect, it } from 'vitest';
import { rockWords, groundEntries, GROUND_TEXT_BYTES, GROUND_ROW_BYTES, GROUND_SEP, type RockTally } from '../../src/lib/dossier/ground';
import { GROUND_CARDS } from '../../src/lib/dossier/list-cards-ux4';
import { rowOverCeiling } from '../../scripts/ground/shards';

const tally = (by: Array<[number, number]>, notMapped = 0, offMap = 0, rounded = 0): RockTally => ({ places: by.reduce((a, [, k]) => a + k, 0) + notMapped + offMap, rounded, by, notMapped, offMap });
const names = ['', 'limestone', 'shale', 'sandstone', 'granite'];
const map = { name: (c: number) => names[c] };

describe('r343a 1: the sentence', () => {
  it('counts the places not read, last, one and many', () => {
    expect(rockWords(tally([[1, 250], [2, 219], [3, 40]], 0, 408, 313), map)).toBe('Of its 509 places inside the map’s cover: limestone under 250; shale under 219. 1 other rock type under the rest. 408 more of its places lie outside the cover. 313 more of its places were not read: their points are rounded or withheld.');
    expect(rockWords(tally([[1, 52]], 4, 9, 1), map)).toBe('Of its 56 places inside the map’s cover: limestone under 52. 4 lie on no mapped unit. 9 more of its places lie outside the cover. 1 more of its places was not read: its point is rounded or withheld.');
    expect(rockWords(tally([[1, 52]], 0, 0, 1234), map)).toBe('Of its 52 places inside the map’s cover: limestone under 52. 1,234 more of its places were not read: their points are rounded or withheld.');
  });
  it('says it on the line that names no rock type too', () => {
    // r301a 3's spread: eleven types under 2 places each, none at a tenth of 22.
    const t = tally([[1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2], [8, 2], [9, 2], [10, 2], [11, 2]], 0, 0, 7);
    expect(rockWords(t, { name: (c) => `type ${c}` })).toMatch(/no one of them under as many as a tenth of the places\. 7 more of its places were not read: their points are rounded or withheld\.$/);
  });
});

describe('r343a 2: none where none', () => {
  it('no sentence with nothing unread; no line under three places on a unit, however many were not read', () => {
    expect(rockWords(tally([[1, 52]], 0, 9, 0), map)).not.toContain('not read');
    expect(rockWords(tally([[1, 2]], 0, 0, 500), map)).toBeNull();
  });
});

describe('r343a 3: the stored entry', () => {
  it('holds the sentence without its full stop, and the index phrase as before', () => {
    const t = tally([[1, 250], [2, 219], [3, 40]], 0, 408, 313);
    const e = groundEntries({ key: 'k1', rock: { 'rock-egdi': t } } as Parameters<typeof groundEntries>[0], { 'rock-egdi': map });
    const [line, index] = String(e['rock-egdi']).split('\n');
    expect(line.endsWith('313 more of its places were not read: their points are rounded or withheld')).toBe(true);
    expect(index).toBe('limestone under 250 of 509 places');
  });
});

describe('r343a 4: the limit', () => {
  it('is 430, and a line as long as the fill makes keeps its classes when the sentence is added', () => {
    expect(GROUND_TEXT_BYTES).toBe(430);
    const long = ['', 'unconsolidated, undifferentiated', 'unconsolidated and sedimentary, undifferentiated', 'sedimentary, undifferentiated', 'sand', 'limestone', 'other'];
    const classes = { name: (c: number) => long[c], group: (c: number) => [0, 1, 2, 3, 1, 3, 9][c], groupName: (g: number) => long[g] ?? 'other' };
    const by: Array<[number, number]> = [[4, 351], [1, 48], [2, 283], [5, 119], [3, 40], [6, 10], [6, 9]];
    const without = rockWords(tally(by, 13, 1, 0), classes)!;
    const withIt = rockWords(tally(by, 13, 1, 12345), classes)!;
    expect(Buffer.byteLength(withIt, 'utf8')).toBeLessThanOrEqual(GROUND_TEXT_BYTES);
    expect(withIt.replace(/ 12,345 more of its places were not read: their points are rounded or withheld\.$/, '')).toBe(without);
  });
});

describe('r343a 5: the row\'s ceiling', () => {
  const card = (id: string) => GROUND_CARDS.find((c) => c.id === id)!;
  // A row's line of n bytes, in ASCII words, with the index phrase after it as the read stores it.
  const entry = (n: number) => `${'x'.repeat(n)}${GROUND_SEP}limestone under 3 of 4 places`;
  it('is 800 bytes for a US row and 620 for an EGDI row', () => {
    expect(GROUND_ROW_BYTES).toEqual({ 'rock-usgs': 800, 'rock-egdi': 620 });
  });
  it('finds a row over it, and none at it, as the page draws the row', () => {
    for (const id of ['rock-usgs', 'rock-egdi']) {
      const c = card(id), ceiling = GROUND_ROW_BYTES[id];
      // The row's bytes besides its line, then the longest line that fits and one byte more.
      const rest = rowOverCeiling(c, '2026-12-19', entry(ceiling))! - ceiling;
      expect(rest, id).toBeGreaterThan(250);
      expect(rowOverCeiling(c, '2026-12-19', entry(ceiling - rest)), id).toBeNull();
      expect(rowOverCeiling(c, '2026-12-19', entry(ceiling - rest + 1)), id).toBe(ceiling + 1);
    }
  });
  it('holds a US row with a line at the text\'s limit', () => {
    expect(rowOverCeiling(card('rock-usgs'), '2026-12-19', entry(GROUND_TEXT_BYTES))).toBeNull();
  });
  it('leaves the other cards and coded entries alone', () => {
    expect(rowOverCeiling(card('soil-temperature'), '2026-12-19', entry(2000))).toBeNull();
    expect(rowOverCeiling(card('rock-usgs'), '2026-12-19', 20)).toBeNull();
  });
});
