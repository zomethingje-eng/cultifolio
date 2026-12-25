/**
 * Round 361 (stage 3 of the first-visit rework): the bar under each of the six figures. The words name the figure ranked
 * where the card shows more than one, give their own count of species, and never say 100 in 100; a page draws no bar for a
 * figure it does not have, and none at all without the corpus's table. On acc41f50 neither module function was there, and
 * the ground's place was read from the typical spot while the card showed the median.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { placeWords, barsLine } from '$lib/ui/ref/position-words';
import { FIGURES, figuresOf, placesOf, PositionsTally } from '$dossier/positions';
import { sixAnswers } from '$lib/ui/ref/six-answers';
import { sixPropsOf } from '$lib/ui/ref/six-props';

const dir = 'fixtures/dossiers/s/v3';
const pages = readdirSync(dir).filter((f) => /^[gk]\d+\.json$/.test(f)).map((f) => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
const tally = new PositionsTally();
for (const d of pages) tally.add(d);
const table = tally.table()!;

describe('the words', () => {
  it('each figure in its own word, with its own count', () => {
    expect(placeWords('rain', { at: 82, n: 56012 })).toBe('Wetter than 82 in 100 species with a habitat climate here. 56,012 species counted.');
    expect(placeWords('heat', { at: 3, n: 10 })).toMatch(/^Hotter than 3 in 100 /);
    expect(placeWords('ground', { at: 99, n: 10 })).toMatch(/^Higher than 99 in 100 /);
    expect(placeWords('cold', { at: 91, n: 55000 })).toBe('Its coldest nights are milder than 91 in 100 species with a habitat zone here. 55,000 species counted.');
  });
  it('light and air name what is ranked, since their cards show a range', () => {
    for (const k of ['light', 'air'] as const) expect(placeWords(k, { at: 50, n: 9 })).toContain('by its yearly average');
  });
  it('below one in a hundred is said so, never as 0', () => {
    for (const k of FIGURES) { const w = placeWords(k, { at: 0, n: 9 }); expect(w).toMatch(/^Fewer than 1 in 100 species with a habitat (?:zone|climate) here (?:have|are) /); expect(w).not.toMatch(/\b0 in 100/); }
  });
  it('the line counts the species with a climate, and cold\'s apart where they are fewer', () => {
    expect(barsLine({ climates: 1200, of: { cold: { at: 1, n: 1100 }, rain: { at: 1, n: 1200 } } })).toBe('The bar under each figure shows where this plant’s habitat sits among the 1,200 species with a habitat climate here; for cold, the 1,100 with a habitat zone.');
    expect(barsLine({ climates: 1200, of: { rain: { at: 1, n: 1200 } } })).not.toContain('habitat zone');
    // Round 364 (the reviewer's reply 77, 2): the height bar counts its own.
    expect(barsLine({ climates: 54677, of: { cold: { at: 1, n: 50879 }, ground: { at: 1, n: 49207 } } })).toMatch(/54,677 species with a habitat climate here; for cold, the 50,879 with a habitat zone; for height, the 49,207 with one on record\.$/);
  });
});

describe('a page\'s places', () => {
  it('one for each figure the page has, each 0 to 99, and none without a table or a climate', () => {
    for (const d of pages) {
      const f = figuresOf(d), p = placesOf(table, d);
      if (!f) { expect(p).toBeNull(); continue; }
      expect(Object.keys(p!.of).sort()).toEqual(FIGURES.filter((k) => f[k] !== null).sort());
      for (const x of Object.values(p!.of)) { expect(x.at).toBeGreaterThanOrEqual(0); expect(x.at).toBeLessThanOrEqual(99); }
      expect(placesOf(null, d)).toBeNull();
    }
  });
  it('the ground ranked is the median the card shows', () => {
    for (const d of pages) {
      const f = figuresOf(d); if (!f) continue;
      const six = sixAnswers(sixPropsOf(d)!)!;
      expect(f.ground).toBe(six.ground.range?.p50 ?? null);
    }
  });
});
