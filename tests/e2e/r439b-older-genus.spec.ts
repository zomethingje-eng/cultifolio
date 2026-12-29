/**
 * Round 439: a genus no plant here is in now, typed whole, is said as one: in the search box over its rows, and on the
 * results page with the genus they are in as a link. On b5c61666 both FAILED (the rows, and nothing on the genus).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test('r439b the results page names the genus the plants are in now, and links to it', async ({ page }) => {
  await page.goto('/search?q=echinocactus');
  const said = page.locator('#search-older-genus');
  await expect(said).toHaveText('These plants have older names in Echinocactus; Kew places them in Copiapoa.');
  await expect(said.getByRole('link', { name: 'Copiapoa' })).toHaveAttribute('href', '/genus/copiapoa');
  await page.goto('/search?q=copiapoa');
  await expect(page.locator('#search-hits li').first()).toBeVisible();
  await expect(said).toHaveCount(0);
});

test('r439b the search box says it over the rows', async ({ page }) => {
  await page.goto('/search');
  await ready(page);
  const box = page.locator('#search-again').first();
  await box.fill('echinocactus');
  await expect(page.locator('#search-again-note')).toHaveText('These plants have older names in Echinocactus; Kew places them in Copiapoa.');
});
