/**
 * r392b: a sheet brought in through the import page is what the sheet says (round 392; the outside reviews of 24
 * December 2026). Each test pastes a sheet, adds it, and reads each
 * plant's own page.
 *
 * On b98431b2: 1 FAILED (both plants with an empty pot, collector and clone had the first plant's); 2 FAILED (the import
 * stopped at line 3, saying "1 plant added", with four records stored).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { openDisclosure } from './helpers/disclosure';

test.use({ serviceWorkers: 'block' });

async function bring(page: Page, sheet: string, button: string) {
  await page.goto('/plants/import'); await ready(page);
  await page.click('#imp-mode-csv');
  await openDisclosure(page, '#imp-csv-paste-box');
  await page.fill('#imp-csv-text', sheet);
  await page.click('#imp-csv-read');
  await page.click('#imp-check');
  await expect(page.locator('#imp-review-h')).toBeFocused({ timeout: 30_000 });
  await expect(page.locator('#imp-add')).toHaveText(button);
  await page.click('#imp-add');
  await expect(page.locator('#imp-done-h')).toBeFocused({ timeout: 30_000 });
}
/** Opens a plant from the list and waits for its record: the pot's line and where it came from, drawn once it is read. */
async function openPlant(page: Page, name: string) {
  await page.goto(`/plants?q=${encodeURIComponent(name)}`); await ready(page);
  await expect(page.locator('.accrow')).toHaveCount(1);
  await page.locator('a.accrow').click();
  await expect(page.locator('h1')).toContainText(name);
  await expect(page.locator('#medium-state')).toBeVisible();
  await expect(page.locator('#provenance')).toBeVisible();
}

test('r392b 1: an empty pot, collector or clone stays empty', async ({ page }) => {
  test.setTimeout(90_000);
  await bring(page, 'species,pot,collector,clone\nCopiapoa cinerea,10 cm,J. Example,Clone A\nWelwitschia mirabilis,,,\nCopiapoa humilis,,,\n', 'Add 3 plants');
  // toContainText reads what stands under a closed fold too, where the collector is.
  await openPlant(page, 'Copiapoa cinerea');
  await expect(page.locator('#provenance')).toContainText('J. Example');
  await expect(page.locator('#medium-state')).toHaveText('pot 10 cm');
  for (const n of ['Welwitschia mirabilis', 'Copiapoa humilis']) {
    await openPlant(page, n);
    await expect(page.locator('#medium-state')).toHaveText('not recorded');
    await expect(page.locator('main')).not.toContainText('J. Example');
    await expect(page.locator('main')).not.toContainText('Clone A');
  }
});

test('r392b 2: a sheet with an earlier holder is added whole, each plant once', async ({ page }) => {
  test.setTimeout(90_000);
  await bring(page, 'species,ex,notes\nCopiapoa cinerea,,one\nWelwitschia mirabilis,Old Collection,two\nCopiapoa humilis,,three\n', 'Add 3 plants');
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('.accrow')).toHaveCount(3);
  await openPlant(page, 'Welwitschia mirabilis');
  await expect(page.locator('main')).toContainText('Old Collection');
});
