/**
 * Round 184 (docs/REVIEW-ROUND-184.md; the review hand-off's round 68, its search, links and offline half), on the
 * fixture corpus:
 * 1. the front page's box, its last row: the results page, /search, with its hits, title and noindex; the wordmark then
 *    the front page (68.4, 68.31);
 * 2. a full species name typed and Enter at once opens that species, not a row of the earlier answer (68.10);
 * 3. the species page's trail, its family and its native regions link the browse pages; the old catalogue's genus row
 *    moves to the genus page; the sitemap lists no old row and does list /about/data (68.7, 68.8, 68.13, 68.18);
 * 4. on a phone the "+" on a species page carries the species (68.11);
 * 5. "‹" on a collection page opened by address stays in the app (68.12);
 * 6. offline, a tap on a link to a page not kept ends on "No connection", not "500" (68.3, 68.29).
 *
 * On ac7a199: 1 FAILED (/?q= drew the front page; no /search); 2 FAILED (Enter opened /?q=copiapoa%20cinerea or the
 * genus); 3 FAILED (the trail and Family linked /?by=family&open=…; the sitemap listed /?by=genus&open=…); 4 FAILED ("Add
 * a plant" to /plants/new with no species); 5 FAILED (history.back to about:blank); 6 FAILED ("500").
 */
import { test, expect, type Page } from '@playwright/test';
import { controlledBy } from './helpers/controlled';

async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

test('r184b 1: the box\'s last row opens the results page; the wordmark then the front page', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await page.locator('main .frontsearch input').fill('copiapoa');
  const last = page.locator('main .frontsearch [role=option]').last();
  await expect(last).toHaveAttribute('href', '/search?q=copiapoa');
  await last.click();
  await expect(page).toHaveURL(/\/search\?q=copiapoa$/);
  await expect(page.locator('#search-hits li').first()).toContainText('Copiapoa');
  await expect(page).toHaveTitle(/^copiapoa: \d+ species · Cultifolio$/);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
  await expect(page.locator('#search-reads')).toHaveText('Botanical names and English names are searched.');
  await page.goto('/');
  await ready(page);
  await expect(page.locator('.frontpitch')).toBeVisible();
});

test('r184b 2: a full name typed and Enter at once opens that species', async ({ page }) => {
  await page.goto('/browse');
  await ready(page);
  const box = page.locator('#topbar .site-search input');
  await box.fill('copiapoa');
  await expect(page.locator('#topbar .site-search [role=option]').first()).toBeVisible();
  await box.pressSequentially(' cinerea', { delay: 10 });
  await box.press('Enter');
  await expect(page).toHaveURL(/\/species\/copiapoa-cinerea/);
});

test('r184b 3: the species page links its family, genus and regions; the old genus row moves; the sitemap', async ({ page, request }) => {
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  const trail = page.locator('.spcrumb .trail');
  await expect(trail.locator('a').first()).toHaveAttribute('href', /^\/family\//);
  await expect(trail.locator('a[href="/genus/copiapoa"]')).toHaveCount(1);
  expect(await page.locator('a[href^="/?by="]').count()).toBe(0);
  const moved = await request.get('/?by=genus&open=copiapoa', { maxRedirects: 0 });
  expect(moved.status()).toBe(301);
  expect(moved.headers().location).toBe('/genus/copiapoa');
  const map = await (await request.get('/sitemap-1.xml')).text();
  expect(map).not.toContain('?by=genus');
  expect(map).toContain('https://cultifolio.com/about/data</loc>');
});

test('r184b 4: on a phone the "+" on a species page adds that species', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  await page.locator('#topbar .addbtn').click();
  const first = page.locator('#addways a').first();
  await expect(first).toContainText('Add Copiapoa cinerea');
  await expect(first).toHaveAttribute('href', /^\/plants\/new\?species=Copiapoa%20cinerea/);
});

test('r184b 5: "‹" on a collection page opened by address stays in the app', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/backup');
  await ready(page);
  const back = page.locator('#topbar a[aria-label="Back"]');
  await expect(back).toBeVisible();
  const href = (await back.getAttribute('href'))!;
  await back.click();
  await expect(page).toHaveURL(new RegExp(`${href.replace(/[/?]/g, (c) => `\\${c}`)}$`));
});

test('r184b 6: offline, a tap on a page not kept ends on "No connection", not "500"', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', "Playwright's WebKit takes the network away in front of the worker (helpers/smoke WEBKIT_OFFLINE)");
  // Measured on 4 December 2026: offline, Playwright's Firefox still reached this local server, and the family page itself answered.
  test.skip(browserName === 'firefox', "Playwright's Firefox does not take the local server offline");
  await page.goto('/plants'); // lets the service worker install and precache the shells (as smoke's offline tests do)
  await controlledBy(page);
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  await context.setOffline(true);
  try {
    await page.locator('.spcrumb .trail a').first().click();
    await expect(page.getByRole('heading', { name: 'No connection' })).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('#offline-retry')).toBeVisible();
    await expect(page.getByText('Something went wrong')).toHaveCount(0);
  } finally {
    await context.setOffline(false);
  }
});
