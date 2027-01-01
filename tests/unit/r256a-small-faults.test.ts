/**
 * Round 256 (the UX hand-off's rounds 93, 95 and 98): the small faults, read from the source and the phone row's words.
 *
 * 1. (95) A browse row on a phone says its cells in two lines: the English name, family and range; the figures as one run
 *    with their words. A figure the index lacks keeps its label and its cell's words; a species with no habitat climate
 *    says the climate cell's words once (rule 2).
 * 2. (93.1) Every shown scroller holds what it scrolls; one hidden (.sr) stays out of the flow.
 * 3. (93.7) The report form's foot never says "to choose above" or "to choose below".
 *
 * On 7f636624: 1 FAILED (no row-run.ts); 2 FAILED (no such rule); 3 FAILED (the template's words). (93.10, Add a plant
 * on a phone, is r256b 5's, drawn: r85q allows no new source-text test of markup.)
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const w = { lows: true, low: (c: number) => `${c.toFixed(1).replace('-', '−')} °C`, rain: (mm: number) => `${mm} mm`, fmt: (n: number) => n.toLocaleString('en-GB'), yours: false };

describe('r256a: the small faults', () => {
  it('1. a phone row: its cells in two lines, each with its words', async () => {
    const { rowAbout, rowRun } = await import('$lib/browse/row-run');
    expect(rowAbout({ common: 'Gray copiapoa', family: 'Cactaceae', where: 'Chile North', only: true })).toBe('Gray copiapoa · Cactaceae · Chile North · only here');
    expect(rowAbout({ family: 'Cactaceae', where: 'Chile North' })).toBe('Cactaceae · Chile North');
    const known = { climateKnown: true, climateCell: 'known', low: -0.5, night: 8, rain: 552, yr: 'winter' as const, grown: 60488 };
    const said = (x: Parameters<typeof rowRun>[0], how = w) => rowRun(x, how).map((l) => l.replace(/\u00a0/g, ' ').replace(/\u2212/g, '-')); // round 425: the cold a line each, the figure first
    expect(said(known)).toEqual(["8.0 °C · coldest month's nights, average", '-0.5 °C · record low', '552 mm of rain a year · wet winters · 60,488 grown']);
    expect(said(known, { ...w, yours: true }).at(-1)).toMatch(/ · you grow this$/);
    // A climate and no record low: the page has none (round 425).
    expect(said({ ...known, low: null }).slice(0, 2)).toEqual(["8.0 °C · coldest month's nights, average", 'no record low on this page']);
    // No record lows in this index at all.
    expect(said(known, { ...w, lows: false }).slice(0, 2)).toEqual(["8.0 °C · coldest month's nights, average", 'record low not in this index']);
    // Columns this index lacks.
    expect(said({ ...known, night: undefined, rain: undefined, yr: undefined })).toEqual(['-0.5 °C · record low', "coldest month's nights not in this index · rain a year not in this index · season not in this index · 60,488 grown"]);
    // No habitat climate: the cell's words once, not four times.
    const none = { climateKnown: false, climateCell: 'not checked', low: null, night: null, rain: null, yr: null, grown: null };
    expect(said(none)).toEqual(['habitat climate not checked · grown not counted']);
    expect(said(none).join(' ').match(/not checked/g)).toHaveLength(1);
  });

  it('2. a shown scroller is a containing block; a hidden one is not', () => {
    const css = readFileSync('src/lib/ui/theme.css', 'utf8');
    expect(css).toMatch(/\.scroll-x:not\(\.sr\) \{ position: relative; \}/);
  });

  it('3. the report form\'s foot is sentences', () => {
    const src = readFileSync('src/lib/growers/ReportForm.svelte', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '');
    expect(src).not.toMatch(/to choose (above|below)/);
    expect(src).toContain('Still to choose: ');
    // Round 458: the licence named and linked; read in the file as it is, since the photograph's accept="image/*" opens what reads as a comment.
    expect(readFileSync('src/lib/growers/ReportForm.svelte', 'utf8')).toContain('{footLine} Open to reuse with credit ({@render licence()}).');
  });

});
