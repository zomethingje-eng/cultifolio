/**
 * Round 379 (Design's reply 14, 5): the two figures the comparison box draws. Proves:
 *
 * 1. Every sentence that sets two like figures side by side carries both as numbers and exactly as it prints them, in both
 *    units; one that sets two unlike things, or one alone, carries neither.
 * 2. The sentence in parts is the sentence, word for word, with the reader's figure and the habitat's each marked once.
 * 3. The two marks keep their order, the lower at the left, never past the line's ends; two figures a degree apart stand
 *    near each other, not at its two ends; the typical places' span holds the habitat's own mark's side of it.
 * 4. app.html's line marks the kind kept before the first paint, and reads the mark kept before round 379 as the usual kind.
 *
 * On f5dfdb10: every test FAILED (no `at` on a comparison, no beside-marks.ts; the line knew only "1").
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { coldBeside, lightBeside, lampBeside, outdoorsBeside, type Beside, type BesideHabitat, type BesideYours } from '$core/beside';
import { besideParts, besidePlaces } from '$lib/ui/ref/beside-marks';

const H: BesideHabitat = { yearLowC: 6.2, years: 39, coldMonthC: 9, darkest: 30.1 };
const y = (o: Partial<BesideYours>): BesideYours => ({ floorC: null, ppfd: null, lightHours: null, ...o });
const all = (units: 'us' | 'metric'): Array<[string, Beside | null]> => [
  ['a coldest night', coldBeside({ name: 'Windowsill', yours: y({ floorC: 8 }), habitat: H, units })],
  ['below zero', coldBeside({ name: 'Greenhouse', yours: y({ floorC: -10.5 }), habitat: H, units })],
  ['the same figure twice', coldBeside({ name: 'Windowsill', yours: y({ floorC: 6.2 }), habitat: H, units })],
  ['a room at night', coldBeside({ name: 'Windowsill', yours: y({ floorC: 13, floorRoom: true }), habitat: H, units })],
  ['a day of light', lightBeside({ name: 'Windowsill', yours: y({ ppfd: 296, lightHours: 8 }), habitat: H })],
  ['the location', outdoorsBeside({ coldMonthC: 3, habitat: H, units })]
];

describe('r379d: the comparison box\'s two figures', () => {
  it('1 and 2: both figures as printed, and the words unchanged', () => {
    for (const units of ['metric', 'us'] as const) for (const [what, b] of all(units)) {
      expect(b?.at, what).toBeTruthy();
      const parts = besideParts(b!.text, b!.at);
      expect(parts.map((p) => p.t).join(''), what).toBe(b!.text);
      expect(parts.filter((p) => p.k).map((p) => p.k), what).toEqual(['yo', 'its']);
      expect(parts.find((p) => p.k === 'yo')!.t, what).toBe(b!.at!.yoursS);
      expect(parts.find((p) => p.k === 'its')!.t, what).toBe(b!.at!.itsS);
    }
  });
  it('1: two unlike figures, or one alone, are not drawn', () => {
    const none = [coldBeside({ name: 'Windowsill', yours: y({ floorC: 8 }), habitat: { ...H, yearLowC: null }, units: 'metric' }), lightBeside({ name: 'Windowsill', yours: y({ ppfd: 296 }), habitat: H }), lampBeside(14, [10, 14])];
    for (const b of none) { expect(b).toBeTruthy(); expect(b!.at).toBeUndefined(); expect(besideParts(b!.text, b!.at)).toEqual([{ t: b!.text }]); }
  });
  it('3: the marks', () => {
    for (const [a, b] of [[-28, 6.2], [5, 6.2], [40, 6.2], [6.2, 6.2]]) {
      const p = besidePlaces({ yours: a, its: b, yoursS: '', itsS: '' });
      expect(Math.sign(p.yours - p.its)).toBe(Math.sign(a - b));
      for (const v of [p.yours, p.its]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }
    }
    const near = besidePlaces({ yours: 5.2, its: 6.2, yoursS: '', itsS: '' });
    expect(near.its - near.yours).toBeLessThan(10);
    const s = besidePlaces({ yours: 12, its: 6.2, lo: 4.4, hi: 8.6, yoursS: '', itsS: '' });
    expect(s.lo!).toBeLessThan(s.its); expect(s.hi!).toBeGreaterThan(s.its); expect(s.yours).toBeGreaterThan(s.hi!);
  });
  it('4: the kind kept is marked before the first paint', () => {
    const script = [...readFileSync('src/app.html', 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];
    const run = (m: Record<string, string>) => {
      const dataset: Record<string, string> = {};
      runInNewContext(script, { location: { pathname: '/species/copiapoa-cinerea', search: '', replace() {} }, document: { referrer: '', documentElement: { dataset } }, history: { length: 2 }, localStorage: { getItem: (k: string) => m[k] ?? null, setItem() {}, removeItem() {} }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, navigator: {}, matchMedia: () => ({ matches: false }), window: {} });
      return dataset.beside;
    };
    expect(run({ 'cultifolio.beside': 'night both long' })).toBe('night both long');
    expect(run({ 'cultifolio.beside': '1' })).toBe('year');
    expect(run({})).toBeUndefined();
  });
});
