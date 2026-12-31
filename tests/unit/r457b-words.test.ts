/**
 * Round 457 (an outside review), small untruths and slips of wording. Proves:
 *
 * 1. /flowering says "The one plant with enough records", never "None of the 1 plants".
 * 2. An import says lines of plants typed in here are plants you have, and "imported before" only of those an import added.
 * 3. /changes: round 442 asks a grower to check a light retyped as lux before that day; round 444 says 183 pages lost a soil temperature.
 * 4. A ready-made view has a short name, each its own, with its filters as the rule under it.
 *
 * On 8e20cde1: 1 to 4 FAILED ("None of the 1 plants"; no `doneSaid`; no check, and "No figure and no zone changed."; no names).
 */
import { describe, it, expect } from 'vitest';
import { flowerSaid } from '$lib/browse/flowering-page';
import { doneSaid, typedHere } from '$lib/import/finish';
import { ROUNDS } from '$lib/changes/rounds';
import { READY_VIEWS } from '$lib/browse/views';

describe('r457b: words', () => {
  it('1: one plant with records enough, and not in this month', () => {
    const said = (enough: number) => flowerSaid({ region: 'Fiji', month: 3, native: 40, enough, n: 0 });
    expect(said(1)).toBe('The one plant with enough records here was not recorded in flower often enough in April to be listed.');
    expect(said(5)).toContain('None of the 5 plants');
  });
  it('2: a plant typed in is not said to be imported', () => {
    expect(typedHere([{ importKey: null }, {}])).toBe(true);
    expect(typedHere([{ importKey: 'a#1' }, {}])).toBe(false);
    expect(typedHere([])).toBe(false);
    expect(doneSaid(1, 1)).toBe('One line is a plant you have already, so it is left out.');
    expect(doneSaid(3, 3)).toBe('3 lines are plants you have already, so they are left out.');
    expect(doneSaid(1, 0)).toBe('One line was imported before (every plant it makes is here), so it is left out.');
    expect(doneSaid(2, 0, true)).toBe('2 lines were imported before (every plant they make is here, or was removed here), so they are left out.');
    expect(doneSaid(3, 1)).toBe('2 lines were imported before (every plant they make is here), and one more is a plant you have already, so they are left out.');
  });
  it('3: the changes say what they moved and what to check', () => {
    const r = (n: number) => ROUNDS.find((x) => x.n === n)!;
    expect(r(442).check).toMatch(/lux before 30 December 2026/);
    expect(r(444).figures).toMatch(/^Plants of water lost their soil temperature, on 183 pages\./);
  });
  it('4: the ready-made views are named', () => {
    expect(new Set(READY_VIEWS.map((v) => v.name)).size).toBe(READY_VIEWS.length);
    for (const v of READY_VIEWS) { expect(v.name.length, v.name).toBeLessThan(46); expect(v.name).not.toMatch(/\d|°/); } // a figure would be in one reader's units
  });
});
