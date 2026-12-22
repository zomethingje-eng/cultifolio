/**
 * Round 355 (Design's hand-off of 22 December 2026, stage 0) in the browser: what an everyday name typed whole looks like.
 * The order is held by tests/unit/r355b-everyday-names.test.ts; the fixture holds none of its species, so tests 1 and 2
 * answer the box with rows of the live index's shape, and test 3 asks the fixture itself.
 *
 * 1. The front page's box and the bar's: the plant first under "Everyday name", with the name that matched and its count;
 *    then the genus's row under "A genus with that name"; then the species, each with the name that matched. Enter opens
 *    the list, since no name of the plant is "pothos" (Design's amendment of 22 December 2026).
 * 1b. "golden pothos", which is one of the plant's names whole: Enter opens the plant's page.
 * 2. A genus typed, with no everyday name before it, keeps Browse first.
 * 3. /search without scripts, and the box, say the same of a name the fixture holds ("Cedar of Goa", a page headed
 *    "Mexican cypress"); a scientific name has no such heading.
 *
 * On f5a70d6c: 1 and 3 FAILED (Browse first, no such heading, "Devil's ivy" and "Mexican cypress" on the rows). 2 is a guard.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { NO_STATE } from './helpers/folds';

test.use({ locale: 'en-GB', serviceWorkers: 'block' });

const HITS = [
  { key: 'a', slug: 'epipremnum-aureum', name: 'Epipremnum aureum', family: 'Araceae', common: "Devil's ivy", commons: ['Pothos vine', 'Golden pothos'], syn: ['Pothos aureus'], origin: ['Society Is.'], photos: 12, grown: 25705 },
  { key: 'b', slug: 'pothos-chinensis', name: 'Pothos chinensis', family: 'Araceae', common: 'Chinese Pothos', origin: ['Vietnam'], photos: 12, grown: 20 },
  { key: 'c', slug: 'epipremnum-pinnatum', name: 'Epipremnum pinnatum', family: 'Araceae', common: 'Centipede tongavine', commons: ['Pothos'], origin: ['Fiji'], photos: 9, grown: 468 }
];
async function answer(page: Page, hits: typeof HITS) {
  await page.route(/\/api\/search\?/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(hits) }));
  await page.route(/\/api\/suggest\?/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ rows: [{ kind: 'genus', label: 'Pothos', sci: 'Pothos', sub: 'genus · Araceae · 6 species', href: '/genus/pothos', n: 6 }] }) }));
}
const heads = (p: Page, at: string) => p.locator(`${at} .gh`).allTextContents();

for (const [where, path, at] of [['the front page', '/', 'main .frontsearch'], ['the bar', '/browse', '#topbar .site-search']] as const) {
  test(`r355b 1: "pothos" in ${where}'s box: the plant, then the genus of that name; Enter opens the list @phone`, async ({ page }) => {
    await answer(page, HITS);
    await page.goto(path);
    await ready(page);
    const button = page.locator('#topbar .searchicon');
    if (path !== '/' && (await button.isVisible())) await button.click();
    const box = page.locator(`${at} input`), rows = page.locator(`${at} [role=option]`);
    await box.fill('pothos');
    await expect(rows.first()).toContainText('Epipremnum aureum');
    expect(await heads(page, at)).toEqual(['Everyday name “pothos”', 'A genus with that name', 'Species']);
    await expect(rows.first().locator('.sub')).toHaveText('Golden pothos · 25,705 observations marked cultivated on iNaturalist');
    await expect(rows.nth(1)).toHaveAttribute('href', '/genus/pothos');
    await expect(rows.nth(2)).toContainText('Pothos chinensis');
    await expect(rows.nth(3).locator('.sub')).toHaveText('Pothos · 468 observations marked cultivated on iNaturalist'); // it holds the name too, so its count is given
    await box.press('Enter');
    await expect(page).toHaveURL(/\/search\?q=pothos$/);
  });
}

test('r355b 1b: a name the plant holds whole: Enter opens its page @phone', async ({ page }) => {
  await answer(page, HITS.filter((h) => h.key !== 'b'));
  await page.goto('/');
  await ready(page);
  const box = page.locator('main .frontsearch input');
  await box.fill('golden pothos');
  await expect(page.locator('main .frontsearch [role=option]').first()).toContainText('Epipremnum aureum');
  await box.press('Enter');
  await expect(page).toHaveURL(/\/species\/epipremnum-aureum$/);
});

test('r355b 2: a genus typed keeps its own row first', async ({ page }) => {
  await answer(page, HITS.slice(1));
  await page.goto('/');
  await ready(page);
  await page.locator('main .frontsearch input').fill('pothos');
  await expect(page.locator('main .frontsearch [role=option]').first()).toHaveAttribute('href', '/genus/pothos');
  expect(await heads(page, 'main .frontsearch')).toEqual(['Browse', 'Species']);
});

test('r355b 3: the results page without scripts, and the box, name what matched @phone', async ({ page, browser, baseURL }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, storageState: NO_STATE, serviceWorkers: 'block', locale: 'en-GB', baseURL });
  const p = await ctx.newPage();
  await p.goto('/search?q=cedar%20of%20goa');
  await expect(p.locator('#search-everyday-h')).toHaveText('Everyday name “cedar of goa”');
  await expect(p.locator('#search-everyday li')).toHaveCount(1);
  await expect(p.locator('#search-everyday li a')).toHaveAttribute('href', '/species/hesperocyparis-lusitanica');
  await expect(p.locator('#search-everyday b')).toHaveText('Cedar of Goa');
  await expect(p.locator('#search-hits')).toHaveCount(0); // it is the one species that answers
  await expect(p.locator('.search-page .count')).toHaveText('1 species');
  await p.goto('/search?q=copiapoa%20cinerea');
  await expect(p.locator('#search-everyday')).toHaveCount(0);
  await expect(p.locator('#search-hits li').first()).toContainText('Copiapoa cinerea');
  await ctx.close();
  await page.goto('/');
  await ready(page);
  await page.locator('main .frontsearch input').fill('cedar of goa');
  await expect(page.locator('main .frontsearch [role=option]').first().locator('b')).toHaveText('Cedar of Goa');
  expect((await heads(page, 'main .frontsearch'))[0]).toBe('Everyday name “cedar of goa”');
});
