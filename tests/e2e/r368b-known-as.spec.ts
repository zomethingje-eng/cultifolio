/**
 * r368b (round 368; Design's hand-off of 22 December 2026, stage 5). Proves:
 * 1. "pothos" typed on the add form gives "Golden pothos" leading its row; picked and added, the plant's page, My plants and
 *    Today lead with it, the botanical name under it; the labels keep the botanical name (the CSV files' name is
 *    the record's own `taxonName`, which this round leaves alone).
 * 2. "Just call it" is the last row; it files on one press with nothing asked, and the name is said once.
 * 3. A plant added before leads with its botanical name until "Name you use" is set in Edit.
 * 4. The form's first screen is the name, where it lives and Add; the day it came is under More.
 * On 09db0824: all FAILED.
 */
import { test, expect, type Page, type Route } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });
const json = (r: Route, body: unknown) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
const POTHOS = { key: 'k2868241', slug: 'epipremnum-aureum', name: 'Epipremnum aureum', gbif: 2868241, family: 'Araceae', common: "Devil's ivy", commons: ['Golden pothos'], origin: ['Society Is.'], photos: 0, open: 3, climate: 'ok' };
async function form(page: Page, hits: unknown[]) {
  await page.route(/\/api\/search\?/, (r) => json(r, hits));
  await page.route(/\/api\/names\?/, (r) => json(r, []));
  await page.goto('/plants/new'); await ready(page);
  return page.locator('#species-name');
}
const add = (page: Page) => page.locator('.actions').getByRole('button', { name: 'Add', exact: true });

test('r368b 1: the everyday name picked leads the plant everywhere of the grower\'s own @phone', async ({ page }) => {
  const input = await form(page, [POTHOS]);
  await input.fill('pothos');
  const row = page.locator('.picker [role=option]').first();
  await expect(row.locator('.known')).toHaveText('Golden pothos');
  await expect(row).toContainText('Epipremnum aureum');
  await row.click();
  await expect(input).toHaveValue('Epipremnum aureum');
  await add(page).click();
  await expect(page).toHaveURL(/\/plants\/\d{4}-\d{4}/);
  await expect(page.locator('.idcard h1')).toContainText('Golden pothos');
  await expect(page.locator('#known-botanical')).toHaveText('Epipremnum aureum');
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('.accline .nm, .ptile .pnm').first()).toHaveText(/^\s*Golden pothos\s+Epipremnum aureum\s*$/);
  await page.goto('/today'); await ready(page);
  await expect(page.locator('.row.norhythm .chip').first()).toContainText('Golden pothos');
  await page.goto('/labels'); await ready(page);
  await expect(page.locator('.txt .sci').first()).toHaveText('Epipremnum aureum'); // the printed label; the list beside it leads with the name used
});

test('r368b 2: "Just call it" keeps the words typed, asks nothing, and says the name once', async ({ page }) => {
  const input = await form(page, []);
  await input.fill("mum's lily");
  const last = page.locator('.picker [role=option]').last();
  await expect(last).toContainText('Just call it “mum\'s lily”');
  await last.click();
  await expect(page.locator('.picker .pill').first()).toHaveText('kept as you call it');
  await add(page).click();
  await expect(page).toHaveURL(/\/plants\/\d{4}-\d{4}/);
  await expect(page.locator('#known-as')).toHaveText("mum's lily");
  await expect(page.locator('#known-botanical')).toHaveCount(0);
});

test('r368b 3: a plant added before keeps its botanical name leading until its grower changes it', async ({ page }) => {
  await page.goto('/plants/new?species=Refusia%20testii&key=999'); await ready(page);
  await page.locator('.actions').getByRole('button', { name: /^Add/ }).click();
  if (await page.locator('.actions').getByRole('button', { name: 'Add as typed' }).isVisible().catch(() => false)) await page.locator('.actions').getByRole('button', { name: 'Add as typed' }).click();
  await expect(page).toHaveURL(/\/plants\/\d{4}-\d{4}/);
  await expect(page.locator('.idcard h1')).toContainText('Refusia testii');
  await expect(page.locator('#known-as')).toHaveCount(0);
  await ready(page);
  await page.getByRole('button', { name: /More for this plant/ }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await page.locator('#ed-known').fill('Kitchen plant');
  await page.locator('.editform').getByRole('button', { name: /^Save/ }).click();
  await expect(page.locator('#known-as')).toHaveText('Kitchen plant');
  await expect(page.locator('#known-botanical')).toHaveText('Refusia testii');
});

test('r368b 4: the first screen is the name, where it lives and Add @phone', async ({ page }) => {
  await form(page, []);
  await expect(page.locator('#f-loc')).toBeVisible();
  await expect(page.locator('#f-date')).toBeHidden();
  await page.locator('details.moredetails > summary').click();
  await expect(page.locator('#f-date')).toBeVisible();
});
