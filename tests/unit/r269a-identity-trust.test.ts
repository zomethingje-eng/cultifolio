/**
 * Round 269 (UX-5 4.1, points 1 and 4; amendments 5, 6 and 7): the identity line under the common names and the trust line
 * under the six tiles (src/lib/ui/ref/identity-words.ts, trust-words.ts). The page draws both from its own record; that
 * they are on the page, with and without script, is tests/e2e/r269b-trail-still.spec.ts's r269b 2.
 *
 * 1. The identity line: Kew's life form quoted, "An" before a vowel, the native regions (two, then "and N more"); no life
 *    form, "Native to"; a cultigen never "native to"; no native range, no line; every word escaped.
 * 2. The trust line: worded to what is true of each tile. Only the cold figure is at the typical spot (NASA POWER); the
 *    others are taken across the cells; with no cold floor every figure is; the ground at the typical cell where the
 *    record has no range; "wild records" only where the records were tested against a native range; the few-records and
 *    30 km links; the fixed sentence always.
 *
 * On da54ee79 (before round 269): neither module existed; this file FAILED.
 */
import { describe, it, expect } from 'vitest';
import { identityHtml, identityText, regionsShort } from '../../src/lib/ui/ref/identity-words';
import { trustText, trustHtml } from '../../src/lib/ui/ref/trust-words';

describe('r269a 1: the identity line', () => {
  it('the life form quoted, "An" before a vowel, two regions then "and N more"', () => {
    expect(identityText({ lifeform: 'subshrub', native: ['Angola', 'Namibia'] })).toBe('A “subshrub”, in Kew’s words · native to Angola and Namibia');
    expect(identityText({ lifeform: 'annual', native: ['Chile', 'Peru', 'Bolivia', 'Ecuador', 'Colombia'] })).toBe('An “annual”, in Kew’s words · native to Chile, Peru and 3 more');
    expect(identityText({ lifeform: 'Epiphyte', native: ['Cuba'] })).toBe('An “Epiphyte”, in Kew’s words · native to Cuba');
    expect(regionsShort(['A', 'B', 'C'])).toBe('A, B and 1 more');
  });
  it('no life form: "Native to"; a cultigen: its region of origin, never "native to"; no range: no line', () => {
    expect(identityText({ lifeform: null, native: ['Angola'] })).toBe('Native to Angola');
    expect(identityText({ lifeform: '  ', native: ['Angola'] })).toBe('Native to Angola');
    expect(identityText({ lifeform: 'perennial', native: ['Peru'], cultigen: 'as a cultigen from Peru' })).toBe('A “perennial”, in Kew’s words · Peru (as a cultigen)');
    expect(identityText({ lifeform: null, native: ['Japan'], cultigen: 'as a naturalised artificial hybrid' })).toBe('Japan (as an artificial hybrid)');
    expect(identityText({ lifeform: 'tree', native: [] })).toBeNull();
    expect(identityHtml({ lifeform: 'tree', native: [] })).toBeNull();
  });
  it('every word escaped', () => {
    const h = identityHtml({ lifeform: '<b>x</b>', native: ['A & B'] })!;
    expect(h).toContain('&lt;b&gt;x&lt;/b&gt;');
    expect(h).toContain('A &amp; B');
    expect(h).toMatch(/^<p class="ident" id="identity-line">/);
  });
});

describe('r269a 2: the trust line', () => {
  const base = { records: 521, cells: 202, wild: true, few: false, coarse: null, spot: { years: 44 }, ground: 'range' as const };
  it('the cold figure at the typical spot; the others across the cells; the fixed sentence', () => {
    expect(trustText(base)).toBe('From 521 wild records in 202 grid cells. The cold figure is at one typical spot, over 44 years. The others are taken across the cells. Fog, dew and shade are not measured.');
  });
  it('no cold floor: every figure across the cells; the ground at the typical cell where there is no range', () => {
    expect(trustText({ ...base, spot: null })).toBe('From 521 wild records in 202 grid cells. Each figure is taken across the cells. Fog, dew and shade are not measured.');
    expect(trustText({ ...base, ground: 'cell' })).toContain('The others are taken across the cells, the ground at the typical cell.');
    expect(trustText({ ...base, spot: { years: null } })).toContain('The cold figure is at one typical spot. The others');
  });
  it('"wild records" only where tested against a range; few records and 30 km link their notes', () => {
    expect(trustText({ ...base, wild: false })).toMatch(/^From 521 records in 202 grid cells\./);
    expect(trustText({ ...base, records: 1, cells: 1 })).toMatch(/^From 1 wild record in 1 grid cell\./);
    const few = trustHtml({ ...base, records: 7, cells: 3, few: true });
    expect(few).toContain('<a class="few" href="#few-records" id="few-records-line">7 wild records</a>');
    const coarse = trustHtml({ ...base, coarse: { km: 30 }, spot: null });
    expect(coarse).toContain('<a class="few" href="#coarse-records" id="coarse-line">placed only to within 30 km</a>, in 202 areas.');
    expect(trustText({ ...base, coarse: { km: 30 }, spot: null })).toContain('Each figure is taken across the areas.');
  });
  it('no counts: the fixed sentence alone', () => {
    expect(trustText({ ...base, records: null, cells: null })).toBe('Fog, dew and shade are not measured.');
  });
});
