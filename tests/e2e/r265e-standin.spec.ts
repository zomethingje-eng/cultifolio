/**
 * Round 265, the guard on the stand-in faces (r67h engines 4 on GitHub's Linux runner; the reviewer's ask of 15 December
 * 2026). Proves, in every engine, on Linux, Windows and Apple (the platforms the stand-ins are fitted for): with the web
 * fonts held back, by the page's first drawn frame a regular sans stand-in ("Source Sans 3 Fallback …", weight 100 500) is
 * loaded, nothing in the test having asked for it, and the front page's headline at 390 px already has the lines it
 * keeps once Source Sans 3 has come.
 *
 * On 0e57cf41 this FAILED in Firefox on GitHub's runner: no face of any kind was loaded at the first frame (seven
 * diagnostic runs, branch round-265-diag: Firefox sets text in its default face while a web font loads and starts no
 * load for the stand-ins), and the headline took three lines where it ends with two. app.html's second line
 * (r265c says how) loads them in Firefox as the stylesheet arrives. A hidden block of text in each face (621e83ca) loaded
 * them only after the first paint on the runner, and this test FAILED so there: three lines, then two. The first form of this test measured the faces
 * itself, which loads them, and so could not see this; it was rewritten before it ran in a gate.
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

test('r265e: with the web fonts held back, the first frame is set in a loaded sans stand-in and the headline keeps its lines', async ({ browser, baseURL }) => {
  test.skip(!['linux', 'win32', 'darwin'].includes(process.platform), `the stand-ins are fitted for Linux's, Windows' and Apple's fonts, not ${process.platform}'s`);
  test.setTimeout(60_000);
  const ctx = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, locale: 'en-GB', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('cultifolio.persistAfterFirst', '1'); sessionStorage.setItem('cultifolio.backupNudgeHidden', '1'); } catch { /* fine */ } });
  await ctx.route(/\.woff2(\?|$)/, async (r) => { await new Promise((x) => setTimeout(x, 1500)); await r.continue().catch(() => {}); });
  // Read on the first frame drawn with the headline, and never measure text in a named face (that would load it).
  await ctx.addInitScript(() => {
    const w = window as unknown as { first?: { faces: string[]; lines: number } };
    const look = () => {
      const h = document.getElementById('front-h');
      if (!h) return requestAnimationFrame(look);
      const r = document.createRange(); r.selectNodeContents(h);
      w.first = {
        faces: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family.replace(/["']/g, '')} ${f.style} ${f.weight}`),
        lines: new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size
      };
    };
    // A frame's callback runs before that frame is laid out: the first frame laid out and drawn is read on the next.
    requestAnimationFrame(() => requestAnimationFrame(look));
  });
  const page = await ctx.newPage();
  await page.goto('/'); await ready(page);
  const first = await page.evaluate(() => (window as unknown as { first: { faces: string[]; lines: number } }).first);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.fonts].some((f) => f.family.replace(/["']/g, '') === 'Source Sans 3' && f.status === 'loaded'));
  const after = await page.locator('#front-h').evaluate((h) => { const r = document.createRange(); r.selectNodeContents(h); return new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size; });
  await ctx.close();
  test.info().annotations.push({ type: 'notice-r265e', description: `first frame: ${first.faces.join(' | ') || 'no face loaded'}; headline ${first.lines} lines, then ${after}` });
  expect(first.faces.some((f) => /^Source Sans 3 Fallback .+ normal 100 500$/.test(f)), `loaded at the first frame: ${first.faces.join(' | ') || 'none'}`).toBe(true);
  expect(first.lines, 'the headline\'s lines at the first frame and once Source Sans 3 has come').toBe(after);
});
