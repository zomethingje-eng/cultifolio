/**
 * Round 168 (the owner's words of 2 December 2026; docs/REVIEW-ROUND-168.md), on the test corpus's page with a climate,
 * Copiapoa cinerea, and the front page:
 *
 * 1. A pointer resting on "DLI" in the six answers' cards opens its meaning over the cards, and no card of the row grows:
 *    the tip is laid out as it is everywhere (absolute, under the word).
 * 2. "Where it grows wild" from 900 px: the two maps side by side, their cards ending level; the records' line and the short
 *    list across the width under both, the list in two even columns; the flowering under the list.
 * 3. The front page's photograph opens the day's species page on Cultifolio; its source keeps its link in the credit.
 *
 * On dcee503: FAILED, every test (1: the cards grew 120 px and more while the tip was open; 2: the list and the flowering
 * under the small map only, the small map's card ending 200 px and more above the large one's; 3: the photograph's link
 * went to iNaturalist, and the credit held no link).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { servePhotos } from './r62w-shapes';

test.use({ serviceWorkers: 'block' });
const heights = (page: Page) => page.locator('section.hline .card').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)));

test('r168a 1: the DLI tip opens over the cards and no card grows', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const before = await heights(page);
  const word = page.locator('section.hline .card button.tw', { hasText: 'DLI' });
  // The word at the screen's middle first, so the tip under it is on the screen to be seen (in WebKit at 800 px the
  // tip's middle fell 6 px below it, and the point read was no element at all).
  await word.evaluate((w) => w.scrollIntoView({ block: 'center' }));
  await word.hover();
  const tip = page.locator('section.hline .tip:not([hidden])');
  await expect(tip).toContainText('Daily light integral');
  expect(await tip.evaluate((t) => getComputedStyle(t).position)).toBe('absolute');
  expect(await heights(page)).toEqual(before);
  // Seen, not hidden under the next card: the point under the tip's middle is the tip's own.
  expect(await tip.evaluate((t) => { const r = t.getBoundingClientRect(); const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!at && t.contains(at); })).toBe(true);
});

test('r168a 2: Where it grows wild, the maps level and the list under both', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const box = async (sel: string) => (await page.locator(sel).first().boundingBox())!;
  const L = await box('.wgleft .mapbox'), R = await box('.wgright .mapbox');
  expect(Math.abs(L.y - R.y)).toBeLessThan(1);
  expect(Math.abs(L.y + L.height - (R.y + R.height))).toBeLessThan(1);
  expect(R.x).toBeGreaterThan(L.x + L.width);
  const list = await box('.wglist');
  expect(list.y).toBeGreaterThanOrEqual(L.y + L.height);
  expect(list.x).toBeLessThanOrEqual(L.x + 0.5);
  expect(list.x + list.width).toBeGreaterThanOrEqual(R.x + R.width - 0.5);
  const cols = await page.locator('.wglist').evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(' ').length);
  expect(cols).toBe(2);
  await expect(page.locator('.wglist b', { hasText: /^Densest part$/ })).toBeVisible();
  const fl = await box('.wgflower');
  expect(fl.y).toBeGreaterThanOrEqual(list.y + list.height);
});

test('r168a 3: the front page\'s photograph opens the species page; the credit links its source @phone', async ({ page }) => {
  await servePhotos(page); // round 271: the photographs answered (the runner refuses outside hosts, and a photograph that did not load is the placeholder)
  await page.goto('/'); await ready(page);
  const more = await page.locator('.fronthero .herosrc a').getAttribute('href'); // round 271: the hero card's "The whole page →"
  expect(more).toMatch(/^\/species\/[a-z0-9-]+$/);
  await expect(page.locator('.fronthero .leadph a:has(img)')).toHaveAttribute('href', more!);
  await expect(page.locator('p.herocredit a#lead-photo-source')).toHaveAttribute('href', /^https:\/\//);
});
