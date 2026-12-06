/**
 * Round 214 (docs/REVIEW-ROUND-214.md; the coordinator's terms for the °C | °F form). /api/units sets the units cookie and
 * sends the reader back; the way back is a path on this site only, so the route is no open redirect.
 *
 * Proves: a path on this site comes back as it was, with its query and fragment; every foreign or ambiguous return
 * address (another host, a scheme, `//host`, `/\host`, a tab or newline a browser would drop, a path that parses to one
 * beginning `//`, an empty one) is the front page.
 *
 * On cc04fae: FAILED (no such route).
 */
import { describe, it, expect } from 'vitest';
import { _sameSiteBack as back } from '../../src/routes/api/units/+server';

describe('r214c: /api/units goes back to this site only', () => {
  it('keeps a path on this site, with its query and fragment', () => {
    expect(back('/species/copiapoa-cinerea')).toBe('/species/copiapoa-cinerea');
    expect(back('/?by=genus&from=W')).toBe('/?by=genus&from=W');
    expect(back('/species/copiapoa-cinerea#year')).toBe('/species/copiapoa-cinerea#year');
  });
  it('sends every foreign or ambiguous address to the front page', () => {
    for (const v of [
      '',
      'https://evil.example/',
      'http://evil.example',
      'javascript:alert(1)',
      'evil.example',
      '//evil.example/',
      '///evil.example/',
      '/\\evil.example',
      '/\t/evil.example',
      '/\n/evil.example',
      '/.//evil.example',
      '/a/..//evil.example'
    ]) expect(back(v), JSON.stringify(v)).toBe('/');
  });
});
