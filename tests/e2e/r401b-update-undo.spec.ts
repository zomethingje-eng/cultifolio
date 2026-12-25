/**
 * r401b (round 401; the reviewer's reply 104, Design's reply 20): a corrected sheet's update is undone from My plants, for a day.
 *
 * 1. The import's page left and My plants opened: the line is there with the list, nothing moves as it comes, Undo asks
 *    once, and the plant holds what it held; the line is gone and stays gone. In the box, the sentence that nothing
 *    changes until Update is pressed stands before the changes, and each button names its own count under what it acts on.
 * 2. "Keep, and stop offering" keeps the update, and a day later the line is not drawn and nothing of it is left behind.
 *
 * On ccff912b, read from its code and not run there: both fail (the Undo ended when the import's page was left).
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
async function updatedOnce(page: Page) {
  await sheet(page, 'A1,Copiapoa cinerea,Bench 1,9 cm,two heads\n');
  await expect(page.locator('#imp-add')).toHaveAttribute('aria-disabled', 'false');
  await page.click('#imp-add');
  await expect(page.locator('#imp-done-h')).toBeFocused({ timeout: 30_000 });
  await sheet(page, 'A1,Copiapoa cinerea,Bench 1,11 cm,three heads\nA2,Copiapoa humilis,,,\nA3,Copiapoa humilis,,,\nA4,Welwitschia mirabilis,,,\n');
}
const pot = async (page: Page, words: RegExp) => {
  await page.goto('/plants?q=A1'); await ready(page);
  await page.locator('a.accrow').first().click();
  await expect(page.locator('#medium-state')).toHaveText(words);
};

test('r401b 1: an update is undone from My plants after the import is left @phone', async ({ page }, info) => {
  test.setTimeout(120_000);
  if (info.project.name.includes('phone')) await page.setViewportSize({ width: 390, height: 844 });
  await updatedOnce(page);
  const box = page.getByRole('region', { name: 'Plants you already have' });
  await expect(box.locator('#imp-update-sum')).toHaveText('1 plant you have differs from this sheet, matched by your collection number. Nothing changes on it until you press Update. The new plants below are added separately.');
  await expect(box.locator('#imp-update-go')).toHaveText('Update 1 plant');
  await expect(page.locator('#imp-add')).toHaveText('Add 3 plants');
  // Each under what it acts on: Update inside the box, Add after the new plants' lines (it stays in sight as they scroll).
  expect(await page.evaluate(() => { const at = (q: string) => document.querySelector(q)!, after = (a: string, b: string) => !!(at(a).compareDocumentPosition(at(b)) & Node.DOCUMENT_POSITION_FOLLOWING); return after('#imp-update-list', '#imp-update-go') && after('#imp-update-go', 'ol.rv') && after('ol.rv', '#imp-add'); })).toBe(true);
  if (process.env.R401_SHOT) await page.screenshot({ path: `${process.env.R401_SHOT}-${info.project.name}.png`, fullPage: true });
  await box.locator('#imp-update-go').click();
  await expect(page.locator('#imp-updated')).toContainText('Undo is on My plants too, for a day.');
  await pot(page, /11 cm/);

  await page.goto('/plants'); await ready(page);
  const line = page.locator('#updated-undo');
  await expect(line).toContainText('Updated 1 plant from a sheet today.');
  // Its line is drawn with the list, never after it.
  await page.addInitScript(() => {
    (window as unknown as { late: boolean }).late = false;
    new MutationObserver(() => { if (document.querySelector('.plantstools') && !document.querySelector('#updated-undo')) (window as unknown as { late: boolean }).late = true; }).observe(document, { childList: true, subtree: true });
  });
  await page.reload(); await ready(page);
  await expect(line).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { late: boolean }).late)).toBe(false);
  await line.getByRole('button', { name: 'Undo the update' }).click();
  await expect(page.locator('#updated-undo-yes')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#imported-undone')).toHaveText('The update was undone: 1 plant put back as it was.');
  await expect(line).toHaveCount(0);
  await expect(page.locator('#imported-undo')).toContainText('Imported 1 plant'); // the import's own is as it was
  await pot(page, /9 cm/);
  await expect(page.locator('main')).toContainText('two heads');
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('#imported-undo')).toBeVisible();
  await expect(line).toHaveCount(0);
});

test('r401b 2: kept, it is no longer offered; a day later neither is it, and nothing of it is left', async ({ page }) => {
  test.setTimeout(120_000);
  await updatedOnce(page);
  await page.click('#imp-update-go');
  await expect(page.locator('#imp-updated')).toContainText('1 plant updated');
  await page.goto('/plants'); await ready(page);
  const line = page.locator('#updated-undo');
  await expect(line).toBeVisible();
  // As a day later finds it: the mark a day and an hour old.
  await page.evaluate(() => { const m = JSON.parse(localStorage.getItem('cultifolio.lastUpdate')!); localStorage.setItem('cultifolio.lastUpdate', JSON.stringify({ ...m, at: new Date(Date.now() - 25 * 3600_000).toISOString() })); });
  await page.reload(); await ready(page);
  await expect(page.locator('a.accrow').first()).toBeVisible();
  await expect(line).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('cultifolio.lastUpdate'))).toBeNull();
  await sheet(page, 'A1,Copiapoa cinerea,Bench 1,12 cm,three heads\n');
  await page.click('#imp-update-go');
  await expect(page.locator('#imp-updated')).toContainText('1 plant updated');
  await page.goto('/plants'); await ready(page);
  // The page left before the update's code has come (round 407): the press holds all the same. On 9c0fe1ce the offer was
  // back, as once in GitHub's run of that commit, where the reload was quicker than the code.
  await page.route('**/_app/immutable/**', () => { /* never answered; dropped as the page goes */ });
  await line.getByRole('button', { name: 'Keep the update' }).click();
  await expect(line).toHaveCount(0);
  await page.unroute('**/_app/immutable/**');
  await page.reload(); await ready(page);
  await expect(page.locator('a.accrow').first()).toBeVisible();
  await expect(line).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('cultifolio.lastUpdate'))).toBeNull(); // and the old values went with it
  await pot(page, /12 cm/);
});
