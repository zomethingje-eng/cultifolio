/**
 * Round 376 (the reviewer's reply 91, 2 and 4). Proves: 1, a page read in part says so in place of "close to the middle", under the six and
 * in the cold figure's steps, and a page not read in part says what it said; 2, it is marked on the copy served and not on the stored one; 3, the
 * front page's list and the closest climates leave it out; 4, no frost is "no frost read in this weather cell" under 80% land and nowhere else.
 * On 333681ae: 1 to 4 FAILED.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { howWeKnow, placeSteps, IN_PART, type SourceIn } from '$lib/ui/ref/sourcing';
import { forNearest, markedInPart, readInPart } from '$dossier/read-in-part';
import LIST from '$dossier/read-in-part.json';
import { todayPool } from '$dossier/todays-plant';
import { frostWording } from '$core/extremes';

const IN = LIST.keys[0];
const src = (inPart?: boolean): SourceIn => ({ occurrences: { nOpenInRange: 9, nRestrictedInRange: 0, nVague: 0, rangeTested: true } as SourceIn['occurrences'], climate: { records: 9, cells: 5, alike: 4, inPart }, wild: true });
const spot = { from: 1981, to: 2024, corrected: false };

describe('round 376', () => {
  it('1: the page says its reading was uneven, and not that its place is close to the middle', () => {
    const cold = (x?: boolean) => placeSteps('cold', src(x), { spot })[0].s, ground = (x?: boolean) => placeSteps('ground', src(x), { spot: null, cellGround: true })[0].s;
    for (const say of [cold, ground]) {
      expect(say(true)).toContain('some regions were read far more than others');
      expect(say(true)).not.toContain('close to the middle');
      expect(say()).toContain('close to the middle');
      expect(say()).not.toContain('read far more');
    }
    expect(howWeKnow(src(true), 44)).toContain(IN_PART);
    expect(howWeKnow(src(), 44)).not.toContain(IN_PART);
  });
  it('2: marked on the copy served', () => {
    const d: any = { key: IN, climate: { status: 'ok' } };
    expect(markedInPart(d).climate.readInPart).toBe(true);
    expect(d.climate.readInPart).toBeUndefined();
    const other = { key: 'k0', climate: { status: 'ok' } }, none = { key: IN, climate: { status: 'none' } };
    expect([markedInPart(other) === other, markedInPart(none) === none]).toEqual([true, true]);
  });
  it('3: in no list that holds a climate up as an example', () => {
    const e = (key: string) => ({ key, slug: key, name: 'Testia ' + key, common: 'test ' + key, grown: 5, climate: 'ok', low: -3, thumb: 't', photos: 3 });
    expect(todayPool([e(IN), e('k0')] as never).map((p) => p.slug)).toEqual(['k0']);
    expect(readInPart('k0')).toBe(false);
    const months = Array(12).fill({}), page = (key: string, m = months) => ({ key, climate: { status: 'ok', months: m } });
    expect([forNearest(page(IN)), forNearest(page('k0')), forNearest(page('k0', []))]).toEqual([false, true, false]);
    // Round 382: and 18 more, read the same way under a GBIF key that is not the page's own.
    expect([LIST.keys.length, new Set(LIST.keys).size]).toEqual([884, 884]);
    // The four read from a download of all their records are in it too, so a page of theirs not yet read again says so.
    expect(['k61872', 'k67266', 'k174242', 'k2687649'].filter((k) => !readInPart(k))).toEqual([]);
    // Round 382 (the reviewer's reply 96): how these species are read now is said beside it (`#most-recorded`), and what is said of a page not yet read again stays.
    expect(readFileSync('src/routes/about/how/+page.svelte', 'utf8')).toContain("A page not yet read again from its download says so, no other species' closest climates name it");
  });
  it('4: the frost words on a weather cell part sea', () => {
    const none = { frostDaysPerYear: 0, frostNights: 0, years: 44 };
    expect(frostWording(none, 0.56)).toBe('no frost read in this weather cell');
    expect([frostWording(none, 0.8), frostWording(none, null), frostWording(none)]).toEqual(Array(3).fill('no frost in 44 years'));
    expect(frostWording({ ...none, frostNights: 3 }, 0.56)).toBe('3 frost nights in 44 years');
  });
});
