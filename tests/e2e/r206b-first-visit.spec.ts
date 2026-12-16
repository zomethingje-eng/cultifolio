/**
 * Round 206 (docs/REVIEW-ROUND-206.md; the review hand-off's round 78). Proves, as served:
 *
 * 1. The theme's sheet comes after the inlined component sheets, so a theme rule still beats a component's of the same
 *    weight: in the first response of a species page, the front page, a genus page and /browse, the layout's sheet (the
 *    one holding the theme's tokens) is a stylesheet link after the inlined <style>, not inside it.
 * 2. My plants draws a tile's thumbnail from the small size, never the 500 px one (a row's, from the square, until round
 *    274, when the rows stopped showing the species photograph).
 * 3. Compare's heroes are asked at once, the first first: none is lazy.
 * 5. A genus page's growers' line, read after the page is drawn, comes after the results, so its arrival moves no tile.
 *
 * 1 guards round 206's withdrawn step (the layout's sheet inlined at 80 kB put the theme second in the <style>, before
 * the components' sheets; r204b 1 and r61a 7 FAILED on it, and so did this). On af32422: 2 FAILED (both from medium.jpg); 3 FAILED (loading="lazy");
 * On aa8ce09: 5 FAILED (the line above the lens and the results pushed the first tile down as it came).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject } from './helpers/inject';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });
async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

test("r206b 1: the theme's sheet comes after the inlined sheets", async ({ request }) => {
  for (const path of ['/species/copiapoa-cinerea', '/', '/genus/copiapoa', '/browse']) {
    const html = await (await request.get(path)).text();
    const style = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('');
    expect(style, path).not.toContain('--fs-head:'); // the theme's tokens are not inlined
    const head = html.slice(0, html.indexOf('</head>')); // a page's body may hold a <style> of its own (a chart's)
    const lastStyle = head.lastIndexOf('</style>');
    const live = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/g)].filter((m) => !/\bdisabled\b/.test(m[0]));
    expect(live.length, path).toBeGreaterThan(0); // the layout's sheet, a file
    for (const m of live) expect(m.index!, path).toBeGreaterThan(lastStyle);
  }
});

test('r206b 2: My plants asks the small sizes for its thumbnails', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('cultifolio.prefs', JSON.stringify({ referencePhotos: true })); sessionStorage.setItem('cultifolio.backupNudgeHidden', '1'); } catch { /* fine */ } });
  await page.goto('/plants'); await ready(page);
  await inject(page, [['accession', 'r-t', 'acc', '2026-0001'], ['accession', 'r-t', 'taxonName', 'Copiapoa cinerea'], ['accession', 'r-t', 'status', 'growing']], Date.now() - 3_600_000);
  await page.goto('/plants'); await ready(page);
  // Round 274 (UX-5 6.1): the rows show a plant's own photograph only, never the species one (r274b 2); the grid keeps it.
  await expect(page.locator('.accline .im svg.cam')).toHaveCount(1);
  await page.getByRole('button', { name: 'Photographs' }).click();
  await expect(page.locator('.pgrid .pim img').first()).toHaveAttribute('src', /\/small\.jpe?g$/);
});

test("r206b 3: Compare's heroes are asked at once", async ({ request }) => {
  // As served: a test's browser may not reach the photographs' host, and a hero that fails is drawn as its placeholder.
  const html = await (await request.get('/compare?s=copiapoa-cinerea,copiapoa-humilis')).text();
  const heroes = [...html.matchAll(new RegExp('<div class="hero[^"]*">(?:<!--[^>]*-->)*(<img [^>]*>)', 'g'))].map((m) => m[1]);
  expect(heroes.length).toBe(1); // the second species has no open photograph on file in the test corpus
  for (const im of heroes) expect(im).not.toContain('loading="lazy"');
  expect(heroes[0]).toContain('fetchpriority="high"');
});

test("r206b 5: a genus page's growers' line, read after the page is drawn, does not move its results @phone", async ({ page }) => {
  // The line's answer held until measured, then given: the reports are the test's own, so other tests' posts do not matter.
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  await page.route(/\/api\/growers\/genus\?/, async (r) => { await gate; await r.fulfill({ json: { genus: 'Copiapoa', reports: 3, species: [{ name: 'Copiapoa cinerea', slug: 'copiapoa-cinerea', n: 3 }] } }); });
  await page.goto('/genus/copiapoa'); await ready(page);
  const tile = page.locator('ul.tiles li:first-child');
  const yOf = () => tile.evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY));
  const before = await yOf();
  release();
  await expect(page.locator('#genus-growers')).toContainText("3 growers' reports on 1 species");
  expect(await yOf()).toBe(before);
});
