/**
 * Round 420 (docs/REVIEW-ROUND-420.md): what a search engine is told of a plant Kew lists only as a cultigen. Its description never says the plant
 * is native to "as a cultigen from Peru", nor to the region the crop comes from.
 *
 * On 72197919: FAILED (the tomato's description held 'native to “as a cultigen from Peru”').
 */
import { describe, it, expect } from 'vitest';
import * as head from '$lib/ui/ref/head';

const describeOf = (area: string | undefined, native: string[]) => head.noClimateDescription({ name: { scientific: 'Testia sativa', family: 'Solanaceae' }, climate: { status: 'none' }, native: native.length, nativeNames: native, photos: 3, summary: false, kew: { area } } as never) ?? "";

describe('round 420: a cultigen in the head', () => {
  it('Kew\'s words are quoted as its area, and nothing is said to be native', () => {
    for (const a of ['as a cultigen from Peru', 'as a naturalised artificial hybrid']) {
      const d = describeOf(a, ['Peru']);
      expect(d).toContain(`Kew gives its area “${a}” (WCVP)`);
      expect(d).not.toMatch(/native to/);
    }
    expect(describeOf('as a cultigen derived from two plants of the western side of South America, from Peru', ['Peru'])).not.toMatch(/native to/);
  });
  it('a wild plant is said as before', () => {
    expect(describeOf('Peru to N. Chile', ['Peru'])).toContain('native to “Peru to N. Chile” (WCVP, in Kew\'s words)');
    expect(describeOf(undefined, ['Peru'])).toContain('native to Peru (WCVP)');
  });
});
