// A diagnostic, never merged (branch round-265-diag): what moves above the front page's first main h2 at 390 px when the
// web fonts land 1.5 s late, on GitHub's Linux runner. It fails on purpose so its figures come back as an annotation.
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
test('diag r67h: blocks above the first main h2 before and after the fonts land', async ({ browser, baseURL, browserName }) => {
  test.skip(browserName !== 'firefox', 'Firefox only (second run)');
  test.setTimeout(90_000);
  const ctx = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, locale: 'en-GB', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('cultifolio.persistAfterFirst', '1'); sessionStorage.setItem('cultifolio.backupNudgeHidden', '1'); } catch { /* fine */ } });
  await ctx.route(/img\.cultifolio\.com|inaturalist|wikimedia|staticflickr|gbif\.org\/.*\.(jpe?g|png)|api\.gbif\.org\/v1\/image/, (r) => (r.request().resourceType() === 'image' ? r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }) : r.continue()));
  await ctx.route(/\.woff2(\?|$)/, async (r) => { await new Promise((x) => setTimeout(x, 1500)); await r.continue(); });
  await ctx.addInitScript(() => {
    const snap = () => {
      const h2 = document.querySelector('main h2') as HTMLElement | null; const top = h2 ? Math.round(h2.getBoundingClientRect().top + scrollY) : -1;
      const out: string[] = [`h2 ${top} "${h2?.textContent?.slice(0, 30)}"`];
      for (const el of document.querySelectorAll('main *')) {
        const e = el as HTMLElement; const r = e.getBoundingClientRect();
        if (h2 && r.top + scrollY < top && r.height > 0 && /^(P|TABLE|TR|TD|TH|H1|FIGURE|FIGCAPTION|SECTION|FORM|DIV|UL|LI)$/.test(e.tagName) && e.children.length < 40)
          out.push(`${e.tagName}.${(e.className || '').toString().split(' ')[0]}#${e.id} ${Math.round(r.top + scrollY)}+${Math.round(r.height)} w${Math.round(r.width)} ${getComputedStyle(e).fontFamily.split(',')[0]}`);
      }
      return out;
    };
    (window as any).__snaps = [];
    for (const t of [600, 1200, 3500]) setTimeout(() => (window as any).__snaps.push(`@${t} fonts=${[...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.style).join('|')}\n` + snap().join('\n')), t);
    (window as any).__states = [];
    const probe = (t: number) => {
      const out: string[] = [`@${t}`];
      const sp = document.createElement('span'); sp.style.cssText = 'position:absolute;left:-9999px;font-size:40px;white-space:nowrap;font-weight:400'; sp.textContent = 'Hamburgefonstiv climate'; document.body.appendChild(sp);
      for (const fam of ['"Source Sans 3 Fallback Liberation"', '"Source Sans 3 Fallback Segoe", "Source Sans 3 Fallback Liberation"', 'var(--ui)', '"Liberation Sans"', 'sans-serif', 'serif']) { sp.style.fontFamily = fam; out.push(`  w ${fam.slice(0, 50)} = ${Math.round(sp.getBoundingClientRect().width)}`); }
      sp.remove();
      for (const f of document.fonts) if (f.style === 'normal' && f.family.includes('Sans 3 Fallback') && !f.weight.startsWith('6') && !f.weight.startsWith('7')) out.push(`  ${f.family.replace(/"/g, '').replace('Source Sans 3 Fallback ', '')} ${f.weight}: ${f.status}`);
      out.push(`  check Liberation 400: ${document.fonts.check('400 16px "Source Sans 3 Fallback Liberation"')}`);
      const p1 = document.querySelector('p.frontwhat'); if (p1) out.push(`  p ${getComputedStyle(p1).fontWeight} ${getComputedStyle(p1).fontFamily.slice(0, 40)}`);
      const h1 = document.querySelector('h1'); if (h1) out.push(`  h1 ${getComputedStyle(h1).fontWeight} ${Math.round(h1.getBoundingClientRect().height)}`);
      (window as any).__states.push(out.join('\n'));
    };
    for (const t of [300, 1000]) setTimeout(() => probe(t), t);
  });
  const page = await ctx.newPage();
  await page.goto('/'); await ready(page);
  await page.waitForTimeout(4000);
  const snaps: string[] = await page.evaluate(() => (window as any).__snaps);
  const states: string[] = await page.evaluate(() => (window as any).__states);
  const a = snaps[1].split('\n'), b = snaps[2].split('\n');
  const changed = a.filter((l, i) => b[i] !== l).map((l, i) => `${l}  ->  ${b[a.indexOf(l)] ?? '?'}`);
  await ctx.close();
  expect(`${browserName} ${process.platform}\n${snaps[0].split('\n')[0]}\n${snaps[2].split('\n')[0]}\n${a[1] ?? ''}\nCHANGED (1.2 s -> 3.5 s):\n${changed.slice(0, 4).join('\n')}\nSTATES:\n${states.join('\n')}`).toBe('');
});
