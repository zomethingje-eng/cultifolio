/**
 * Round 442, part A, 1 (the outside reviews of 29 December 2026): the light box of a space's editor. Proves that a figure
 * whose unit is changed is the same light in the other unit, that it is saved as it was stored while its text is the
 * form's own, that a typed figure is read in the unit shown, whatever its digits, and that a dim reading in lux keeps a tenth.
 *
 * On 5c912c67: all five FAILED (no `heldAs`, `lightOf` or `ppfdToLux`; 185 lux was 3).
 */
import { describe, expect, it } from 'vitest';
import { heldAs, lightOf, luxToPpfd, ppfdToLux } from '$climate/lens-spaces';

describe('r442a: the light box', () => {
  it('185 µmol is 10,000 lux, and back is 185', () => {
    const lux = heldAs(185, 'lux')!;
    expect(lux).toEqual({ text: '10000', umol: 185 });
    const now = lightOf(lux.text, 'lux', lux);
    expect(now).toBe(185);
    expect(heldAs(now, 'umol')).toEqual({ text: '185', umol: 185 });
  });
  it('a stored figure comes through any number of changes of unit exactly', () => {
    for (const v of [0.5, 3.4, 12.345, 100.3, 296, 777.77, 2999]) {
      let held = heldAs(v, 'umol')!;
      for (const u of ['lux', 'umol', 'lux', 'umol'] as const) held = heldAs(lightOf(held.text, u === 'lux' ? 'umol' : 'lux', held), u)!;
      expect(held).toEqual({ text: String(v), umol: v });
    }
  });
  it('typed over, the same digits in lux are another light', () => {
    expect(lightOf('185', 'lux', null)).toBe(3.4);
    expect(lightOf('16000', 'lux', heldAs(185, 'lux'))).toBe(296);
    expect(lightOf('185', 'umol', null)).toBe(185);
  });
  it('empty is none, a word is not a number, and nothing is held of either', () => {
    expect([lightOf(' ', 'lux'), lightOf('bright', 'lux'), lightOf('bright', 'umol')]).toEqual([null, NaN, NaN]);
    expect([heldAs(null, 'lux'), heldAs(NaN, 'umol')]).toEqual([null, null]);
  });
  it('to a tenth under 100, whole from there', () => {
    expect([185, 1000, 5400, 5406, 16000, 100000].map(luxToPpfd)).toEqual([3.4, 18.5, 99.9, 100, 296, 1850]);
    expect([3.4, 296, 1850].map(ppfdToLux)).toEqual([184, 16000, 100000]);
  });
});
