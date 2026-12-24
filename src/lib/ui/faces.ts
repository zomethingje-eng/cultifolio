/**
 * The site's faces, brought in at a page change (round 387; Design's reply 16).
 *
 * theme.css asks for them with `font-display: optional`: a face that is not there within about a tenth of a second is not
 * drawn on that page, so nothing moves under a reader when it lands. But a browser holds that answer for as long as the
 * document lives, and the site changes pages without a new document: text drawn on the second page, and every page after,
 * stayed in the stand-in until a reload (Chromium, WebKit and Firefox alike). So before the next page is drawn, each face
 * the page has asked for is taken again, from the browser's cache by then, and added as a face of its own, which stands
 * before the first. The change then falls with the new page and not under a line being read.
 *
 * A face not back within `cap` ms does not hold the page: it is taken at the next change.
 */
const taken = new Set<string>();

export async function bringFaces(cap = 150): Promise<void> {
  const asked = new Set([...document.fonts].filter((f) => f.status !== 'unloaded').map((f) => id(f.family, f.style, f.unicodeRange)));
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
      const at = src.replace(/url\(["']?([^"')]+)["']?\)/g, (_, u: string) => `url("${new URL(u, sheet.href ?? document.baseURI).href}")`);
      const face = new FontFace(family, at, { style, weight: get('font-weight'), unicodeRange: range, display: 'swap' });
      waits.push(face.load().then(() => () => { if (!taken.has(k)) { taken.add(k); document.fonts.add(face); } }, () => null));
    }
  }
  if (!waits.length) return;
  // Added together, and only while the page change waits: a face that lands later is left for the next one.
  const back = await Promise.race([Promise.all(waits), new Promise<null>((r) => setTimeout(() => r(null), cap))]);
  for (const add of back ?? []) if (typeof add === 'function') add();
}

/** One name for a face, whichever way an engine writes its range ("U+0-FF", "U+0000-00FF"). */
export const id = (family: string, style: string, range: string): string =>
  `${family.replace(/["']/g, '')}|${style}|${range.toUpperCase().replace(/\s/g, '').split(',')[0].replace(/(^U\+|-)0+(?=[0-9A-F])/g, '$1')}`;
