/**
 * The site's faces, brought in at a page change (round 387; Design's reply 16).
 *
 * theme.css asks for them with `font-display: optional`: a face that is not there within about a tenth of a second is not
 * drawn on that page, so nothing moves under a reader when it lands. But a browser holds that answer for as long as the
 * document lives, and the site changes pages without a new document: text drawn on the second page, and every page after,
 * stayed in the stand-in until a reload (Chromium, WebKit and Firefox alike). So once a page's fonts are in, each face it
 * asked for is taken again, from the browser's cache, and kept aside (`takeFaces`); as the next page is about to be drawn
 * they are added as faces of their own, which stand before the first (`addFaces`). The change falls with the new page.
 *
 * No page change waits for a face: one not yet taken comes in at the change after. (Waiting up to 150 ms held the form a
 * plant was just added from on the screen, its next free number showing: r104b 4, on GitHub's WebKit.)
 */
const taken = new Set<string>();
let aside: FontFace[] = [];

export async function takeFaces(): Promise<void> {
  await document.fonts.ready;
  const asked = new Set([...document.fonts].filter((f) => f.status === 'loaded' || f.status === 'error').map((f) => id(f.family, f.style, f.unicodeRange)));
  const waits: Promise<unknown>[] = [];
  for (const sheet of document.styleSheets) {
    let rules: CSSRuleList;
    try { rules = sheet.cssRules; } catch { continue; }
    for (const r of rules) {
      if (!(r instanceof CSSFontFaceRule)) continue;
      const get = (p: string) => r.style.getPropertyValue(p);
      const src = get('src'), family = get('font-family').replace(/["']/g, ''), style = get('font-style') || 'normal', range = get('unicode-range');
      const k = id(family, style, range);
      if (!src.includes('url(') || taken.has(k) || !asked.has(k)) continue;
      taken.add(k);
      const at = src.replace(/url\(["']?([^"')]+)["']?\)/g, (_, u: string) => `url("${new URL(u, sheet.href ?? document.baseURI).href}")`);
      const face = new FontFace(family, at, { style, weight: get('font-weight'), unicodeRange: range, display: 'swap' });
      waits.push(face.load().then(() => aside.push(face), () => taken.delete(k))); // not answered: asked again on a later page
    }
  }
  await Promise.all(waits);
}

/** Adds what is aside, at once. */
export function addFaces(): void {
  for (const f of aside) document.fonts.add(f);
  aside = [];
}

/** One name for a face, whichever way an engine writes its range ("U+0-FF", "U+0000-00FF"). */
export const id = (family: string, style: string, range: string): string =>
  `${family.replace(/["']/g, '')}|${style}|${range.toUpperCase().replace(/\s/g, '').split(',')[0].replace(/(^U\+|-)0+(?=[0-9A-F])/g, '$1')}`;
