/**
 * r205b: where a plant or its seed was collected, on the pages (round 205; the review hand-off's 85.3).
 *
 * 1. Add: the locality, latitude, longitude and altitude under More; a longitude that cannot be read is refused with its
 *    words and the field focused; read, the plant's page says "Collected at" with the place and the point.
 * 2. Edit: the four fields in the Collector's record; an altitude out of range is refused; a changed locality and an
 *    emptied point are saved, and the line says the new place alone, over a reload.
 * 3. Labels: "Locality" prints the place on the plant's label, and is off by default.
 *
 * On 8ad255b + d13bcc2: 1 FAILED (no such fields on Add), 2 FAILED (none on Edit), 3 FAILED (no Locality on labels).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

/** The Collector's record fold on Edit, opened if it is closed. */
async function openRecord(page: Page) { const d = page.locator('#ed-collector-rec'); if ((await d.getAttribute('open')) === null) await d.locator('summary').click(); }

async function addWithLocality(page: Page): Promise<string> {
  await page.goto(`/plants/new?species=${encodeURIComponent('Copiapoa cinerea')}`); await ready(page);
  await page.locator('details.moredetails > summary').click();
  await page.fill('#f-locality', 'N of Taltal, Chile');
  await page.fill('#f-coll-lat', '25.41 S');
  await page.fill('#f-coll-lon', 'near the coast');
  await page.getByRole('button', { name: /^Add/ }).click();
  await expect(page.locator('#f-coll-bad')).toContainText('Longitude "near the coast" is not read as degrees');
  await expect(page.locator('#f-coll-lon')).toBeFocused();
  await page.fill('#f-coll-lon', '70°28.8\'W');
  await page.fill('#f-coll-alt', '300 m');
  await page.getByRole('button', { name: /^Add/ }).click();
  await expect(page).toHaveURL(/\/plants\/\d{4}-\d{4}$/, { timeout: 20_000 });
  return new URL(page.url()).pathname;
}

test('r205b 1: added with where it was collected, a slip refused', async ({ page }) => {
  await addWithLocality(page);
  await expect(page.locator('#collected-at')).toContainText('Collected at');
  await expect(page.locator('#collected-at')).toContainText('N of Taltal, Chile (25.41° S, 70.48° W;');
});

test('r205b 2: edited, an altitude out of range refused, a point emptied', async ({ page }) => {
  const at = await addWithLocality(page);
  await page.getByRole('button', { name: /More for this plant/ }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await openRecord(page);
  await expect(page.locator('#ed-locality')).toHaveValue('N of Taltal, Chile');
  await page.fill('#ed-coll-alt', '9000');
  await page.locator('.editform button[type=submit]').click();
  await expect(page.locator('#ed-ident-bad')).toContainText('Altitude "9000"');
  await page.fill('#ed-coll-alt', '');
  await page.fill('#ed-coll-lat', '');
  await page.fill('#ed-coll-lon', '');
  await page.fill('#ed-locality', 'Paposo, Chile');
  await page.locator('.editform button[type=submit]').click();
  await expect(page.locator('.editform')).toHaveCount(0);
  await expect(page.locator('#collected-at')).toHaveText(/Collected at\s*Paposo, Chile$/);
  await page.goto(at); await ready(page);
  await expect(page.locator('#collected-at')).toHaveText(/Collected at\s*Paposo, Chile$/);
});

test('r205b 3: the locality on a label, off by default', async ({ page }) => {
  await addWithLocality(page);
  await page.goto('/labels'); await ready(page);
  const box = page.locator('#labels-locality');
  await expect(box).not.toBeChecked();
  await expect(page.locator('.label .src.loc')).toHaveCount(0);
  await box.check();
  await expect(page.locator('.label .src.loc').first()).toHaveText('N of Taltal, Chile');
});
