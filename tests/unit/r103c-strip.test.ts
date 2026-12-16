/**
 * Round 103 (docs/PLAN-103.md, a and b; the launch review's round 2): the habitat in short, as drawn. With a climate, each
 * figure with its source and, under them, the records and grid cells it is read from; with none, the state and the page's
 * reason, never a blank cell; pending said as pending (rule 2). A word with a tip is a button whose tip is empty until it
 * opens, so a closed tip adds nothing to the page's text; as served, before the page starts, the word is a link to its
 * glossary entry (round 214).
 *
 * Round 156 (the look hand-off's 50): the six as cards, each card's working in a closed panel in the served HTML; round
 * 160 (its 54): no dashes on a page with no climate, one band with the state, the reason and the sentence that the six are
 * not shown. Moved here.
 *
 * On f7f2867: the strip had no records line and drew nothing for a page without a climate, and there was no Term: the
 * first three tests FAILED (the fourth guards the figures it drew then).
 */
import { describe, it, expect } from 'vitest';
import HabitatLine from '$lib/ui/ref/HabitatLine.svelte';
import Term from '$lib/ui/ref/Term.svelte';
import { TERMS } from '$lib/ui/ref/terms';
import { trustHtml } from '$lib/ui/ref/trust-words';

const months = Array.from({ length: 12 }, (_, i) => ({ tmax: 25 + (i % 3), tmin: 8 + (i % 4), precipMm: 10 + i, dli: 20 + i }));
const draw = async (props: Record<string, unknown>) => {
  const { render } = await import('svelte/server');
  return render(HabitatLine, { props: { units: 'metric', ...props } as never }).body.replace(/<!--[\s\S]*?-->/g, '');
};
const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

describe('r103c: the habitat in short', () => {
  it('with a climate: the records and cells under the figures, with "How"', async () => {
    // Round 269 (UX-5 4.1, point 4): the line is the server's markup (trust-words.ts), worded to what each tile is.
    const trust = trustHtml({ records: 521, cells: 48, wild: true, few: false, coarse: null, spot: { years: 44 }, ground: 'range' });
    const h = await draw({ months, extremes: { minP01: -2.5 }, records: 521, cells: 48, trust });
    expect(text(h)).toContain('From 521 wild records in 48 grid cells. The cold figure is at one typical spot, over 44 years. The others are taken across the cells. Fog, dew and shade are not measured.');
    // Round 186: the line that says what the site is stands between them (the review hand-off's 71.6).
    expect(text(h)).toMatch(/not measured\..* How this is worked out Cultifolio is a free plant reference\..* Tap a figure for its range, its working and its day read\./);
    // Round 256 (the UX hand-off's 93.2): no link's whole text is "How" (it read on into the site's sentence below).
    expect(h).not.toMatch(/>How<\/a>/);
    expect(h).toContain('href="/about/how#climate"');
  });

  it('with no habitat climate: the state and the reason, no figure', async () => {
    const h = await draw({ months: [], state: 'none', why: 'None can be derived: 69 in-range records at 66 places, none placed to within 10 km.' });
    expect(text(h)).toContain('No habitat climate. None can be derived: 69 in-range records at 66 places, none placed to within 10 km.');
    // Round 160: no dash stands for a figure; the band says the six are not shown.
    expect(h).not.toContain('dashes');
    expect(h).not.toMatch(/<b>–<\/b>/);
    expect(text(h)).toContain('The six habitat figures are not shown for this species.');
    expect(text(h)).not.toMatch(/\d °C/);
    expect(h).toContain('href="#s-climate"');
  });

  it('pending is said as pending, not as none (rule 2)', async () => {
    const h = text(await draw({ months: [], state: 'pending', why: 'It has not been derived yet; this is not a refusal.' }));
    expect(h).toContain('Habitat climate pending. It has not been derived yet; this is not a refusal.');
    expect(h).not.toContain('No habitat climate');
  });

  it('each figure keeps its source; a closed tip adds no words', async () => {
    const h = await draw({ months, extremes: { minP01: -2.5 }, records: 3, cells: 2 });
    const t = text(h);
    // Round 114: the six answers' words.
    expect(t).toMatch(/Cold [-−]?2\.5 °C the coldest night in 100, at a typical spot/);
    expect(t).toMatch(/[-−]?2\.5 °C : the Cold floor , 1 night in 100 is colder at a typical spot/); // in its panel, the tip's button set apart by the tags' removal
    // Round 156: each card's panel is in the HTML, closed.
    for (const k of ['cold', 'heat', 'rain', 'light', 'air', 'ground']) expect(new RegExp(`<details[^>]*id="six-${k}"[^>]*>`).exec(h)?.[0] ?? '').not.toMatch(/^$| open/);
    expect(t).toContain('NASA POWER');
    expect(t).toMatch(/Rain \d+ mm a year, monthly medians added/);
    expect(t).toMatch(/Light 20–31 DLI lowest to highest month, under open sky lowest to highest month CHELSA/);
    expect(t).not.toContain(TERMS.coldFloor.tip.slice(0, 30));
    // Round 214: as served, before the page has started, a term is a link to its glossary entry; once started, the button.
    expect(h).toMatch(/<a class="tw[^"]*" href="\/glossary#[\w-]+"/);
  });

  it('a term is a named link to its glossary entry as served (the button once started), its tip region empty until opened', async () => {
    const { render } = await import('svelte/server');
    const h = render(Term, { props: { k: 'dli' } }).body.replace(/<!--[\s\S]*?-->/g, '');
    // Round 214 (the owner's rule of 6 December 2026, b): a tap before the page starts follows the link.
    expect(h).toMatch(/<a class="tw[^"]*" href="\/glossary#[\w-]+">DLI<\/a>/);
    expect(h).not.toContain('aria-describedby');
    expect(h).toMatch(/<span class="tip[^"]*" id="tip-[^"]+" role="status" hidden=""><\/span>/);
  });
});
