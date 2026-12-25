/**
 * Round 107 (docs/PLAN-107.md; the first hand-off's round 7, the tracker's payoff), in the browser:
 *
 * - A plant added from a species page opens its page on one comparison: the space's coldest against Copiapoa cinerea's
 *   average coldest night of the year (6.2 °C, NASA POWER, in the fixture; the cold floor, 6.5 °C, until round 359), the
 *   habitat's figure with its source; a reload shows no card.
 * - A plant added with no space is asked for one in the card, then for the space's floor, and the line follows.
 * - Today with no plants is one button to add one; the frost watch says why before it asks where you are, and takes a
 *   town (OpenStreetMap's Nominatim, answered here by a route), which becomes the site.
 *
 * On c92f117: FAILED, every test: the add form opened the plant page with a toast and no card, Today said "Add one and
 * this page says what it needs.", and no town could be typed.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { allowWrites } from './helpers/pace';
import { addAndWait } from './helpers/added';

test.use({ serviceWorkers: 'block' });

async function space(page: Page, name: string, floor: string | null) {
  await page.goto('/places'); await ready(page);
  await page.getByRole('button', { name: 'New space' }).click();
  await page.fill('#loc-name', name);
  await page.selectOption('#loc-kind', 'room');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  const row = page.locator('.tree .row', { hasText: name });
  await expect(row).toBeVisible();
  if (floor == null) return;
  await row.click(); // the row is the space's link
  await expect(page).toHaveURL(/\/places\/[^/?]+$/);
  await page.goto(`${page.url()}?edit=1`); await ready(page);
  await page.fill('#e-floor', floor);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('#e-floor')).toHaveCount(0);
}
async function addFromSpecies(page: Page, spaceName: string | null) {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await page.getByRole('link', { name: 'Add one to my plants' }).click();
  await expect(page).toHaveURL(/\/plants\/new\?species=/);
  await ready(page);
  await expect(page.locator('#species-name')).toHaveValue('Copiapoa cinerea');
  if (spaceName) {
    const opt = await page.locator('#f-loc option', { hasText: spaceName }).getAttribute('value');
    await page.selectOption('#f-loc', opt!);
  } else await page.selectOption('#f-loc', { label: 'No space' });
  await addAndWait(page, () => page.getByRole('button', { name: /^Add/ }).click());
}

test('r107b 1: a plant just added opens on its space\'s coldest beside the average coldest night of the year, and a reload shows no card', async ({ page }) => {
  allowWrites(30_000);
  await space(page, 'East sill', '2');
  await addFromSpecies(page, 'East sill');
  const card = page.locator('#payoff');
  await expect(card.locator('h2')).toHaveText('Your plant against its habitat');
  await expect(page.locator('#payoff-line')).toHaveText("Your East sill's coldest night, 2 °C, is 4.2 °C colder than the average coldest night of the year where it grows wild (6.2 °C).");
  await expect(card).not.toContainText(/should|too cold|protect/i);
  await page.reload(); await ready(page);
  await expect(page.locator('h1.sci')).toBeVisible();
  await expect(page.locator('#payoff')).toHaveCount(0);
});

test('r107b 2: with no space, the card asks for one, then for its floor, and the line follows; Close puts it away', async ({ page }) => {
  allowWrites(30_000);
  await space(page, 'Bench 2', null);
  await addFromSpecies(page, null);
  const card = page.locator('#payoff');
  await expect(card).toContainText('Where does it live?');
  // Round 119 (MYPLANTS 27 b): six spaces or fewer are chips; one tap places the plant.
  await card.locator('#payoff-chips').getByRole('button', { name: 'Bench 2', exact: true }).click();
  await expect(page.locator('#payoff-line')).toContainText('Your Bench 2 has no "coldest it gets" set') // round 178: a space's floor is "Coldest it gets";
  await page.fill('#payoff-floor', '10');
  await card.getByRole('button', { name: 'Use this floor' }).click();
  await expect(page.locator('#payoff-msg')).toHaveText('Choose which it is: heated to this, or falls to this.'); // round 394: asked, never assumed
  await card.getByLabel('Falls to this').check();
  await card.getByRole('button', { name: 'Use this floor' }).click();
  await expect(page.locator('#payoff-line')).toHaveText("Your Bench 2's coldest night, 10 °C, is 3.8 °C warmer than the average coldest night of the year where it grows wild (6.2 °C).");
  await card.getByRole('button', { name: 'Close' }).click();
  await expect(page.locator('#payoff')).toHaveCount(0);
});

test('r107b 3: Today with no plants is one button to add one; the frost watch says why first, and takes a town @phone', async ({ page }) => {
  let asked = '';
  await page.route('**/api/place?**', (r) => { asked = new URL(r.request().url()).searchParams.get('q') ?? ''; return r.fulfill({ json: { q: asked, places: [{ name: 'Kew, London Borough of Richmond upon Thames, England, United Kingdom', lat: 51.479, lon: -0.296 }], credit: 'Places from OpenStreetMap (© OpenStreetMap contributors, ODbL), through Nominatim' } }); });
  await page.route('**/api/forecast?**', (r) => r.abort());
  await page.goto('/today'); await ready(page);
  const add = page.locator('#today-add');
  await expect(add).toHaveText('Add your first plant');
  await expect(add).toHaveAttribute('href', '/plants/new');
  await expect(page.locator('#frost-why')).toHaveText('Your location gives the forecast for your nights. It is kept on this device; only its position, rounded to about a kilometre, goes to MET Norway and, in the US and its territories, the National Weather Service, through this site.');
  await page.locator('#frost-find-town').click(); // round 274b: the town search opens from "Or find a town"
  await page.fill('#frost-town-q', 'Kew');
  await page.getByRole('button', { name: 'Find', exact: true }).click();
  await expect(page.locator('#frost-town-list + .credit')).toContainText('© OpenStreetMap contributors, ODbL');
  await page.getByRole('button', { name: /^Kew, London Borough/ }).click();
  expect(asked).toBe('Kew');
  await expect(page.locator('#frost-why')).toHaveCount(0); // the site is set: the strip that asked for one is gone
  await page.goto('/settings'); await ready(page);
  await expect(page.locator('#site-lat')).toHaveValue('51.479');
  await expect(page.locator('#site-set')).toHaveText(/^Set: Kew \(northern hemisphere\) 51\.479, -0\.296 · frost watch\.$/); // round 396: with its hemisphere
});
