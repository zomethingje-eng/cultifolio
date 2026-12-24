/**
 * Round 387 (Design's reply 16): a page keeps the letters it was first drawn in, and the site's come with the next page.
 *
 * 1. With the site's fonts held back, the front page and a species page are drawn in the stand-ins, and nothing on them moves
 *    when the fonts are let through: every block stands where it stood (to a pixel).
 *    r387a 2, Chromium's: the browser's own layout-shift reading below the bar is 0 over that whole first load, before the fonts and after.
 * 2. The next page, reached by a link and with no reload, is drawn in the site's faces.
 *
 * On f94b6f86 1 FAILED (the faces were swapped in), and with `font-display: optional` alone 2 FAILED in Chromium, WebKit and
 * Firefox: the document kept the stand-in on every page after the first.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { chromiumOnly } from './helpers/engines';

test.use({ serviceWorkers: 'block' });

/** Which of the site's faces text set in them now is drawn in: a width told from the generic face's, which a missed face falls to. */
const drawnIn = (page: Page) => page.evaluate(() => {
  const s = document.createElement('span'); s.textContent = 'iiiiiiiiWWWWWWWWmmmm'; s.style.cssText = 'position:fixed;left:-9999px;top:0;font-size:80px;white-space:nowrap;font-synthesis:none'; document.body.appendChild(s);
  const w = (fam: string, style: string) => { s.style.fontStyle = style; s.style.fontFamily = fam; return s.getBoundingClientRect().width; };
  const out = ([['Source Sans 3', 'normal'], ['Source Serif 4', 'normal'], ['Source Serif 4', 'italic']] as const).filter(([f, st]) => Math.abs(w(`'${f}', monospace`, st) - w('monospace', st)) > 2).map(([f, st]) => `${f} ${st}`);
  s.remove(); return out;
});
const blocks = (page: Page) => page.evaluate(() => [...document.querySelectorAll('header, main h1, main h2, main h3, main p, main dl, main section, footer')].map((e) => { const r = e.getBoundingClientRect(); return `${e.tagName} ${Math.round(r.top + scrollY)} ${Math.round(r.height)}`; }));
const twoFrames = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

