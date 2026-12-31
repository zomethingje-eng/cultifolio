/**
 * Round 430 (an outside review of 27 December 2026, and what stood behind it): a link pressed while the menu, a photograph or the Record
 * form is open leads to a page Back returns from. The layer has an entry of its own in the history (src/lib/ui/back-layer.svelte.ts), and
 * the link replaced it, which the router counts as a step inside one page: Back put the first page's address over the second page's
 * contents, and they stayed until a reload.
 *
 * 1. The phone's menu on a species page, then Settings, then Back: the species page, at the height it was left at; Forward and Back again.
 * 2. The Record form's "Lengths" link and Back: the plant.
 * 3. The menu over a plant being edited: "Leave this page?" is asked once; staying keeps the menu, its own step in the history and the words
 *    typed, and Back then closes the menu as before; leaving leaves, and Back comes to the plant.
 *
 * On b2741a37: 1 FAILED, 2 FAILED, 3 FAILED (all three: Settings under the first page's address).
 */
import { test, expect, type Page } from '@playwright/test';
import { pickKind } from './helpers/record';
import { ready, addPlant } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });
test.afterEach(async ({ page }) => { await page.unrouteAll({ behavior: 'ignoreErrors' }); });
const back = (page: Page) => page.evaluate(() => history.back());
/** The kind whose form has the link to Settings, Lengths. */
const kind = async (page: Page) => { await pickKind(page, 'measure'); };
const SP = '/species/copiapoa-cinerea';

test('r430z 1: from the menu to Settings and back is the species page, where it was left @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/genus/Copiapoa'); await ready(page);
  await page.goto(SP); await ready(page);
  await expect(page.locator('#year-panel, #s-year').first()).toBeAttached();
  await page.evaluate(() => scrollTo(0, 700));
  const y = await page.evaluate(() => scrollY);
  await page.getByRole('button', { name: 'More menu' }).click();
  await expect(page.locator('#menu')).toBeVisible();
  await page.locator('#menu').getByRole('link', { name: 'Settings' }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings');
  await expect(page.locator('#menu')).toBeHidden();
  await back(page);
  await expect(page).toHaveURL(new RegExp(`${SP}$`));
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Copiapoa cinerea');
  await expect(page.locator('#menu')).toBeHidden();
  await expect.poll(async () => Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThanOrEqual(2);
  await page.evaluate(() => history.forward());
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings');
  await back(page);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Copiapoa cinerea');
  await back(page); // and the next leaves the species page: no step of the menu's is left behind
  await expect(page).toHaveURL(/\/genus\/copiapoa$/i);
});

async function record(page: Page) {
  await page.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013'); await ready(page);
  await addPlant(page);
  await expect(page).toHaveURL(/\/plants\/2\d{3}-\d+$/);
  await page.getByRole('button', { name: 'Record…' }).click();
  await expect(page.locator('form.evform')).toBeVisible();
  await kind(page);
  await expect(page.locator('#ev-units a')).toBeVisible();
  return page.url();
}

test('r430z 2: from the Record form to Lengths and back is the plant @phone', async ({ page }) => {
  const url = await record(page);
  await page.locator('#ev-units a').click();
  await expect(page).toHaveURL(/\/settings/);
  await back(page);
  await expect(page).toHaveURL(url);
  await expect(page.getByRole('button', { name: 'Record…' })).toBeVisible();
  await expect(page.locator('form.evform')).toBeHidden();
});

test('r430z 3: a plant being edited is asked about once; staying keeps everything as it was @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013'); await ready(page);
  await addPlant(page);
  await expect(page).toHaveURL(/\/plants\/2\d{3}-\d+$/);
  const url = page.url();
  await page.getByRole('button', { name: /^More for this plant/ }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  const box = page.locator('form input[type=text]:visible, form textarea:visible').last();
  await box.fill('typed before the link');
  const asked: string[] = [];
  let stay = true;
  page.on('dialog', (d) => { asked.push(d.message()); void (stay ? d.dismiss() : d.accept()); });
  const toSettings = async () => { await page.getByRole('button', { name: 'More menu' }).click(); await page.locator('#menu').getByRole('link', { name: 'Settings' }).click(); };
  const step = () => page.evaluate(() => document.body.hasAttribute('data-sveltekit-replacestate'));
  await toSettings();
  await expect.poll(() => asked.length).toBe(1);
  expect(asked[0]).toContain('Leave this page?');
  await expect.poll(step).toBe(true); // the menu is open and its step is back
  await expect(page.locator('#menu')).toBeVisible();
  await expect(page).toHaveURL(url);
  await back(page);
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page).toHaveURL(url);
  await expect(box).toHaveValue('typed before the link');
  expect(asked).toHaveLength(1);
  stay = false;
  await toSettings();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings');
  expect(asked).toHaveLength(2);
  await back(page);
  await expect(page).toHaveURL(url);
  await expect(page.getByRole('button', { name: 'Record…' })).toBeVisible();
});
