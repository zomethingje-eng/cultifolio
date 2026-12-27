/**
 * r383b: a position written out in the Wikipedia text a page quotes. A plant CITES lists has its places rounded to a tenth of a
 * degree (rounds 180, 375, 377), and the text of one such orchid gave a village's to six decimals. Proves:
 * 1. For such a plant each written position is left out of the quotation, marked "[…]", in decimals and in degrees and minutes.
 * 2. A height, a length, a year, a temperature and a DOI stay as they are.
 * 3. The text of a plant not listed is not touched, nor is the stored page.
 * On a3fa8258's cites-points.ts: 1 FAILED (the text was given whole), 2 FAILED (there was no such function), 3 passed and holds.
 * The positions here are made up.
 */
import { describe, expect, it } from 'vitest';
import { asServed, withoutPosition } from '../../src/lib/core/cites-points';

const page = (text: string, cites: unknown = { status: 'ok', appendix: 'II' }) => ({ cites, summary: { text, url: 'https://en.wikipedia.org/wiki/X' }, occurrences: { open: [[12.3456, 45.6789, 'by']] } });
const text = (d: unknown) => (d as { summary: { text: string } }).summary.text;

describe('r383b 1: left out and marked', () => {
  it.each([
    ['It is found in Someplace (geographical coordinates 12.345678,98.765432) but is rare.', 'It is found in Someplace […] but is rare.'],
    ['It grows at 12.3456° S, 45.6789° W on rock.', 'It grows at […] on rock.'],
    ['Known from one hill, 12°34′56″S 45°12′30″W, only.', 'Known from one hill, […], only.'],
    ["Known from 12° 34' N, 45° 12' E.", 'Known from […].']
  ])('%s', (a, b) => expect(text(asServed(page(a)))).toBe(b));
  it('for a listing that is not decided too', () => {
    expect(text(asServed(page('At 12.3456, 45.6789.', { status: 'undecided' })))).toBe('At […].');
  });
});
describe('r383b 2: what is no position', () => {
  it.each([
    'Stems 1.25 to 2.75 cm long, at 1,200 to 1,850 metres, described in 1845.',
    'Leaves 0.75 by 1.25 cm; flowers 2.55 cm, 3.05 cm with the spur.',
    'It takes −5.55 °C, and 10°C at night, 25°C by day.',
    'See doi 10.1234/abc.123.4567.'
  ])('%s', (t) => expect(withoutPosition(t)).toBe(t));
});
describe('r383b 3: only where the places are rounded', () => {
  it('a plant not listed keeps its text, and the stored page is not changed', () => {
    const t = 'At 12.3456, 45.6789.', free = { ...page(t, { status: 'none' }), climate: { status: 'ok', cells: 9 }, occurrences: { open: [0, 1, 2, 3].map((i) => [12.3456 + i, 45.6789 + i, 'by']) } /* four places: rounds 419 to 421 */ }, kept = page(t);
    expect(text(asServed(free))).toBe(t); asServed(kept); expect(text(kept)).toBe(t);
  });
});
