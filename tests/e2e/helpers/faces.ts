import { expect, type Page } from '@playwright/test';

/**
 * The page's text in the site's own faces (round 387). Since `font-display: optional` a page on a slow machine may rightly be
 * drawn in the stand-ins and stay so; a test that measures in the web faces takes them itself, as the site does at the next page
 * ($lib/ui/faces.ts): each face the page has asked for, from its sheet, added as a face of its own.
 */
export async function webFaces(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (const sheet of document.styleSheets) for (const r of sheet.cssRules) {
      if (!(r instanceof CSSFontFaceRule)) continue;
      const get = (p: string) => r.style.getPropertyValue(p), src = get('src');
      if (!src.includes('url(') || !/U\+(0{0,4}-|\?\?|0+-0*FF)/i.test(get('unicode-range'))) continue; // the latin files: every word a page here holds
      const face = new FontFace(get('font-family').replace(/["']/g, ''), src.replace(/url\(["']?([^"')]+)["']?\)/g, (_, u: string) => `url("${new URL(u, sheet.href ?? document.baseURI).href}")`),
        { style: get('font-style') || 'normal', weight: get('font-weight'), unicodeRange: get('unicode-range'), display: 'swap' });
      document.fonts.add(await face.load());
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  await expect.poll(() => page.evaluate(() => { const s = document.createElement('span'); s.textContent = 'iiiiiiiiWWWWWWWW'; s.style.cssText = "position:fixed;left:-9999px;font-size:80px;font-family:'Source Sans 3',monospace"; document.body.appendChild(s); const a = s.getBoundingClientRect().width; s.style.fontFamily = 'monospace'; const b = s.getBoundingClientRect().width; s.remove(); return Math.abs(a - b) > 2; })).toBe(true);
}
