/**
 * Round 380 (the reviewer's reply 91), in the browser: a new plant's day acquired is not filled in for the grower. Proves:
 *
 * 1. The add form's Acquired is empty, with "Today" beside it, and says what empty means; the number is given for this
 *    year, and the rule of its year is said where the number is explained. Added so, the plant's page says "Acquired, day
 *    not recorded", its log holds no acquired line, and My plants' table says the day is not recorded.
 * 2. "Today" writes the reader's day; a day given numbers the plant for its year.
 * 3. The day given later, on the plant's own form, writes its acquired line.
 * 4. A typed day is asked about before the form is left, and "Save and add another" keeps it.
 *
 * On f5dfdb10: 1 FAILED (the field held today's date, and the plant was filed as acquired today); 2 FAILED (no such button);
 * 3 FAILED (it could not be reached); 4 passed.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready, addPlant, localDay, more as cardMenu, year } from './helpers/smoke';
import { openRow } from './helpers/record';

test.use({ serviceWorkers: 'block' });
async function form(page: Page) {
  await page.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013'); await ready(page);
  await expect(page.locator('form').getByRole('button', { name: /^Add/ })).toBeEnabled();
}
const more = (page: Page) => page.locator('details.moredetails > summary').click();

test('r380c 1: nothing given, nothing recorded: the form, the plant\'s page and the table @phone', async ({ page }) => {
  await form(page); await more(page);
  await expect(page.locator('#f-date')).toHaveValue('');
  await expect(page.locator('#f-date-hint')).toHaveText('Left empty, it is kept as not recorded.');
  await expect(page.locator('main')).toContainText('Its year is the year acquired, or the year added where that is not known.');
  await addPlant(page);
  await expect(page).toHaveURL(new RegExp(`/plants/${year()}-0001$`));
  await expect(page.locator('#acquired-no-day')).toHaveText('Acquired, day not recorded');
  await openRow(page, 'log');
  await expect(page.locator('.tl .tlrow', { hasText: 'Acquired' })).toHaveCount(0);
  await page.goto('/plants'); await ready(page);
  await page.getByRole('button', { name: 'Table' }).click();
  await expect(page.locator('table.ptable tbody')).toContainText('day not recorded');
  await expect(page.locator('table.ptable tbody')).not.toContainText(localDay(0));
});

test('r380c 2: "Today" writes today in one tap, and a day given numbers the plant for its year @phone', async ({ page }) => {
  await form(page); await more(page);
  await page.getByRole('button', { name: 'Acquired today' }).click();
  await expect(page.locator('#f-date')).toHaveValue(localDay(0));
  await page.fill('#f-date', '2019-05-04');
  await addPlant(page);
  await expect(page).toHaveURL(/\/plants\/2019-0001$/);
  await expect(page.locator('main')).toContainText('Acquired 2019-05-04');
});

test('r380c 3: the day given later, on the plant\'s own form, writes its acquired line', async ({ page }) => {
  await form(page); await addPlant(page);
  await cardMenu(page, 'Edit');
  await page.fill('#ed-date', '2024-03-09');
  await page.locator('form').getByRole('button', { name: /^Save/ }).first().click();
  await expect(page.locator('main')).toContainText('Acquired 2024-03-09');
  await openRow(page, 'log');
  await expect(page.locator('.tl .tlrow', { hasText: 'Acquired' })).toHaveCount(1);
  await expect(page.locator('main')).toContainText(`${year()}-0001`); // the number given stands
});

test('r380c 4: a typed day stands: asked before the form is left, kept by "Save and add another"', async ({ page }) => {
  await form(page); await more(page);
  await page.fill('#f-date', '2022-06-01');
  let asked = 0;
  page.on('dialog', (d) => { asked++; void d.dismiss(); });
  await page.locator('.actions a.cancel').click();
  await expect.poll(() => asked).toBe(1);
  await expect(page.locator('#f-date')).toHaveValue('2022-06-01');
  await page.getByRole('button', { name: 'Save and add another' }).click();
  await expect(page.locator('.toast')).toContainText('2022-0001');
  await expect(page.locator('#f-date')).toHaveValue('2022-06-01');
});
