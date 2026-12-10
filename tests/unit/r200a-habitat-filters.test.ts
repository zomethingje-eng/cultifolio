/**
 * Round 200 (docs/REVIEW-ROUND-200.md; the review hand-off's round 77, step one, decision 8): browse by the habitat's
 * record low, rain a year and season. Proves, on a table made here:
 *
 * 1. The address: each filter's ticks are read in the filter's own order, unknown ones left out, a form's repeated
 *    parameter read as one; the one spelling writes them; a filter makes a view filtered.
 * 2. A chain of the filters: the count beside each choice is what ticking it gives, ticks within a filter being any of.
 * 3. A species with no such figure is in no band: counted as not placed, left out once the filter is on, and never
 *    read as "not cold" or "dry" (rule 2).
 * 4. A table with no such column offers no such filter (absent), and the filter asked of it is not applied.
 * 5. Each filter is named as the habitat's figure, never "hardy" (rule 3), in the reader's units; the CSV's rows are the
 *    filtered rows.
 *
 * On dc33561: every test FAILED ($lib/browse/habitat-filters did not exist; the query had no cold, rain or season).
 */
import { describe, it, expect } from 'vitest';
import { browseTableOf } from '$lib/browse/table';
import { prepared, runQuery, parseQuery, queryString, filtered, allRows, titleOf, pillsOf, EMPTY, type BrowseQuery } from '$lib/browse/engine';
import { COLD_BANDS, RAIN_BANDS, SEASONS, coldWords, rainBandWords, habitatFilterWords } from '$lib/browse/habitat-filters';

const e = (name: string, low: number | undefined, rain: number | undefined, yr: string | undefined) => ({
  key: `k${name.length}${name.charCodeAt(0)}${name.charCodeAt(name.length - 1)}`, slug: name.toLowerCase().replace(/ /g, '-'), name, family: 'Aizoaceae', origin: ['Cape Provinces'],
  climate: low === undefined && rain === undefined ? 'none' : 'ok', grown: 1, changed: 20000, ...(low !== undefined ? { low } : {}), ...(rain !== undefined ? { rain } : {}), ...(yr ? { yr } : {})
});
// Lows chosen on the bands' edges: -20 is in "-20 or colder", -10 in "above -20, to -10", 0 in "above -5, to 0".
const INDEX = [
  e('Lithops aucampiae', undefined, 250, 'summer'),
  e('Lithops lesliei', -20, 99, 'summer'),
  e('Conophytum minimum', -10, 100, 'winter'),
  e('Conophytum bilobum', 0, 1999, 'flat'),
  e('Conophytum calculus', 0.1, 2000, 'even'),
  e('Lithops optica', -5, undefined, undefined),
  e('Lithops karasmontana', undefined, undefined, undefined)
];
const p = prepared(browseTableOf(INDEX as never));
const names = (q: Partial<BrowseQuery>) => allRows(p, { ...EMPTY, ...q }).map((i) => p.t.name[i]).sort();
const choice = (a: ReturnType<typeof runQuery>, key: 'cold' | 'rain' | 'season', id: string) => a.habitat[key].choices.find((x) => x.id === id)!;

describe('r200a 1: the address', () => {
  it('reads the ticks in the filter\'s order, leaves out the unknown, and writes one spelling', () => {
    const q = parseQuery(new URLSearchParams('cold=m10,nonsense,m20&rain=r100&season=little-rain,wet-summers'));
    expect([q.cold, q.rain, q.season]).toEqual([['m20', 'm10'], ['r100'], ['wet-summers', 'little-rain']]);
    expect(queryString(q)).toBe('?cold=m20,m10&rain=r100&season=wet-summers,little-rain');
    expect(parseQuery(new URLSearchParams('cold=m20&cold=z0')).cold).toEqual(['m20', 'z0']); // a form's ticks
    expect(filtered({ ...EMPTY, season: ['no-season'] })).toBe(true);
    expect(filtered(EMPTY)).toBe(false);
    expect(queryString(EMPTY)).toBe('');
  });
  it('the bands cover every figure once, and the seasons every key the index writes', () => {
    for (const low of [-60, -20, -19.9, -10, -5, 0, 0.1, 5, 5.1, 40]) expect(COLD_BANDS.filter((b) => low > b.lo && low <= b.hi), `${low}`).toHaveLength(1);
    for (const mm of [0, 99, 100, 250, 999, 1000, 1999, 2000, 9000]) expect(RAIN_BANDS.filter((b) => mm >= b.lo && mm < b.hi), `${mm}`).toHaveLength(1);
    expect(SEASONS.flatMap((x) => x.keys).sort()).toEqual(['even', 'flat', 'fog', 'frozen', 'none', 'spread', 'summer', 'winter']);
  });
});

