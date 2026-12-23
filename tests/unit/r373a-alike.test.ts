/**
 * r373a (round 373; the reviewer's reply 84): the cold sheet says how many other places are as close to the middle.
 * 1. The count is the page's own: the builder's field, or an older page's sentence less the one shown; none where it has neither.
 * 2. The words, for one, for many, and nothing for none; in the cold step only, before the day.
 * On 3a97d7f8: FAILED (no `alikeOf`, no `alikeWords`).
 */
import { describe, it, expect } from 'vitest';
import { alikeOf } from '$climate/kept-spot';
import { alikeWords, placeSteps, type SourceIn } from '$lib/ui/ref/sourcing';

const page = (climate: object) => ({ climate: { status: 'ok', cell: '1:2', records: 9, ...climate } }) as never;
const src = { envelope: "extremes at the typical cell 1:2 (its coldest month's mean nightly low nearest the median across cells; the 132 cells within 0.5 °C of the nearest count as equally near, and of those the one holding the most records is taken)" };

describe('r373a the places as typical as the one shown', () => {
  it('1: the count, from the field or the sentence', () => {
    expect(alikeOf(page({ src }))).toBe(131);
    expect(alikeOf(page({ src, chosen: { on: '2027-01-02', records: 9, alike: 4 } }))).toBe(4);
    expect(alikeOf(page({ src: { envelope: 'the typical cell 1:2' } }))).toBe(0);
    expect(alikeOf(page({ src, coarse: { km: 30 } }))).toBe(0);
    expect(alikeOf({ climate: { status: 'none' } } as never)).toBe(0);
  });
  it('2: the words, in the cold step only', () => {
    expect(alikeWords(131)).toBe('131 other places are as close to the middle. Unless they share its weather cell, their coldest nights can differ from this one by several degrees.');
    expect(alikeWords(1)).toBe('1 other place is as close to the middle. Unless it shares its weather cell, its coldest nights can differ from this one by several degrees.');
    expect(alikeWords(0)).toBe('');
    const s = { occurrences: {}, wild: true, climate: { records: 9, cells: 5, alike: 131, chosen: { on: '2026-12-22', records: 9, first: true } } } as unknown as SourceIn;
    const said = placeSteps('cold', s, { spot: { from: 1981, to: 2024, corrected: false } })[0].s;
    expect(said).toMatch(/added\. 131 other places .* degrees\. This page has read it since 22 December 2026 or earlier; it then rested on 9 records$/);
    expect(placeSteps('ground', s, { spot: null, cellGround: true })[0].s).not.toContain('other places');
  });
});
