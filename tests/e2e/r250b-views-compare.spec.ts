/**
 * Round 250 (docs/REVIEW-ROUND-250.md; the second review's 89, REVIEW 77 step two). Proves, as served on the test corpus:
 *
 * 1. /views lists the ready-made views; each held view's link opens the browse page headed with the view's own name and
 *    the count the view gave; a view whose filter this index does not hold says "not in this index" (rule 2).
 * 2. /random answers with a redirect no cache keeps, to a species page of the index, and the page opens.
 * 3. The front page's Browse names the views and "A species at random".
 * 4. Compare from browse: a list row's Compare puts the species in the compare tray.
 * 5. Compare from a species page's related strip: the tile's Compare puts that species in the tray, and the tile still
 *    opens its page.
 *
 * On 19899923: every test FAILED (no /views, no /random, no row on the front page, no Compare on a row or a tile).
 */
import { test, expect, type Page } from '@playwright/test';
import { allOpen } from './helpers/folds';

// Round 265: this file reads the long species page; on a phone every section starts open (helpers/folds.ts).
test.beforeEach(async ({ context }) => allOpen(context));

test.use({ locale: 'en-GB' });
async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }
const FIXTURE = ['copiapoa-cinerea', 'copiapoa-humilis', 'hesperocyparis-lusitanica', 'refusia-testii', 'welwitschia-mirabilis'];
/** The tray as the width draws it: the bar above 700 px, the pill below. */
const tray = (page: Page) => page.locator('.tray, .cmppill').filter({ visible: true });

test('r250b 1: /views lists the views, each named and counted as the browse page heads it @phone', async ({ page }) => {
  await page.goto('/views'); await ready(page);
  await expect(page.locator('h1')).toHaveText('Ready-made views');
  const rows = page.locator('#ready-views > li');
  expect(await rows.count()).toBeGreaterThanOrEqual(6);
  const seen: Array<{ title: string; href: string; n: number | null }> = [];
  for (const li of await rows.all()) {
    const a = li.locator('a').first();
    const n = await li.locator('.n').innerText();
    seen.push({ title: (await li.locator('.rule').innerText()).trim(), href: (await a.getAttribute('href'))!, n: /not in this index/.test(n) ? null : Number(n.replace(/[^\d]/g, '')) });
  }
  // Round 319: the fixture's index is the builder's, holding the care groups and the coldest month's night, so every view
  // is counted. The views of an index without them ("not in this index") are held mounted, in Chromium:
  // tests/unit/r250c-not-held-mounted.test.ts.
  expect(seen.some((v) => v.n === null)).toBe(false);
  for (const v of seen) {
    expect(v.href.startsWith('/browse?')).toBe(true);
    if (v.n === null) continue;
    await page.goto(v.href); await ready(page);
    await expect(page.locator('h1.count .num')).toHaveText(String(v.n));
    await expect(page.locator('p.title').first()).toHaveText(v.title);
  }
});

test('r250b 2: /random sends a species of the index, kept by no cache', async ({ page, request }) => {
  const res = await request.get('/random', { maxRedirects: 0 });
  expect(res.status()).toBe(302);
  expect(res.headers()['cache-control']).toBe('no-store');
  const to = res.headers()['location'];
  expect(FIXTURE.map((s) => `/species/${s}`)).toContain(to);
  await page.goto('/random'); await ready(page);
  expect(FIXTURE.map((s) => `/species/${s}`)).toContain(new URL(page.url()).pathname);
  await expect(page.locator('h1').first()).toBeVisible();
});

test('r250b 3: the front page names the views and the random species @phone', async ({ page }) => {
  await page.goto('/'); await ready(page);
  const row = page.locator('table.browse a', { hasText: 'Ready-made views' }).first();
  await expect(row).toHaveAttribute('href', '/views');
  await expect(page.locator('a', { hasText: 'A species at random' }).first()).toHaveAttribute('href', '/random');
});

test('r250b 4: a list row\'s Compare puts the species in the tray @phone', async ({ page }) => {
  await page.goto('/browse?view=list&sort=az'); await ready(page);
  const first = page.locator('table.list tbody tr').first();
  const name = (await first.locator('th a').first().innerText()).trim();
  const btn = first.locator('.cmp button');
  await expect(btn).toHaveAccessibleName(`Compare ${name}`);
  await btn.click();
  await expect(btn).toHaveAccessibleName(`Remove ${name} from compare`);
  await expect(tray(page)).toHaveCount(1);
  // The bar names the species; the phone's pill counts it.
  await expect(tray(page)).toContainText(page.viewportSize()!.width > 700 ? name : 'Compare 1');
});

test('r250b 5: a related tile\'s Compare puts that species in the tray, and the tile still opens its page @phone', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const cell = page.locator('.relstrip .relcell', { has: page.locator('a.reltile[href="/species/copiapoa-humilis"]') }).first();
  await cell.scrollIntoViewIfNeeded();
  const btn = cell.locator('button', { hasText: 'Compare' });
  await expect(btn).toHaveAccessibleName('Compare Copiapoa humilis');
  await btn.click();
  await expect(btn).toHaveAccessibleName('Remove Copiapoa humilis from compare');
  await expect(tray(page)).toHaveCount(1);
  await cell.locator('a.reltile').click();
  await expect(page).toHaveURL(/\/species\/copiapoa-humilis$/);
});