describe('r200a 2: a chain of the filters, each count what ticking it gives', () => {
  it('every choice\'s count equals the rows ticking it gives, as the chain grows', () => {
    const chain: Array<Partial<BrowseQuery>> = [{}, { cold: ['m20', 'm10'] }, { cold: ['m20', 'm10'], season: ['wet-summers'] }, { rain: ['r250', 'r2000'] }];
    for (const base of chain) {
      const q = { ...EMPTY, ...base };
      const a = runQuery(p, q);
      for (const key of ['cold', 'rain', 'season'] as const) {
        for (const c of a.habitat[key].choices) {
          const ticked = c.on ? q[key] : [...q[key], c.id];
          // On a ticked choice the count is its own share; on another, the rows with it ticked too, within the filter's ticks.
          const own = runQuery(p, { ...q, [key]: [c.id] }).total;
          if (!c.on && !q[key].length) expect(c.n, `${JSON.stringify(base)} ${key} ${c.id}`).toBe(runQuery(p, { ...q, [key]: ticked }).total);
          else expect(c.n, `${JSON.stringify(base)} ${key} ${c.id}`).toBe(own);
        }
      }
    }
  });
  it('ticks within a filter are any of; filters together all of', () => {
    expect(names({ cold: ['m20'] })).toEqual(['Lithops lesliei']);
    expect(names({ cold: ['m20', 'm10'] })).toEqual(['Conophytum minimum', 'Lithops lesliei']);
    expect(names({ cold: ['m20', 'm10'], rain: ['r100'] })).toEqual(['Lithops lesliei']);
    expect(names({ season: ['rainy-season'] })).toEqual(['Conophytum bilobum', 'Conophytum calculus']); // flat and even, one head
    expect(names({ rain: ['r2000', 'wet'] })).toEqual(['Conophytum bilobum', 'Conophytum calculus']);
  });
});

describe('r200a 3: what a filter cannot place is counted, not read as outside every band', () => {
  it('the unplaced count, before and after ticking', () => {
    const a = runQuery(p, EMPTY);
    expect([a.habitat.cold.unplaced, a.habitat.rain.unplaced, a.habitat.season.unplaced]).toEqual([2, 2, 2]);
    expect(a.habitat.cold.choices.reduce((s, c) => s + c.n, 0) + a.habitat.cold.unplaced).toBe(INDEX.length);
    // Ticking "above 5" does not take the two with no record low as warm, nor ticking "-20 or colder" as cold.
    expect(names({ cold: ['warm'] })).toEqual([]);
    expect(names({ cold: ['m20'] })).not.toContain('Lithops aucampiae');
    // The other filters narrow the unplaced count too.
    expect(runQuery(p, { ...EMPTY, season: ['wet-summers'] }).habitat.cold.unplaced).toBe(1);
  });
  it('a filter ticked that gives nothing offers to loosen it', () => {
    const a = runQuery(p, { ...EMPTY, cold: ['warm'] });
    expect(a.total).toBe(0);
    expect(a.fixes.map((f) => f.label)).toContain("Any habitat's record low");
  });
});

describe('r200a 4: a table without the column', () => {
  const old = prepared(browseTableOf(INDEX.map(({ low: _l, rain: _r, yr: _y, ...x }) => x) as never));
  it('says the filter absent where the column is not held, and does not apply it', () => {
    const t = { ...old.t, rain: undefined, yr: undefined, low: undefined };
    const q = prepared(t as never);
    const a = runQuery(q, { ...EMPTY, rain: ['r100'], season: ['wet-summers'], cold: ['m20'] });
    expect([a.habitat.cold.absent, a.habitat.rain.absent, a.habitat.season.absent]).toEqual([true, true, true]);
    expect(a.total).toBe(INDEX.length);
  });
});

describe('r200a 5: named as the habitat\'s figure, in the reader\'s units; the CSV\'s rows filtered', () => {
  it('the title and pills', () => {
    const q = { ...EMPTY, cold: ['m20', 'm10'], rain: ['r100'], season: ['wet-winters'] };
    const title = titleOf(p, q);
    expect(title).toContain("habitat's record low −20\u00a0°C or colder or above −20\u00a0°C, to −10\u00a0°C".replace(/−/g, coldWords('m20', 'metric').charAt(0)));
    expect(title).toContain("habitat's rain a year under 100\u00a0mm");
    expect(title).toContain("habitat's season wet winters");
    expect(title + pillsOf(p, q).map((x) => x.label).join(' ')).not.toMatch(/hardy|tolerat/i);
    expect(pillsOf(p, q).map((x) => x.label)).toEqual(expect.arrayContaining([expect.stringMatching(/^Habitat's record low /), expect.stringMatching(/^Habitat's rain a year /), 'Habitat\'s season wet winters']));
    expect(habitatFilterWords({ cold: ['m20'], rain: ['r100'], season: [] }, 'us').join(' ')).toMatch(/°F.*in/);
    expect(rainBandWords('wet', 'metric')).toMatch(/2,?000\u00a0mm or more/);
  });
  it('the CSV holds only the filtered rows', () => {
    expect(allRows(p, { ...EMPTY, rain: ['r100'] }).map((i) => p.t.name[i])).toEqual(['Lithops lesliei']);
  });
});
