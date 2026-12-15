// A diagnostic, never merged (branch round-265-diag), fifth probe: the front page's headline and paragraphs at 390 px
// while the web fonts are held 1.5 s, and after: each element's computed font, its lines, and its own text measured in
// every face of the stack. It fails on purpose so its figures come back as an annotation.
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
test('diag r67h 5: the headline in every face', async ({ browser, baseURL, browserName }) => {
  test.skip(browserName !== 'firefox' && browserName !== 'chromium', 'Firefox and Chromium');
  test.setTimeout(90_000);
  const ctx = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, locale: 'en-GB', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('cultifolio.persistAfterFirst', '1'); sessionStorage.setItem('cultifolio.backupNudgeHidden', '1'); } catch { /* fine */ } });
  await ctx.route(/img\.cultifolio\.com|inaturalist|wikimedia|staticflickr/, (r) => (r.request().resourceType() === 'image' ? r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }) : r.continue()));
  await ctx.route(/\.woff2(\?|$)/, async (r) => { await new Promise((x) => setTimeout(x, 1500)); await r.continue(); });
  await ctx.addInitScript(() => {
    const probe = (t: number) => {
      const out: string[] = [`@${t} loaded: ${[...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family.replace(/"/g, '').replace('Source Sans 3 Fallback', 'SS3F')} ${f.style} ${f.weight}`).join(' | ')}`];
      const root = getComputedStyle(document.documentElement);
      const fams = ['var(--ui)', ...root.getPropertyValue('--ui').split(',').map((f) => f.trim()).filter((f) => f.includes('Fallback')), '"Liberation Sans"', 'sans-serif', '"Source Sans 3"'];
      const els = [document.querySelector('#front-h'), ...document.querySelectorAll('p.frontwhat')].filter(Boolean) as HTMLElement[];
      for (const el of els) {
        const cs = getComputedStyle(el);
        const r = document.createRange(); r.selectNodeContents(el);
        const tops = new Map<number, number>(); for (const q of r.getClientRects()) { const k = Math.round(q.top); tops.set(k, Math.max(tops.get(k) ?? 0, q.right - el.getBoundingClientRect().left)); }
        out.push(`${el.tagName}${el.id ? '#' + el.id : ''} w${Math.round(el.clientWidth)} ${cs.fontSize}/${cs.lineHeight} wt${cs.fontWeight} ${cs.fontStyle} ls=${cs.letterSpacing} ws=${cs.wordSpacing} fvs=${cs.fontVariationSettings} ffs=${cs.fontFeatureSettings} fos=${cs.fontOpticalSizing} fsa=${(cs as any).fontSizeAdjust} wrap=${(cs as any).textWrap ?? (cs as any).textWrapStyle} kern=${cs.fontKerning} lines=${[...tops.values()].map((v) => Math.round(v)).join(',')}`);
        const sp = document.createElement('span');
        sp.style.cssText = `position:absolute;left:-9999px;top:0;white-space:nowrap;font-size:${cs.fontSize};font-weight:${cs.fontWeight};font-style:${cs.fontStyle};letter-spacing:${cs.letterSpacing};font-variation-settings:${cs.fontVariationSettings};font-feature-settings:${cs.fontFeatureSettings}`;
        sp.textContent = el.textContent ?? ''; document.body.appendChild(sp);
        out.push('   ' + fams.map((f) => { sp.style.fontFamily = f; return `${f.replace(/"/g, '').replace('Source Sans 3 Fallback ', 'F:')}=${sp.getBoundingClientRect().width.toFixed(1)}`; }).join(' '));
        sp.remove();
        if (el.tagName !== 'H1') break;
      }
      (window as any).__p.push(out.join('\n'));
    };
    (window as any).__p = [];
    for (const t of [700, 1300, 3500]) setTimeout(() => probe(t), t);
  });
  const page = await ctx.newPage();
  await page.goto('/'); await ready(page);
  await page.waitForTimeout(4200);
  const p: string[] = await page.evaluate(() => (window as any).__p);
  await ctx.close();
  expect(`${browserName} ${process.platform}\n${p.join('\n')}`).toBe('');
});
