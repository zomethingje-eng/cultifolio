/**
 * r452a (round 452): the empty search box lists the plants looked at on this device.
 *
 * 1. The latest first, without the page's own; a plant opened from the box is not listed twice; each opens its page; nothing of it is sent.
 * 2. "Clear plants looked at" empties it and leaves the recent searches, and the other way about.
 * 3. A broken or refused storage: no list, and the page works.
 *
 * On round 450's commit: 1 and 2 FAILED (no such list); 3 passes there, since it asks that nothing is listed.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });
const box = (page: Page) => page.locator('#site-search');
const list = (page: Page) => page.locator('#site-search-list');
const looked = (page: Page) => list(page).getByRole('group', { name: 'Plants looked at' });
const see = async (page: Page, slug: string) => { await page.goto(`/species/${slug}`); await ready(page); };

test('r452a 1: the latest first, not the page\'s own, and nothing sent', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (r) => { sent.push(r.url() + (r.postData() ?? '')); });
  await see(page, 'copiapoa-cinerea'); await see(page, 'welwitschia-mirabilis');
  await box(page).click();
  await expect(looked(page).getByRole('option')).toHaveText([/Copiapoa cinerea/, /^Clear plants looked at/]);
  await page.goto('/genus'); await ready(page);
  await box(page).click();
  await expect(looked(page).getByRole('option')).toHaveText([/Welwitschia mirabilis/, /Copiapoa cinerea/, /^Clear plants looked at/]);
  await looked(page).getByRole('option').nth(1).click();
  await expect(page).toHaveURL(/\/species\/copiapoa-cinerea$/);
  await page.goto('/genus'); await ready(page);
  await box(page).click();
  await expect(looked(page).getByRole('option').first()).toContainText('Copiapoa cinerea');
  expect(sent.filter((x) => /lookedAt|copiapoa-cinerea[^]*welwitschia/.test(x))).toEqual([]);
});

test('r452a 2: each list is cleared by itself, and a plant is in one of them', async ({ page }) => {
  await page.goto('/genus'); await ready(page);
  await box(page).fill('welwitschia mirabilis');
  await list(page).getByRole('group', { name: 'Species' }).getByRole('option').first().click();
  await expect(page).toHaveURL(/\/species\/welwitschia-mirabilis$/);
  await ready(page);
  await page.evaluate(() => localStorage.setItem('cultifolio.recentSearches', JSON.stringify([{ q: 'namib', label: 'Native to Namibia', href: '/browse?r=NAM' }, ...JSON.parse(localStorage.getItem('cultifolio.recentSearches')!)])));
  await page.goto('/genus'); await ready(page);
  await box(page).click();
  await expect(list(page).getByRole('option', { name: /Welwitschia mirabilis/ })).toHaveCount(1);
  await expect(list(page).getByRole('group', { name: 'Recent searches' })).toContainText('Native to Namibia');
  await looked(page).getByRole('option', { name: 'Clear plants looked at' }).click();
  await expect(looked(page)).toHaveCount(0);
  await expect(list(page).getByRole('group', { name: 'Recent searches' })).toContainText('Native to Namibia');
  expect(await page.evaluate(() => localStorage.getItem('cultifolio.lookedAt'))).toBeNull();
  await see(page, 'copiapoa-cinerea');
  await page.goto('/genus'); await ready(page);
  await box(page).click();
  await list(page).getByRole('option', { name: 'Clear recent searches' }).click();
  await expect(looked(page)).toContainText('Copiapoa cinerea');
});

test('r452a 3: a broken or refused storage keeps none, and the page works', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('cultifolio.lookedAt', '[{"name":1},{"name":"x","slug":"../a"},7]'); const put = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'cultifolio.lookedAt') throw new Error('refused'); return put.call(this, k, v); }; });
  await see(page, 'copiapoa-cinerea');
  await expect(page.locator('h1').first()).toContainText('Copiapoa cinerea');
  await box(page).click();
  await expect(looked(page)).toHaveCount(0);
});
