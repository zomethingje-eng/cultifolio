/**
 * Round 204 (docs/REVIEW-ROUND-204.md; the coordinator's decisions of 5 December 2026, after merge5's whole gate). Proves,
 * in every engine:
 *
 * 1. The collection lens holds its room: on a genus page, a device whose collection holds a plant growing gets the lens's
 *    frame before the reference's entries come, and the first tile does not move when they come and the lens fills. On
 *    the second visit, with the device's own hint (html[data-growing]) set, it does not move from the first paint either,
 *    and not when the collection opens.
 * 2. No hydrated page warns of a hydration mismatch: the front page, a species page, the browse and entrance pages (with
 *    and without a collection that holds a plant growing), an about page.
 *
 * On 3c5a031: 1 FAILED (the lens was drawn only once the entries came, above the tiles; the first tile moved down by the
 *    lens's height); 2 FAILED (every hydrated page warned: the layout's font preload was drawn in the server's HTML alone).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject } from './helpers/inject';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });
async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }
const TILE = 'ul.tiles li:first-child';
const yOf = (p: Page) => p.locator(TILE).evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY));

async function grower(page: Page) {
  await page.goto('/plants'); await ready(page);
  await inject(page, [['accession', 'r-g', 'acc', '2026-0001'], ['accession', 'r-g', 'taxonName', 'Copiapoa cinerea'], ['accession', 'r-g', 'status', 'growing']], Date.now() - 3_600_000);
}
/** Holds the reference's entries until released, so the lens's two states can be measured apart. */
async function holdEntries(page: Page) {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  await page.route(/\/api\/entries\?/, async (r) => { await gate; await r.continue(); });
  return () => release();
}

test('r204b 1: the lens holds its room; the first tile does not move when it fills @phone', async ({ page }) => {
  await grower(page);
  let release = await holdEntries(page);
  await page.goto('/genus/copiapoa'); await ready(page);
  await page.locator('html[data-collection="open"]').waitFor({ state: 'attached' });
  const lens = page.locator('section.lens');
  await expect(lens).toBeVisible();
  await expect(lens).toHaveAttribute('aria-busy', 'true');
  const before = await yOf(page);
  release();
  await expect(lens).toContainText('You grow 1 of the 2 species of Copiapoa here');
  await expect(lens).not.toHaveAttribute('aria-busy', 'true');
  expect(await yOf(page)).toBe(before);
  // Its plants, behind "Your plants here", opened by the reader.
  await lens.locator('summary').click();
  await expect(lens.locator('.mine')).toContainText('2026-0001');

  // The second visit: the hint was set, so the frame is there from the first paint, before the collection opens.
  await expect(page.locator('html')).toHaveAttribute('data-growing', '1');
  await page.unroute(/\/api\/entries\?/);
  release = await holdEntries(page);
  await page.goto('/genus/copiapoa');
  await page.locator(TILE).waitFor();
  const first = await yOf(page);
  await expect(lens).toBeVisible();
  await page.locator('html[data-collection="open"]').waitFor({ state: 'attached' });
  expect(await yOf(page)).toBe(first);
  release();
  await expect(lens).toContainText('You grow 1 of the 2 species');
  expect(await yOf(page)).toBe(first);
});

test('r204b 2: no hydrated page warns of a hydration mismatch', async ({ page }) => {
  const warned: string[] = [];
  page.on('console', (m) => { if (/hydration/i.test(m.text())) warned.push(`${page.url()}: ${m.text()}`); });
  const pages = ['/', '/species/copiapoa-cinerea', '/browse', '/genus/copiapoa', '/family/cactaceae', '/region/chile-north', '/about/how', '/group'];
  for (const p of pages) { await page.goto(p); await ready(page); }
  await grower(page);
  for (const p of ['/genus/copiapoa', '/region/chile-north', '/species/copiapoa-cinerea']) {
    await page.goto(p); await ready(page); await page.locator('html[data-collection="open"]').waitFor({ state: 'attached' });
  }
  expect(warned).toEqual([]);
});
