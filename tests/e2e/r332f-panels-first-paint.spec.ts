/**
 * Round 332, item 1 of its list (found by its probe 1, 18 December): on a phone a species page's six summaries (each a
 * panel's way in for a page with no script) stood 264 px tall until the page was ready, then were taken away, and the
 * line under the cards and everything below moved up. app.html's first line now marks html[data-js] before the first
 * paint, and the summaries are not drawn wherever the script runs (r61h-csp-hash holds that line's hash).
 *
 * 1. At 390 px, the panels' block is as tall when the document is parsed as once the page is ready (0 px, every panel
 *    closed), and html[data-js] is set. Failed on the base: 264 px, then 0.
 * With scripts off the summaries are drawn and open their panels: r214b 3.
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

test('r332f 1: at 390 px the panels take no room before the start, as after it @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    addEventListener('DOMContentLoaded', () => {
      const p = document.querySelector('.hline .panels');
      (window as unknown as { __early: unknown }).__early = { h: p ? Math.round(p.getBoundingClientRect().height) : null, js: document.documentElement.dataset.js ?? null, ready: document.documentElement.dataset.ready ?? null };
    });
  });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const early = await page.evaluate(() => (window as unknown as { __early: { h: number | null; js: string | null; ready: string | null } }).__early);
  expect(early.ready, 'read before the start').toBeNull();
  expect(early.js).toBe('1');
  const late = await page.locator('.hline .panels').evaluate((p) => Math.round(p.getBoundingClientRect().height));
  expect(early.h).toBe(late);
  expect(late).toBe(0);
});
