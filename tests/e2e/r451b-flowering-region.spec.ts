/**
 * r451b (round 451; the reviewer's reply 147): native plants in flower, and the species page's "where your location is".
 *
 * 1. A region's page in a month: the reviewer's head and sentences, the list, and the kinds of none. It works with no JavaScript.
 * 2. Its data names no area finer than the region.
 * 3. /flowering finds the region of the location this device holds; a region with too few records is said so.
 * 4. A species page says whether Kew gives the plant as native to the region a held location is in, and says nothing with none held.
 *
 * On 2f23036b: FAILED, every test (no such pages, no such line).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { allOpen } from './helpers/folds';

test.use({ serviceWorkers: 'block' });
const hold = (page: Page, lat: number, lon: number, place: string) => page.addInitScript(([la, lo, p]) => localStorage.setItem('cultifolio.frost.site', JSON.stringify({ lat: la, lon: lo, name: String(p).split(',')[0], place: p })), [lat, lon, place] as const);

test('r451b 1, 2: a region in a month @phone', async ({ page, request }) => {
  await page.goto('/flowering/chile-north?month=october'); await ready(page);
  await expect(page.locator('h1')).toHaveText('Recorded in flower in Chile North in October');
  await expect(page.locator('#fl-said')).toHaveText('Of the 2 flowering plants here that Kew gives as native to Chile North, 1 has 10 or more flowering observations there. This one has at least two of them, and at least one in twenty, in October, all years together. A plant not listed may still be in flower.');
  await expect(page.locator('#fl-order')).toHaveText('Most observed first. That is how often people photographed a plant, not how common it is.');
  await expect(page.locator('.fl tbody tr')).toHaveCount(1);
  await expect(page.locator('#fl-few')).toHaveText('1 more native plant has too few records there to say.');
  await page.locator('.months a').nth(0).click();
  await expect(page.locator('h1')).toHaveText('Recorded in flower in Chile North in January');
  await expect(page.locator('#fl-said')).toHaveText('The one plant with enough records here was not recorded in flower often enough in January to be listed.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  const html = await (await request.get('/flowering/chile-north?month=october')).text();
  expect(html).toContain('Recorded in flower in Chile North in October');
  expect(html).not.toMatch(/CHL\.\d/); // GADM's areas
  // a month is a view of the region's page to a crawler, as a filtered list is (rounds 169 and 254)
  expect(html).toContain('<meta name="robots" content="noindex, nofollow"'); expect(html).toContain('rel="canonical" href="https://cultifolio.com/flowering/chile-north"');
  expect(await (await request.get('/flowering/chile-north')).text()).not.toContain('noindex');
  await page.goto('/flowering/namibia?month=may'); await ready(page);
  await expect(page.locator('#fl-said')).toContainText('No plant native here has enough records to say.');
  expect((await request.get('/flowering/no-such-region')).status()).toBe(404);
});

test('r451b 2: Krym says it is Kew\'s name for Crimea', async ({ page }) => {
  await page.goto('/flowering/krym');
  await expect(page.locator('#kews-name')).toHaveText('Krym, Kew’s name for Crimea');
});
test('r451b 3: the region of a held location', async ({ page }) => {
  await hold(page, -25.4, -70.45, 'Taltal, Antofagasta Region, Chile');
  await page.goto('/flowering'); await ready(page);
  await expect(page.locator('main').getByRole('link', { name: 'Chile North' })).toBeVisible();
  await expect(page.locator('main').getByRole('link', { name: 'Namibia' })).toHaveCount(0);
  await page.locator('#fl-held').click();
  await expect(page).toHaveURL(/\/flowering\/chile-north$/);
});
test('r451b 3: a region with too few records is said so', async ({ page }) => {
  await hold(page, -22.57, 17.08, 'Windhoek, Namibia');
  await page.goto('/flowering'); await ready(page);
  await page.locator('#fl-held').click();
  await expect(page.locator('#fl-msg')).toHaveText('No plant native to the region Windhoek is in has enough records to say. Choose another from the list.');
});

test('r451b 4: the species page and your region @phone', async ({ page, context }) => {
  await allOpen(context);
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await expect(page.locator('.whatlist')).toBeVisible();
  await expect(page.locator('#native-here')).toHaveCount(0);
  await hold(page, -25.4, -70.45, 'Taltal, Antofagasta Region, Chile');
  await page.reload(); await ready(page);
  await expect(page.locator('#native-here')).toHaveText('Native to Chile North, where your location is.');
});
test('r451b 4: and a region that is not its own', async ({ page, context }) => {
  await allOpen(context);
  await hold(page, 36.6, -121.9, 'Monterey, California, United States');
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await expect(page.locator('#native-here')).toHaveText('Kew does not give it as native to California, where your location is.');
});
