/**
 * Round 469 (the owner, 2 January 2027): a town or a postal code in "Native where you live", and a postal code in the town boxes.
 * On 1910b8dd: 1 and 2 FAILED (the region box said Kew counts no region of that name), 3 FAILED (the town was called "85701"), 4 FAILED
 * (a space had no town box) and 5 FAILED (both lines were in the menu).
 * 1. A code found in two countries: both offered with the region each is in, nothing opened; the list leaves as another word is typed.
 * 2. A town found in one place opens its region; an unanswered search says so.
 * 3. The climate page takes a code and calls the place by its town.
 * 4. A space's form: a code fills its position, and Enter in the box does not save the space.
 * 5. The menu and the front page's ways hold neither "Native plants in flower" nor "Houseplants"; the first page still answers, and the second's address leads to Browse.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' }); // WebKit sends a page's requests past page.route where the site's worker answers them
const CREDIT = 'Places from OpenStreetMap';
const TUCSON = { name: '85701, Tucson, Pima County, Arizona, United States', lat: 32.217, lon: -110.971 };
const TALTAL = { name: '85701, Taltal, Antofagasta, Chile', lat: -25.407, lon: -70.483 };
const answer = (page: Page, places: unknown[]) => page.route('**/api/place?**', (r) => r.fulfill({ json: { places, credit: CREDIT } }));

test('r469d 1: a postal code of two countries @phone', async ({ page }) => {
  await answer(page, [TALTAL, TUCSON]);
  await page.goto('/region'); await ready(page);
  const q = page.locator('#where-q');
  await expect(page.getByLabel('Your town, postal code, state or country')).toBeVisible();
  await q.fill('85701');
  await expect(page.locator('#where .status')).toHaveText('Press Go to look up this postal code.');
  await q.press('Enter');
  await expect(page.locator('#where-found a')).toHaveText([/^Taltal, Antofagasta, Chile\s+Chile North · /, /^Tucson, Arizona, United States\s+Arizona · /]);
  await expect(page.locator('#where .status')).toHaveText('2 places. Choose yours:');
  await expect(page.locator('#where')).toContainText(CREDIT);
  await expect(page).toHaveURL(/\/region$/);
  for (const a of await page.locator('#where-found a').all()) expect((await a.boundingBox())!.height).toBeGreaterThanOrEqual(test.info().project.name.startsWith('phone') ? 44 : 40);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await q.fill('85702');
  await expect(page.locator('#where-found')).toHaveCount(0);
  await q.fill('85701'); await q.press('Enter');
  await page.locator('#where-found a').last().click();
  await expect(page).toHaveURL(/\/region\/arizona$/);
});

test('r469d 2: a town, and a search that does not answer', async ({ page }) => {
  await answer(page, [{ ...TUCSON, name: 'Tucson, Pima County, Arizona, United States' }]);
  await page.goto('/region'); await ready(page);
  const q = page.locator('#where-q');
  await q.fill('Tucson');
  await expect(page.locator('#where .status')).toHaveText('No state or country of that name. Press Go to look for a town.');
  await q.press('Enter');
  await expect(page).toHaveURL(/\/region\/arizona$/);
  // Typed and sent at once, before the names have come: one press is enough.
  await page.unroute('**/api/place?**');
  await page.route('**/api/place?**', (r) => r.fulfill({ status: 503, json: { error: 'the place search did not answer' } }));
  await page.goto('/region'); await ready(page);
  await q.fill('Tucson'); await q.press('Enter');
  await expect(page.locator('#where .status')).toHaveText('The place search did not answer. Try again, or type the state or country.');
});

test('r469d 3: the climate page takes a postal code', async ({ page }) => {
  await answer(page, [TALTAL, TUCSON]);
  await page.goto('/climate-like-yours'); await ready(page);
  await page.getByLabel('A town or postal code').fill('85701');
  await page.locator('form.town button').click();
  await expect(page.locator('main')).toContainText('Not here? Add the country, as in “85701, Australia”.');
  await expect(page.getByRole('button', { name: /^85701, Tucson/ })).toBeVisible();
});

test('r469d 4: a space takes a postal code @phone', async ({ page }) => {
  await page.route('**/api/forecast?**', (r) => r.abort());
  await answer(page, [TUCSON]);
  await page.goto('/places'); await ready(page);
  await page.getByRole('button', { name: 'New space' }).click();
  await page.fill('#loc-name', 'Back porch');
  await page.selectOption('#loc-kind', 'outdoor');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.locator('.tree .row', { hasText: 'Back porch' }).click();
  await page.locator('#space-menu-btn').click();
  await page.getByRole('button', { name: 'Edit' }).click();
  await page.fill('#e-town-q', '85701');
  await page.locator('#e-town-q').press('Enter');
  await page.getByRole('button', { name: /^85701, Tucson/ }).click();
  await expect(page.locator('#e-name')).toBeVisible(); // the form is still open: Enter searched, and saved nothing
  await expect(page.locator('#e-lat')).toHaveValue('32.217');
  await expect(page.locator('#e-lon')).toHaveValue('-110.971');
  await expect(page.locator('form.cult')).toContainText('The position below is filled in. Save keeps it.');
});

test('r469d 5: the menu', async ({ page, request }) => {
  await page.goto('/'); await ready(page);
  const hrefs = await page.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  for (const x of ['/flowering', '/houseplants']) { expect(hrefs, x).not.toContain(x); const r = await request.get(x); expect([r.status(), new URL(r.url()).pathname], x).toEqual([200, x === '/flowering' ? x : '/browse']); }
});
