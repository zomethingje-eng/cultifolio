/**
 * Round 425 (docs/REVIEW-ROUND-425.md; the reviewer's replies 128 and 129, Design's replies 30 and 31). Proves:
 *
 * 1. A tile and a list's row lead with one cold figure, the average of the coldest month's nights, and the record low always follows
 *    it, or the words that the page has none; the figure stands before its label. "reads warm" stands on the low alone; "from 3
 *    records" on both. An index with no such nights gives the low as before. A search row gives the record low and the rain, and
 *    with no low the rain alone. No visible word calls the month's average "coldest month's night".
 * 2. A related species' card carries the nights from the index.
 * 3. The light's place among species is said to be "under open sky", at both ends.
 * 4. Where a report is of a lost plant, the newest such report is one of the card's three lines.
 * 5. The flora's habitat text is drawn under "Habitat in brief" and no longer in "Where it grows wild".
 * 6. The groups are plant groups; the CSV's column keeps the name a reader's file reads.
 *
 * On cfe80aa6 (round 422 to 424) every test fails.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { rowFigures, tileLines } from '$lib/browse/row-words';
import { rowRun } from '$lib/browse/row-run';
import { holdsFigure } from '$lib/browse/rain-words';
import { figuresOf } from '$dossier/lookups';
import { placeWords } from '$lib/ui/ref/position-words';
import { glanceLines } from '$lib/growers/latest-rows';
import { LIST_CARDS_EFLORA } from '$dossier/list-cards-eflora';
import { GROUP_SOURCE, GROUP_WHAT } from '$lib/browse/sources';
import { facetFilterWords } from '$lib/browse/habitat-filters';

const src = (p: string) => readFileSync(p, 'utf8');
const says = (s: string) => s.replace(/\u00a0/g, ' ').replace(/\u2212/g, '-');

describe('r425a', () => {
  it('1: the same cold figure first, the record low always after it', () => {
    const tile = (e: object) => tileLines({ climate: 'ok', ...e }, 'metric').map(says);
    expect(tile({ night: 3.3, low: -2.6, rain: 500, yr: 'winter' })).toEqual(["3.3 °C · coldest month's nights, average", '-2.6 °C · record low', '500 mm of rain a year · wet winters']);
    expect(tile({ night: 3.3, low: -2.6, rec: 3, sea: 1 })).toEqual(["3.3 °C · coldest month's nights, average, from 3 wild spots", '-2.6 °C · record low, from 3 wild spots, reads warm']);
    expect(tile({ night: 3.3, sea: 1 })).toEqual(["3.3 °C · coldest month's nights, average", 'no record low on this page']);
    expect(tile({ low: -2.6 })).toEqual(['-2.6 °C · record low']);
    expect(tile({})).toEqual([]);
    expect(tile({ climate: 'none', night: 3 })).toEqual([]);
    const run = (e: object, lows = true) => rowRun({ climateKnown: true, climateCell: 'known', night: 3, low: null, rain: null, yr: null, grown: null, ...e } as never, { lows, low: (c) => `${c.toFixed(1)} °C`, rain: String, fmt: String, yours: false }).map(says);
    expect(run({ low: 2, lowIn: 'Testland' }).slice(0, 2)).toEqual(["3.0 °C · coldest month's nights, average", '2.0 °C · record low, read in Testland']);
    expect(run({})[1]).toBe('no record low on this page');
    expect(run({}, false)[1]).toBe('record low not in this index');
    expect(run({ night: undefined, low: 2 })).toEqual(['2.0 °C · record low', expect.stringMatching(/^coldest month's nights not in this index · /)]);
    for (const f of ['src/lib/browse/BrowseView.svelte', 'src/lib/browse/engine.ts', 'src/lib/browse/sources.ts', 'src/routes/about/how/+page.svelte']) {
      expect(src(f).split('\n').filter((l) => !/^\s*(\*|\/\/|\/\*|<!--)/.test(l)).join('\n').replace(/<!--[\s\S]*?-->|\/\*\*[\s\S]*?\*\//g, ''), f).not.toMatch(/coldest month's night\b(?! is)/i);
    }
  });
  it('1b: a search row gives one cold figure, the record low, and the rain; with no low, the rain alone', () => {
    const w = (e: object) => says(rowFigures({ climate: 'ok', ...e }, 'metric'));
    expect(w({ night: 3.3, low: -2.6, rain: 500, yr: 'winter' })).toBe('record low -2.6 °C · 500 mm of rain a year');
    expect(w({ night: 3.3, low: -2.6, rec: 3, sea: 1 })).toBe('record low -2.6 °C from 3 wild spots, reads warm');
    expect(w({ night: 3.3, rain: 500 })).toBe('500 mm of rain a year');
    expect(w({ night: 3.3 })).toBe('');
    expect(holdsFigure(w({ rain: 500 }))).toBe(true);
  });
  it('2: a card carries the nights', () => {
    expect(figuresOf({ night: 3.3, low: -2.6 } as never)).toEqual({ night: 3.3, low: -2.6 });
  });
  it('3: the light is ranked under open sky', () => {
    expect(placeWords('light', { at: 97, n: 9 }, 12)).toBe('Brighter under open sky than 97 in 100 species with a habitat climate from 12 or more wild spots, by its yearly average. 9 species counted.');
    expect(placeWords('light', { at: 0, n: 9 }, 12)).toBe('Fewer than 1 in 100 species with a habitat climate from 12 or more wild spots are dimmer under open sky, by their yearly average. 9 species counted.');
    expect(placeWords('rain', { at: 5, n: 9 }, 12)).not.toContain('sky');
  });
  it('4: the newest report of a lost plant is among the three', () => {
    const card = (rid: string, lost: boolean, posted: string) => ({ rid, posted, updated: null, grower: { id: rid, name: rid }, report: { basis: lost ? 'memory' : 'record', setting: 'greenhouse', hemisphere: 'north', status: { state: lost ? 'lost' : 'growing', ageMonths: 12 }, species: { name: 'Planta testi' }, words: 'x' } });
    const rids = (cs: unknown[]) => glanceLines(cs as never).map((l) => l.rid);
    const alive = ['a', 'b', 'c', 'd'].map((r, i) => card(r, false, `2026-12-0${i + 1}`));
    const usual = rids(alive);
    expect(rids([...alive, card('old', true, '2026-11-01'), card('new', true, '2026-11-20')])).toEqual([usual[0], usual[1], 'new']);
    expect(rids([alive[0], card('new', true, '2026-11-20')])).toEqual(['a', 'new']);
    expect(src('src/routes/growers/reports/+page.svelte')).toContain('Where a plant was lost, the newest such report is among the three on the species page.');
  });
  it('5: the flora\'s habitat text stands under the brief; its flowering time where it was', () => {
    const at = Object.fromEntries(LIST_CARDS_EFLORA.map((c) => [c.id, [...new Set(c.rows!.map((r) => r.section))]]));
    expect(at).toEqual({ 'eflora-habitat': ['brief'], 'eflora-flowering': ['flower'] });
  });
  it('6: plant groups', () => {
    expect(GROUP_WHAT).toBe('The groups growers sort plants into. None says what a plant needs.');
    expect(GROUP_SOURCE).toMatch(/^Plant group: the reference's own list, .* or else Kew's own words/);
    expect(facetFilterWords('group', ['orchid'], 'metric')).toMatch(/^plant group /);
    expect(src('src/lib/browse/csv.ts')).toContain("head: 'care_group', meaning: \"The page's plant group;");
    expect(src('src/routes/about/formats/+page.svelte')).toContain('<code>care_group</code>');
  });
});
