/**
 * Round 415 (Design's reply 25), in the browser. Proves:
 * 1. the front page's last example is "Native where you live →", on a phone's first screen and a computer's, no taller than
 *    the others; one press opens the chooser with the cursor in its box, and a word typed then one press opens the place;
 * 2. the page there says whose word native is, that the list is not all, and that it is not advice, with the first plant still
 *    on a phone's first screen;
 * 3. Enter opens the one place a word names, and for a word that names several goes to the rows; a word that names none says so;
 * 4. without scripts the form and the list both lead there;
 * 5. at 320 px, with the list and a country open, nothing scrolls sideways, and a row is a finger tall.
 * New in this round: on f013ce07 there is no such button and no box.
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
import { NO_STATE } from './helpers/folds';

test.use({ serviceWorkers: 'block' });

for (const [w, h] of [[390, 844], [1280, 800]] as const) {
  test(`r415b 1: ${w} px: the button, the box, the place @phone`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/'); await ready(page);
    const b = page.locator('.tries a').last();
    await expect(b).toHaveText('Native where you live →');
    await expect(page.getByRole('link', { name: 'Native where you live', exact: true }).first()).toBeVisible();
    await expect(b).toBeInViewport({ ratio: 1 });
    const hs = await page.locator('.tries a:visible').evaluateAll((as) => as.map((a) => Math.round(a.getBoundingClientRect().height)));
    expect(new Set(hs).size, hs.join()).toBe(1);
    await b.click();
    await expect(page).toHaveURL(/\/region#where$/); await ready(page);
    await expect(page.locator('#where-q')).toBeFocused();
    await expect(page.locator('#where-h')).toBeInViewport({ ratio: 1 });
    await page.keyboard.type('Nami');
    const row = page.locator('#where-rows a').first();
    await expect(row).toContainText('Namibia');
    await expect(row).toBeInViewport({ ratio: 1 });
  });
}

test('r415b 2: the place says whose word, not all, not advice; the first plant on a phone\'s first screen @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/region/namibia'); await ready(page);
  const p = page.locator('#native-words');
  await expect(p).toHaveText(/^Native to Namibia, by Kew's World Checklist\. Kew lists [\d,]+ species still native there; this reference has \d+ so far\. Native somewhere in Namibia, not necessarily near you\. The site says where each grows wild, not what to plant\.$/);
  expect((await page.locator('ul.tiles li a').first().boundingBox())!.y).toBeLessThan(844 - 57);
});

test('r415b 3: Enter: the one place, the rows of several, none', async ({ page }) => {
  await page.goto('/region'); await ready(page);
  const q = page.locator('#where-q');
  await q.fill('zzzzz');
  await expect(page.locator('#where .status')).toHaveText('No name begins so. Press Go to look for one spelt nearly so, or try the country.');
  await q.fill('Georgia');
  await expect(page.locator('#where-rows li')).toHaveCount(2);
  await q.press('Enter');
  await expect(page.locator('#where-rows a').first()).toBeFocused();
  await expect(page).toHaveURL(/\/region$/);
  // Round 417: a region larger than the place typed says so in a row, and is not opened until pressed.
  await q.fill('Scotland');
  await expect(page.locator('#where-rows a')).toHaveText(/^Great Britain\s+the region that takes in Scotland$/);
  await q.press('Enter');
  await expect(page.locator('#where-rows a')).toBeFocused();
  await q.fill('uk');
  await expect(page.locator('#where-rows a')).toHaveText([/without Northern Ireland$/, /^Ireland\s+takes in Northern Ireland$/]);
  await expect(page).toHaveURL(/\/region$/);
  // Round 416: a near spelling is a row to press; the word typed stays in the box.
  await q.fill('Pensylvania');
  await q.press('Enter');
  await expect(page).toHaveURL(/\/region\?where=Pensylvania$/); await ready(page);
  await expect(page.locator('#where .status')).toHaveText('No name is spelt so. One is spelt nearly so:');
  await expect(page.locator('#where-rows li')).toHaveCount(1);
  await expect(q).toHaveValue('Pensylvania');
  await q.focus();
  await expect(page.locator('#where-rows li')).toHaveCount(1);
  await page.locator('#where-rows a').click();
  await expect(page).toHaveURL(/\/region\/pennsylvania$/);
  await page.goto('/region'); await ready(page);
  await q.fill('angola'); await expect(page.locator('#where-rows li')).not.toHaveCount(0);
  await q.fill('northern provinces');
  await expect(page.locator('#where-rows a').first()).toContainText('Northern Provinces');
  await q.press('Enter');
  await expect(page).toHaveURL(/\/region\/northern-provinces$/);
});

test('r415b 4: without scripts', async ({ browser, baseURL }) => {
  const off = await browser.newContext({ javaScriptEnabled: false, storageState: NO_STATE, viewport: { width: 390, height: 664 } });
  const p = await off.newPage();
  await p.goto(`${baseURL}/region`);
  await p.locator('#where-q').fill('ohio');
  await p.locator('#where button[type="submit"]').click();
  await expect(p).toHaveURL(/\/region\/ohio$/);
  await p.goto(`${baseURL}/region?where=Georgia`);
  await expect(p.locator('#where-rows li')).toHaveCount(2);
  await p.goto(`${baseURL}/region?where=zzzz`);
  await expect(p.locator('#where .status')).toContainText('Kew counts no country or region of that name');
  await p.locator('details.wherelist > summary').click();
  await expect(p.locator('.countries > li a, .countries > li summary').first()).toBeVisible();
  await off.close();
});

test('r415b 5: 320 px, the list and a country open @phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/region'); await ready(page);
  await page.locator('details.wherelist > summary').click();
  await page.locator('details.wherein > summary').first().click();
  await expect(page.locator('details.wherein[open] a').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.locator('#where-q').fill('south');
  const box = (await page.locator('#where-rows a').first().boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
});
