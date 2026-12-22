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
  it('with a climate: "How we know" over the figures, what is not measured under them, and the method\'s link', async () => {
    // Round 358: the records and the years are said over the figures; rounds 269 to 357 said them, and at how many places
    // each figure was taken, in the line under them (each figure's sheet says it now).
    const trust = trustHtml({ records: 521, cells: 48, wild: true, few: false, coarse: null });
    const source = { occurrences: { total: 900, georeferencedUsed: 521, uncertaintyMaxM: 10000 }, climate: { records: 521, cells: 48 }, wild: true };
    const h = await draw({ months, extremes: { minP01: -2.5 }, records: 521, cells: 48, trust, source });
    expect(text(h)).toMatch(/How we know\. 521 wild records, inside Kew's native range\./);
    expect(text(h)).not.toContain('grid cells. The cold figure');
    expect(text(h)).toMatch(/Fog, dew and shade are not measured\..* How this is worked out/);
    // Round 256 (the UX hand-off's 93.2): no link's whole text is "How" (it read on into the sentence below).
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
    // Round 358: one short sentence says what each figure is, and its source stands under it (round 114's words before).
    expect(t).toMatch(/Cold [-−]?2\.5 °C One night in a hundred is colder NASA POWER/);
    expect(t).toMatch(/[-−]?2\.5 °C : the Cold floor , 1 night in 100 is colder at a typical spot/); // in its panel, the tip's button set apart by the tags' removal
    // Round 156: each card's panel is in the HTML, closed.
    for (const k of ['cold', 'heat', 'rain', 'light', 'air', 'ground']) expect(new RegExp(`<details[^>]*id="six-${k}"[^>]*>`).exec(h)?.[0] ?? '').not.toMatch(/^$| open/);
    expect(t).toContain('NASA POWER');
    expect(t).toMatch(/Rain \d+ mm Rain in a year, its months added CHELSA 1981–2010/);
    expect(t).toMatch(/Light 20–31 DLI Daily light under open sky darkest to brightest month · CHELSA/);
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
