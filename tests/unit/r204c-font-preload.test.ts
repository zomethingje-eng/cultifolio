/**
 * Round 204's correction (docs/REVIEW-ROUND-204.md, the coordinator's decision of 5 December 2026). Proves:
 *
 * 1. The body face's preload is put into the HTML of a page the server drew (its start script hydrates it), once, after
 *    the charset, with crossorigin as a font asks; a shell for a page drawn on the device gets none, nor does a chunk
 *    that is not a page's head; a chunk that has the link already is left as it is.
 * 2. As served, in every engine, by the browser's guards: r80u layout 13 (no unused preload on a page drawn on the device;
 *    one on a species page), r87l look 1 and r204b 2 (no hydration warning).
 *
 * On af32422: 1 FAILED ($lib/server/font-preload did not exist); r80u layout 13 FAILED in merge5's gate (the layout drew
 * the link on the server and in the browser, so a collection page drawn on the device preloaded a font it did not use).
 */
import { describe, it, expect } from 'vitest';
import { withFontPreload } from '../../src/lib/server/font-preload';

const head = '<!doctype html>\n<html lang="en-GB">\n<head>\n  <meta charset="utf-8" />\n  <meta name="viewport" content="x" />\n';
const ssr = `${head}</head><body><div style="display: contents"><!--[--><p>x</p></div><script>kit.start(app, element, {\n node_ids: [0, 2],\n data: []\n});</script></body></html>`;
const shell = `${head}</head><body><div style="display: contents"><script>kit.start(app, element);</script></div></body></html>`;
const link = '<link rel="preload" as="font" type="font/woff2" href="/_app/immutable/assets/f.woff2" crossorigin="anonymous" />';

describe('r204c 1: the hook preloads the font only where the server drew the page', () => {
  it('a page the server drew gets it once, after its charset', () => {
    const out = withFontPreload(ssr, link);
    expect(out.match(/rel="preload" as="font"/g)).toHaveLength(1);
    expect(out.indexOf(link)).toBeGreaterThan(out.indexOf('<meta charset="utf-8" />'));
    expect(out.indexOf(link)).toBeLessThan(out.indexOf('name="viewport"'));
    expect(withFontPreload(out, link)).toBe(out);
  });
  it('a shell drawn on the device, and a later chunk, are left as they are', () => {
    expect(withFontPreload(shell, link)).toBe(shell);
    expect(withFontPreload('<div>node_ids: [1]</div>', link)).toBe('<div>node_ids: [1]</div>');
  });
  it('the served link names the body face with crossorigin', async () => {
    const { FONT_PRELOAD } = await import('../../src/lib/server/font-preload');
    expect(FONT_PRELOAD).toMatch(/^<link rel="preload" as="font" type="font\/woff2" href="[^"]*source-sans-3-latin-wght-normal[^"]*\.woff2" crossorigin="anonymous" \/>$/);
  });
});

