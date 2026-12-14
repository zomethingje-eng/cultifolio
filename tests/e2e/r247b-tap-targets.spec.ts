/**
 * r247b: on a phone every link and button a finger presses is at least 44 px each way (round 247; the review's tap
 * targets, measured first). A target counts at its own box or the invisible box its ::after lays over it (the site's
 * `.hit`, `.linkish`, the chips' and Tip's), whichever is larger. Left out, as WCAG 2.5.5 leaves them out: a link inside
 * a sentence (inline, its paragraph longer than it by more than 20 characters). Left out by decision: the search field,
 * 40 px tall in its box at a phone's width (the top bar's row; recorded in docs/REVIEW-ROUND-247.md).
 *
 * On 27ab0b7e: FAILED (24 under 44 on the species page, 8 on the front page, 4 on a genus page, 1 on /about: the "›"
 * links at 21 px, the register links at 36, "11a" at 28 px wide, "A–Z" at 23, "About" at 39, "Copy" at 36).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
import { allOpen } from './helpers/folds';

// Round 265: this file reads the long species page; on a phone every section starts open (helpers/folds.ts).
test.beforeEach(async ({ context }) => allOpen(context));

for (const path of ['/species/copiapoa-cinerea', '/', '/?by=genus', '/genus/copiapoa', '/about']) {
  test(`r247b: ${path} has no tap target under 44 px on a phone @phone-only`, async ({ page }) => {
    await page.goto(path); await ready(page);
    expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches), 'a touch screen').toBe(true);
    const small = await page.evaluate(() => {
      const out: string[] = [];
      for (const el of document.querySelectorAll<HTMLElement>('a[href], button, summary, [role="button"], input:not([type=hidden]), select')) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
        if (el.closest('.site-search-box')) continue;
        const a = getComputedStyle(el, '::after');
        const laid = a.content !== 'none' && a.position === 'absolute';
        const w = Math.max(r.width, laid ? parseFloat(a.width) || 0 : 0), h = Math.max(r.height, laid ? parseFloat(a.height) || 0 : 0);
        if (w >= 43.5 && h >= 43.5) continue;
        const p = el.parentElement;
        const inSentence = el.tagName === 'A' && getComputedStyle(el).display === 'inline' && !!p && /^(P|LI|DD|TD|SPAN|SMALL|EM|B)$/.test(p.tagName) && (p.textContent ?? '').trim().length > (el.textContent ?? '').trim().length + 20;
        if (inSentence) continue;
        out.push(`${Math.round(w)}x${Math.round(h)} ${el.tagName.toLowerCase()} ${JSON.stringify((el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40))}`);
      }
      return out;
    });
    expect(small).toEqual([]);
  });
}
