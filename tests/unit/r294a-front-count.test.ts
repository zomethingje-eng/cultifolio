/**
 * Round 294: the live check reads the front page's species count as round 271 says it.
 *
 * Round 271's front page says the count in the line under the headline, "72,372 species, every figure with its source.",
 * and no longer in round 263's sentence ("… species, a habitat climate for …"). The live check read only the older
 * wordings, so after the deploy of 390b0262 (17 December 2026) it found the card's count and not the page's and failed,
 * the Worker already live and the page right.
 *
 * On 390b0262: there was no scripts/live-check-front.mjs and the live check's own pattern read "not found" from the
 * served front page; this FAILED (no such module).
 */
import { describe, it, expect } from 'vitest';
import { frontCount, cardCount } from '../../scripts/live-check-front.mjs';

describe('the front page\'s count, as the live check reads it', () => {
  it('round 360\'s proof numbers, the reference\'s count and not the climates\'', () => {
    const html = '<body><p>Every figure shows where it came from.</p><dl><div><dt>habitat climates, of 73,372 species</dt><dd>54,677</dd></div></dl></body>';
    expect(frontCount(html)).toBe('73,372');
  });
  it('round 271\'s line under the headline', () => {
    const html = '<p class="frontwhat">72,372 species, every figure with its source. Free and <a href="/about#source">open source</a>, with no account.</p>';
    expect(frontCount(html)).toBe('72,372');
  });
  it('the page\'s own count, not the card\'s rounded one, whose alt says the same words in the head', () => {
    const html = '<html><head><meta property="og:image:alt" content="Cultifolio. More than 69,000 species, every figure with its source. No account, open source." /></head><body><p>72,372 species, every figure with its source. Free and open source.</p></body></html>';
    expect(frontCount(html)).toBe('72,372');
    expect(cardCount(html)).toBe('69,000');
    // and a body that only repeats the card's words says no count of its own
    expect(frontCount('<body><p>More than 69,000 species, every figure with its source.</p></body>')).toBeNull();
  });
  it('the reference\'s count, not the count with a climate said further down the page', () => {
    const html = '<p>72,372 species, every figure with its source.</p><ol><li>The habitat climate of 54,145 species, month by month, with every source named.</li></ol>';
    expect(frontCount(html)).toBe('72,372');
  });
  it('the description\'s "sourced habitat climate for" is not the count\'s sentence', () => {
    // The head's description says "72,372 species, sourced habitat climate for 54,145": no wording here reads it, so a
    // page that lost its own line is "not found", not a figure taken from the head.
    expect(frontCount('<meta name="description" content="A reference: 72,372 species, sourced habitat climate for 54,145." />')).toBeNull();
  });
  it('the older wordings, where an older page is still served', () => {
    expect(frontCount('<p>70,372 species, a habitat climate for 51,204 of them, and every figure names its source</p>')).toBe('70,372');
    expect(frontCount('<p>47,111 of 61,372 species, and every figure says where it came from</p>')).toBe('61,372');
    expect(frontCount('<h1 class="t">48,375 species, and every figure</h1>')).toBe('48,375');
    expect(frontCount('<p>48,375 plant species</p>')).toBe('48,375');
  });
  it('a page that says no count is null, which the live check fails on', () => {
    expect(frontCount('<h1>Where each plant grows wild.</h1>')).toBeNull();
  });
  it('the card\'s count is its alt\'s', () => {
    expect(cardCount('<meta property="og:image:alt" content="Cultifolio. More than 69,000 species, every figure with its source." />')).toBe('69,000');
    expect(cardCount('<meta property="og:image" content="https://cultifolio.com/og.png" />')).toBeNull();
  });
});
