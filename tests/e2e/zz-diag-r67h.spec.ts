// A diagnostic, never merged (branch round-265-diag), sixth probe: does loading the stand-in faces from the head, before
// the body is laid out, put the front page's first paint in them in every engine? Two runs per engine at 390 px with the
// web fonts held 1.5 s: without the kick and with it. Nothing measures text in between (the fifth probe's measuring itself
// loaded the faces). It fails on purpose so its figures come back as an annotation.
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
test('diag r67h 6: the stand-ins kicked from the head', async ({ browser, baseURL, browserName }) => {
  test.setTimeout(120_000);
  const out: string[] = [`${browserName} ${process.platform}`];
  for (const kick of [false, true]) {
    const ctx = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, locale: 'en-GB', serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('cultifolio.persistAfterFirst', '1'); sessionStorage.setItem('cultifolio.backupNudgeHidden', '1'); } catch { /* fine */ } });
    await ctx.route(/img\.cultifolio\.com|inaturalist|wikimedia|staticflickr/, (r) => (r.request().resourceType() === 'image' ? r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }) : r.continue()));
    await ctx.route(/\.woff2(\?|$)/, async (r) => { await new Promise((x) => setTimeout(x, 1500)); await r.continue(); });
    if (kick) await ctx.addInitScript(() => {
      // What the head's line would do: ask for each stand-in at the weights and styles the page sets, at once.
      const fams = ['Segoe', 'Roboto', 'Helvetica Neue', 'Arial', 'Liberation', 'DejaVu'].map((k) => `"Source Sans 3 Fallback ${k}"`)
        .concat(['Georgia', 'Times', 'Noto', 'Liberation', 'DejaVu'].map((k) => `"Source Serif 4 Fallback ${k}"`))
        .concat(['Consolas', 'Menlo', 'Liberation', 'DejaVu'].map((k) => `"Source Code Pro Fallback ${k}"`));
      for (const f of fams) for (const s of ['400', '600', 'italic 400']) document.fonts.load(`${s} 16px ${f}`).catch(() => {});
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
    out.push(`${kick ? 'WITH' : 'WITHOUT'} the kick:`, ...(await page.evaluate(() => (window as any).__p)));
    await ctx.close();
  }
  expect(out.join('\n')).toBe('');
});
