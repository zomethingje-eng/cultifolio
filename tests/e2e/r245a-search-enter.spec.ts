/**
 * r245a: the search list's Enter badge only where there is an Enter key to press (round 245; the second review's WebKit
 * and Firefox pass, 2). A phone (no hover, a coarse pointer) draws no badge on the row Enter would open; a desktop does.
 *
 * On 3d019d84: the phone test FAILED (the badge drawn on the first row); the desktop test passed then and passes now.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';

const box = (p: Page) => p.locator('main .frontsearch input');
const firstRow = (p: Page) => p.locator('main .frontsearch [role=option]').first();

async function typed(page: Page) {
  await page.goto('/'); await ready(page);
  await box(page).fill('copiapoa');
  await expect(firstRow(page)).toBeVisible();
  await expect(firstRow(page).locator('.enter')).toHaveCount(1); // drawn in the markup either way; shown or not by the device
}

test('r245a 1: on a phone the first row has no Enter badge @phone', async ({ page }) => {
  test.skip(!(await page.evaluate(() => matchMedia('(hover: none) and (pointer: coarse)').matches)), 'a device with hover or a fine pointer has an Enter key');
  await typed(page);
  await expect(firstRow(page).locator('.enter')).toBeHidden();
});

test('r245a 2: with a mouse the first row says Enter', async ({ page }) => {
  test.skip(await page.evaluate(() => matchMedia('(hover: none) and (pointer: coarse)').matches), 'a phone has no Enter key');
  await typed(page);
  await expect(firstRow(page).locator('.enter')).toBeVisible();
});
