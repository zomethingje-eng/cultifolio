/**
 * Round 407 (docs/REVIEW-ROUND-407.md; Design's reply 22, its third item), in the browser. Proves:
 *
 * 1. A genus's and a region's page: the heading and its counts, the opening paragraph where there is one, the plants, then the
 *    regions, then the reader's own collection; on a phone the first plant is on the first screen.
 * 2. One line over the plants is a link to the regions, which works without scripts and by keyboard, and lands with the
 *    regions' heading clear of the top bar.
 * 3. The lens under the plants moves nothing above it as it comes; "Yours" there takes the reader up to the plants, to the
 *    line that says they are narrowed, and "Show all" there gives them all back.
 *
 * On a0e3518d, read from its code and not run there: 1 and 2 fail (the regions and the lens stood over the plants, and there was
 * no such link), 3 fails (there was no such line).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { inject } from './helpers/inject';
import { NO_STATE } from './helpers/folds';

test.use({ serviceWorkers: 'block' });
const PAGES = [
  { path: '/genus/copiapoa', jump: 'Where it is native', head: 'Where Copiapoa is native' },
  { path: '/region/chile-north', jump: 'The regions around it', head: 'The regions around it' }
];
/** The parts there are, in the order the page draws them. */
const order = (page: Page) => page.evaluate(() => [['heading', 'header.ehead h1'], ['jump', 'header.ehead .jump'], ['plants', 'ul.tiles'], ['regions', '#regions'], ['lens', 'section.lens']]
  .map(([k, s]) => ({ k, y: document.querySelector(s)?.getBoundingClientRect().top })).filter((x) => x.y != null).sort((a, b) => a.y! - b.y!).map((x) => x.k));
async function grower(page: Page) {
  await page.goto('/plants'); await ready(page);
  await inject(page, [['accession', 'r407', 'acc', '2026-0407'], ['accession', 'r407', 'taxonName', 'Copiapoa cinerea'], ['accession', 'r407', 'status', 'growing']], Date.now() - 86_400_000);
}

for (const p of PAGES) {
  test(`r407b 1: ${p.path}: the plants, then the regions, then the reader's own; the first plant on a phone's first screen @phone`, async ({ page }) => {
    await grower(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(p.path); await ready(page);
    await expect(page.locator('section.lens')).toContainText('You grow 1 of the 2 species');
    expect(await order(page)).toEqual(['heading', 'jump', 'plants', 'regions', 'lens']);
    expect((await page.locator('ul.tiles li a').first().boundingBox())!.y).toBeLessThan(844 - 57);
    await expect(page.locator('#regions h2')).toHaveText(p.head);
  });

  test(`r407b 2: ${p.path}: the link to the regions, without scripts and by keyboard`, async ({ page, browser, baseURL }) => {
    const plain = await browser.newContext({ javaScriptEnabled: false, storageState: NO_STATE, viewport: { width: 390, height: 664 } });
    const off = await plain.newPage();
    await off.goto(baseURL + p.path);
    await off.getByRole('link', { name: p.jump }).click();
    await expect(off).toHaveURL(/#regions$/);
    await expect(off.locator('#regions h2')).toBeInViewport();
    await plain.close();
    await page.setViewportSize({ width: 390, height: 664 });
    await page.goto(p.path); await ready(page);
    await page.getByRole('link', { name: p.jump }).focus();
    await page.keyboard.press('Enter');
    const h = page.locator('#regions h2');
    await expect(h).toBeInViewport({ ratio: 1 });
    const bar = (await page.locator('#topbar').boundingBox())!;
    await expect.poll(async () => (await h.boundingBox())!.y).toBeGreaterThanOrEqual(bar.y + bar.height);
  });
}

test("r407b 3: the lens moves nothing over it; Yours goes up to the plants and says so there; Show all gives them back @phone", async ({ page }) => {
  await grower(page);
  // My plants once more, so the device holds what the app writes where a plant grows (round 412: "Yours" has its room by it).
  await page.goto('/plants'); await ready(page);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('cultifolio.growing'))).toBe('1');
  await page.setViewportSize({ width: 390, height: 664 });
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  await page.route(/\/api\/entries\?/, async (r) => { await gate; await r.continue(); });
  await page.goto('/genus/copiapoa'); await ready(page);
  const at = () => page.evaluate(() => ['ul.tiles li', '#regions'].map((s) => Math.round(document.querySelector(s)!.getBoundingClientRect().top + scrollY)));
  const before = await at();
  release();
  const lens = page.locator('section.lens');
  await expect(lens).toContainText('You grow 1 of the 2 species of Copiapoa here');
  // The marks on the reader's own tiles are a line in the tile, as before; the first tile's top is the plants'.
  expect((await at())[0]).toBe(before[0]);
  await lens.getByRole('button', { name: 'Yours', exact: true }).click();
  await expect(page.locator('ul.tiles li')).toHaveCount(1);
  const line = page.locator('#bv-lens-show'), all = line.getByRole('button', { name: 'Show all' });
  await expect(line).toContainText('Of this page of results, only the species you grow.');
  // The page comes up under a resting pointer: the species left is the grower's own, so it is not fetched ahead of a press.
  expect(await page.locator('ul.tiles li a').first().evaluate((e) => e.closest('[data-sveltekit-preload-data]')!.getAttribute('data-sveltekit-preload-data'))).toBe('off');
  await expect(all).toBeFocused();
  await expect(all).toBeInViewport({ ratio: 1 });
  const over = await all.evaluate((e) => { const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); });
  expect(over, 'under no bar').toBe(true);
  await all.click();
  await expect(page.locator('ul.tiles li')).toHaveCount(2);
  await expect(line).toHaveCount(0);
  await expect(lens.getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true');
});
