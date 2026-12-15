// A diagnostic, never merged (branch round-265-diag), seventh probe: does loading the stand-in faces once the stylesheet has loaded (where an inline line after it would run), before
// the body is laid out, put the front page's first paint in them in every engine? Two runs per engine at 390 px with the
// web fonts held 1.5 s: without the kick and with it. Nothing measures text in between (the fifth probe's measuring itself
// loaded the faces). It fails on purpose so its figures come back as an annotation.
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
test('diag r67h 7: the stand-ins kicked when the stylesheet loads', async ({ browser, baseURL, browserName }) => {
  test.setTimeout(120_000);
  const out: string[] = [`${browserName} ${process.platform}`];
  for (const kick of [false, true]) {
    const ctx = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, locale: 'en-GB', serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('cultifolio.persistAfterFirst', '1'); sessionStorage.setItem('cultifolio.backupNudgeHidden', '1'); } catch { /* fine */ } });
    await ctx.route(/img\.cultifolio\.com|inaturalist|wikimedia|staticflickr/, (r) => (r.request().resourceType() === 'image' ? r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }) : r.continue()));
    await ctx.route(/\.woff2(\?|$)/, async (r) => { await new Promise((x) => setTimeout(x, 1500)); await r.continue(); });
    if (kick) await ctx.addInitScript(() => {
      // What a line after the stylesheet in the head would do: it runs once the stylesheet has loaded, before the body is
      // laid out, and asks for each stand-in at the weights and styles the page sets.
      const t0 = performance.now();
      const kickNow = (why: string) => {
        if ((window as any).__kicked) return; (window as any).__kicked = why;
        const fams = ['Segoe', 'Roboto', 'Helvetica Neue', 'Arial', 'Liberation', 'DejaVu'].map((k) => `"Source Sans 3 Fallback ${k}"`)
          .concat(['Georgia', 'Times', 'Noto', 'Liberation', 'DejaVu'].map((k) => `"Source Serif 4 Fallback ${k}"`))
          .concat(['Consolas', 'Menlo', 'Liberation', 'DejaVu'].map((k) => `"Source Code Pro Fallback ${k}"`));
        const ps: Promise<unknown>[] = [];
        for (const f of fams) for (const st of ['400', '600', 'italic 400']) ps.push(document.fonts.load(`${st} 16px ${f}`).catch(() => []));
        const faces = [...document.fonts].length, body = !!document.body;
        Promise.all(ps).then(() => ((window as any).__kickdone = `kicked by ${why} at ${Math.round(performance.now() - t0)} ms (faces ${faces}, body ${body}), done at ${Math.round(performance.now() - t0)} ms`));
      };
      new MutationObserver(() => {
        for (const l of document.querySelectorAll('link[rel=stylesheet]')) if (!(l as any).__w) { (l as any).__w = 1; l.addEventListener('load', () => kickNow('a stylesheet load')); }
        if ([...document.fonts].some((f) => f.family.includes('Fallback'))) kickNow('faces present');
      }).observe(document, { childList: true, subtree: true });
    });
    await ctx.addInitScript(() => {
      (window as any).__p = [];
      const probe = (t: number) => {
        const lines = (el: Element | null) => { if (!el) return '-'; const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size; };
        const h2 = document.querySelector('main h2');
        (window as any).__p.push(`  @${t} h1 lines ${lines(document.querySelector('#front-h'))}, first p lines ${lines(document.querySelectorAll('p.frontwhat')[1])}, h2 top ${h2 ? Math.round(h2.getBoundingClientRect().top + scrollY) : '-'}; loaded: ${[...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '').replace(/Source (Sans 3|Serif 4|Code Pro) Fallback /, (m, a) => a[0] + a.split(' ')[1]?.[0] + ':') + (f.style === 'italic' ? 'i' : '') + f.weight.split(' ')[0]).join(' ')}`);
      };
      for (const t of [150, 400, 1000, 3500]) setTimeout(() => probe(t), t);
    });
    const page = await ctx.newPage();
    await page.goto('/'); await ready(page);
    await page.waitForTimeout(4000);
    out.push(`${kick ? 'WITH' : 'WITHOUT'} the kick: ${await page.evaluate(() => (window as any).__kickdone ?? '')}`, ...(await page.evaluate(() => (window as any).__p)));
    await ctx.close();
  }
  expect(out.join('\n')).toBe('');
});
