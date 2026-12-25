/**
 * r396f: the import's "fields not found in this sheet" stays as the grower left it while the sheet is checked. The page drew the
 * fold's state again at every redraw, so the check's end shut it on a grower who had just opened it: the gate's r69p P5
 * passed only on its retry in Firefox on 25 December 2026, and one of 24 traced runs did the same ("open=false was true",
 * from the page's own redraw, 170 ms after the press).
 *
 * On a3546ca8: 1 FAILED (shut when the review was drawn).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test('r396f 1: the fold opened while the sheet is checked is open when the review is there; a sheet with no header opens it, and one with a header folds it @phone', async ({ page }) => {
  await page.goto('/plants/import'); await ready(page);
  await page.click('#imp-mode-csv');
  await page.locator('#imp-file').setInputFiles({ name: 'p.csv', mimeType: 'text/csv', buffer: Buffer.from('Name,Pot\nCopiapoa cinerea,9 cm\nCopiapoa humilis,\n') });
  const fold = page.locator('#imp-more-fields');
  await expect(fold).not.toHaveAttribute('open', '');
  // Pressed in the same moment as the check starts, so its end comes after.
  await page.evaluate(() => { (document.querySelector('#imp-check') as HTMLElement).click(); (document.querySelector('#imp-more-fields > summary') as HTMLElement).click(); });
  await expect(page.locator('#imp-review-h')).toBeFocused();
  await expect(page.locator('#imp-columns')).toBeVisible();
  await expect(fold).toHaveAttribute('open', '');
  const header = page.locator('#imp-sheet input[type=checkbox]');
  await header.uncheck();
  await expect(fold).toHaveAttribute('open', '');
  await header.check();
  await expect(fold).not.toHaveAttribute('open', '');
});
