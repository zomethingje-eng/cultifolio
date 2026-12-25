/**
 * r402b (round 402; Design's reply 21, the reviewer's reply 105): the line above "Plants you already have" agrees with the box.
 *
 * A corrected sheet with a plant that differs and a number another plant holds: the line says each kind apart, says nothing of
 * "skipped", and stands above the box, which names the other plant. "Add them anyway" still acts on both lines, and the line
 * then says them as it did before. The update pressed, the line says that nothing the sheet gives differs.
 *
 * On 4bdf79f7, read from its code and not run there: fails ("2 lines look already imported … skipped").
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

async function sheet(page: Page, text: string) {
  await page.goto('/plants/import'); await ready(page);
  await page.click('#imp-mode-csv');
  await page.locator('#imp-file').setInputFiles({ name: 'plants.csv', mimeType: 'text/csv', buffer: Buffer.from('Number,Name,Space,Pot,Notes\n' + text) });
  await page.click('#imp-check');
  await expect(page.locator('#imp-review-h')).toBeFocused({ timeout: 30_000 });
  await expect(page.locator('#imp-summary')).not.toContainText('still checking', { timeout: 15_000 }); // round 403: no Add bar where nothing is new
}

test('r402b: the line above the box says what the box does @phone', async ({ page }, info) => {
  test.setTimeout(120_000);
  if (info.project.name.includes('phone')) await page.setViewportSize({ width: 390, height: 844 });
  await sheet(page, 'A1,Copiapoa cinerea,Bench 1,9 cm,two heads\nA2,Copiapoa humilis,,,\n');
  await expect(page.locator('#imp-add')).toHaveAttribute('aria-disabled', 'false');
  await page.click('#imp-add');
  await expect(page.locator('#imp-done-h')).toBeFocused({ timeout: 30_000 });
  await sheet(page, 'A1,Copiapoa cinerea,Bench 1,11 cm,three heads\nA2,Welwitschia mirabilis,,,\nA4,Lithops lesliei,,,\n');
  const line = page.locator('#imp-already'), box = page.locator('#imp-update');
  await expect(line).toHaveText('One line is for a plant you already have, so it is not added again. What differs is below. One line gives a number that another plant here holds, so it is not added. The box says which. Add them anyway, under new numbers');
  await expect(box.locator('#imp-update-not')).toContainText('names another plant: the sheet says Welwitschia mirabilis, your plant is Copiapoa humilis');
  const [a, b] = [await line.boundingBox(), await box.boundingBox()];
  expect(a!.y + a!.height).toBeLessThanOrEqual(b!.y);
  if (process.env.R402_SHOT) await page.screenshot({ path: `${process.env.R402_SHOT}-${info.project.name}.png` });
  await box.locator('#imp-update-go').click();
  await expect(page.locator('#imp-updated')).toBeVisible();
  await expect(line).toContainText('One line is for a plant you already have, so it is not added again. Nothing the sheet gives differs. One line gives a number');
  await page.click('#imp-keep-already');
  await expect(line).toContainText('2 lines look already imported');
  await expect(page.locator('#imp-add')).toHaveText('Add 3 plants');
});