for (const [path, next] of [['/', '/about'], ['/species/copiapoa-cinerea', '/']] as const) for (const width of [390, 1280]) {
  test(`r387a: ${path} at ${width} px stands still when the fonts land, and the next page is in the site's faces`, async ({ browser, baseURL }) => {
    test.setTimeout(60_000);
    const ctx = await browser.newContext({ baseURL, viewport: { width, height: 844 }, locale: 'en-GB', serviceWorkers: 'block' });
    await ctx.addInitScript(() => {
      const w = window as unknown as { __taken: number }, load = FontFace.prototype.load; w.__taken = 0;
      FontFace.prototype.load = function () { return load.call(this).then((f) => { if (/^"?Source /.test(f.family) && !f.family.includes(' Fallback ')) w.__taken++; return f; }); };
    });
    let release!: () => void;
    const held = new Promise<void>((r) => { release = r; });
    let landed = 0;
    await ctx.route(/\.woff2(\?|$)/, async (r) => { await held; landed++; await r.continue().catch(() => {}); });
    const page = await ctx.newPage();
    try {
      await page.goto(path, { waitUntil: 'commit' }); await ready(page);
      await expect(page.locator('footer')).toBeVisible();
      // The stand-ins are this machine's own faces. Firefox opens each only once the web face's short wait is over, and a
      // section is 2 px taller until it has: the page is read once it has stood still for a second and a half, the fonts still held.
      for (let last = '', still = 0; still < 15; ) { const now = (await blocks(page)).join(); still = now === last ? still + 1 : 0; last = now; await new Promise((r) => setTimeout(r, 100)); }
      await twoFrames(page);
      expect(await drawnIn(page), 'drawn in the stand-ins while the fonts are held').toEqual([]);
      const before = await blocks(page);
      const back = page.waitForResponse((r) => /source-serif-4-latin-400-normal/.test(r.url()));
      release();
      await (await back).finished();
      await twoFrames(page); await twoFrames(page);
      expect(landed).toBeGreaterThan(1);
      const after = await blocks(page);
      // Said as pairs, so a run elsewhere says what moved. A pixel is a rounding; a line wrapped anew is 16 px and more.
      const n = (b: string) => b.split(' ').slice(1).map(Number);
      expect(after.length).toBe(before.length);
      expect(before.flatMap((b, i) => (n(b).some((v, j) => Math.abs(v - n(after[i])[j]) > 1) ? [`${b} -> ${after[i]}`] : [])), 'no block moved or changed its height').toEqual([]);
      // The faces are taken again once the page's fonts are in, and wait for the next page (counted by the init script).
      await page.waitForFunction(() => (window as unknown as { __taken: number }).__taken >= 3, undefined, { polling: 50 });
      expect(await drawnIn(page), 'still the stand-ins on this page').toEqual([]);
      // The next page, by the site's own link: no new document.
      await page.evaluate(() => { (window as unknown as { __same: boolean }).__same = true; });
      await page.evaluate((to) => { const a = document.createElement('a'); a.href = to; a.textContent = 'on'; document.querySelector('main')!.appendChild(a); a.click(); }, next);
      await expect(page).toHaveURL(new RegExp(`${next === '/' ? '\\d/' : next}$`));
      expect(await page.evaluate(() => (window as unknown as { __same?: boolean }).__same), 'the same document').toBe(true);
      await expect.poll(() => drawnIn(page), 'the site\'s faces on the second page').toEqual(['Source Sans 3 normal', 'Source Serif 4 normal', 'Source Serif 4 italic']);
    } finally { release(); await ctx.close(); }
  });
}

for (const path of ['/', '/species/copiapoa-cinerea']) {
  test(`r387a 2: ${path}, the fonts held, reads no layout shift below the bar over its first load, nor when they land`, chromiumOnly('the layout-shift reading is Chromium\'s alone; r387a asks every engine that no block moves'), async ({ browser, baseURL }) => {
    test.setTimeout(60_000);
    for (const width of [390, 1280]) {
      const ctx = await browser.newContext({ baseURL, viewport: { width, height: 844 }, locale: 'en-GB', serviceWorkers: 'block' });
      await ctx.addInitScript(() => {
        const w = window as unknown as { __shifts: string[] }; w.__shifts = [];
        // Not counted: the bar's own. A species page's trail is set as the page starts, not by the server (round 331 drew only the trails an
        // address fixes), and the search field makes room for it: 0.002 at 1280 px, the same with the fonts let through. Under 0.0005 reads as 0.
        new PerformanceObserver((l) => { for (const e of l.getEntries() as Array<PerformanceEntry & { value: number; sources?: Array<{ node?: Node | null }> }>) if (e.value >= 0.0005 && !(e.sources?.length && e.sources.every((s) => s.node instanceof Element && s.node.closest('#topbar')))) w.__shifts.push(`${Math.round(e.startTime)} ms ${e.value.toFixed(4)} ${(e.sources ?? []).map((s) => (s.node instanceof Element ? s.node.outerHTML : s.node?.textContent ?? '').slice(0, 60)).join(' | ')}`); }).observe({ type: 'layout-shift', buffered: true });
      });
      let release!: () => void;
      const held = new Promise<void>((r) => { release = r; });
      await ctx.route(/\.woff2(\?|$)/, async (r) => { await held; await r.continue().catch(() => {}); });
      const page = await ctx.newPage();
      const shifts = () => page.evaluate(() => (window as unknown as { __shifts: string[] }).__shifts);
      try {
        await page.goto(path, { waitUntil: 'commit' }); await ready(page);
        await expect(page.locator('footer')).toBeVisible();
        await twoFrames(page); await twoFrames(page);
        expect(await shifts(), `${width} px, the fonts held`).toEqual([]);
        const back = page.waitForResponse((r) => /source-serif-4-latin-400-normal/.test(r.url()));
        release();
        await (await back).finished();
        await twoFrames(page); await twoFrames(page);
        expect(await shifts(), `${width} px, the fonts landed`).toEqual([]);
      } finally { release(); await ctx.close(); }
    }
  });
}
