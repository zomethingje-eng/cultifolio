/**
 * Round 265, the guard on the stand-in faces (r67h engines 4 on GitHub's Linux runner; the reviewer's ask of 15 December
 * 2026). While the web fonts load, each of the three stacks (--ui, --serif, --mono) must set its text in one of the
 * stand-in faces it lists (theme.css's "… Fallback …" faces, each fitted to the web font), never in the browser's default
 * face. r67h had found the front page moving 99 px at 390 px in Firefox on Linux; a diagnostic (round-265-diag) first
 * suspected the regular stand-in was never used, then measured it used and 0.6% too wide, and round 265 refits it. This
 * test keeps the first half honest in every engine and on every platform the faces are fitted for; r63u U1 keeps the
 * widths within 2.5% and r67h the page still.
 *
 * On 251c5694 this passes (the stand-ins are used; the width was the fault). It would FAIL on a stack whose stand-ins
 * the platform lacks, or one whose stand-in Firefox skips, which is what the diagnostic first suspected.
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

test('r265e: with the web fonts held back, every stack sets its text in one of its own stand-in faces', async ({ browser, baseURL }) => {
  test.skip(!['linux', 'win32', 'darwin'].includes(process.platform), `the stand-ins are fitted for Linux's, Windows' and Apple's fonts, not ${process.platform}'s`);
  test.setTimeout(60_000);
  const ctx = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  // The web fonts are held for longer than the test runs: everything measured is the first paint's face.
  await ctx.route(/\.woff2(\?|$)/, async (r) => { await new Promise((x) => setTimeout(x, 20_000)); await r.continue().catch(() => {}); });
  const page = await ctx.newPage();
  await page.goto('/'); await ready(page);
  const rows: string[] = await page.evaluate(async () => {
    const root = getComputedStyle(document.documentElement);
    const cases: [string, string, string, string][] = [
      ['--ui', '400', 'normal', 'sans-serif'], ['--ui', '600', 'normal', 'sans-serif'], ['--ui', '400', 'italic', 'sans-serif'],
      ['--serif', '400', 'normal', 'serif'], ['--serif', '400', 'italic', 'serif'], ['--mono', '400', 'normal', 'monospace'],
    ];
    const sp = document.createElement('span');
    sp.style.cssText = 'position:absolute;left:-9999px;top:0;font-size:40px;white-space:nowrap';
    sp.textContent = 'Hamburgefonstiv climate 0123';
    document.body.appendChild(sp);
    const width = (family: string, w: string, st: string) => { sp.style.fontFamily = family; sp.style.fontWeight = w; sp.style.fontStyle = st; return sp.getBoundingClientRect().width; };
    const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const out: string[] = [];
    for (const [v, w, st, generic] of cases) {
      const stack = root.getPropertyValue(v);
      const standins = stack.split(',').map((f) => f.trim()).filter((f) => f.includes('Fallback'));
      // The stack first, as a page would ask for it, then a moment for whatever the browser loads for it.
      width(`var(${v})`, w, st); await frames(); await new Promise((r) => setTimeout(r, 300)); await frames();
      const got = width(`var(${v})`, w, st);
      const base = width(generic, w, st);
      const fits: string[] = [];
      for (const f of standins) {
        await document.fonts.load(`${st} ${w} 40px ${f}`).catch(() => []);
        const fw = width(f, w, st);
        if (Math.abs(fw - base) > 0.5 && Math.abs(fw - got) < 0.5) fits.push(f.replace(/['"]/g, ''));
      }
      out.push(`${v} ${w} ${st}: ${got.toFixed(1)} px, default ${base.toFixed(1)}: ${fits.length ? 'in ' + fits[0] : 'IN NO STAND-IN'}`);
    }
    sp.remove();
    return out;
  });
  await ctx.close();
  test.info().annotations.push({ type: 'notice-r265e', description: rows.join('\n') });
  expect(rows.filter((r) => r.endsWith('IN NO STAND-IN')), rows.join('\n')).toEqual([]);
});
