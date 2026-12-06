/**
 * Round 214, fixed after merge7's gate b (docs/REVIEW-ROUND-214.md, "After merge7's gate b"). Round 214's fallbacks (a
 * term's link, the six's links, Add to wanted and Compare as links, Share card's placeholder) belong to the server's
 * first paint only. On a client-side navigation, long after the start, each control is its button from its first frame,
 * so the species page is laid out once in the frame its charts measure. Proves, in every engine and on a phone:
 *
 * 1. Following a link from /about/how to a species page draws no fallback at any moment (a MutationObserver set before
 *    the tap sees no term link, no six link and no wanted link added or swapped out), and the page throws nothing on the way in or
 *    while its map and charts come into view.
 *
 * On 64be07a (merge7, every control starting as its fallback and swapping in onMount): 1 FAILED: the observer saw
 * `.term a.tw`, `a.open` and the wanted link added on every engine; WebKit threw "ResizeObserver loop completed with
 * undelivered notifications" in 3 to 6 of 8 phone-webkit runs (r86m failed 5 of 10 in webkit and phone-webkit).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
import { goneQuiet } from './helpers/settled';

test.use({ serviceWorkers: 'block' });

test('1. a client-side navigation into a species page draws each control as its button, and throws nothing @phone', async ({ page }) => {
  await page.route(/img\.cultifolio\.com|inaturalist|wikimedia|staticflickr|api\.gbif\.org/, (r) => r.abort());
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/about/how');
  await ready(page);
  await page.evaluate(() => {
    const seen: string[] = [];
    (window as unknown as { __fallbacks: string[] }).__fallbacks = seen;
    new MutationObserver((list) => {
      // A fallback swapped in onMount is added within the page's subtree and gone by the time this runs: it shows as removed.
      for (const m of list) for (const n of [...m.addedNodes, ...m.removedNodes]) {
        if (!(n instanceof Element)) continue;
        for (const sel of ['.term a.tw', 'dt a.open[href^="#six-"]', 'a[href^="/plants?want="]']) {
          if (n.matches(sel) || n.querySelector(sel)) seen.push(sel);
        }
      }
    }).observe(document.body, { childList: true, subtree: true });
    const a = document.createElement('a');
    a.href = '/species/copiapoa-cinerea';
    document.body.insertBefore(a, document.body.firstChild);
    a.click();
  });
  await expect(page.locator('h1.sci')).toBeVisible();
  await expect(page.locator('.term button.tw').first()).toBeAttached();
  await page.locator('.maprow .mapbox').first().scrollIntoViewIfNeeded();
  await goneQuiet(page, 1500); // the map and charts drawn and the page quiet, its observers run
  const fallbacks = await page.evaluate(() => (window as unknown as { __fallbacks: string[] }).__fallbacks);
  expect([...new Set(fallbacks)]).toEqual([]);
  expect(errors).toEqual([]);
});
