/**
 * Round 380 (the reviewer's reply 91), in the browser: where a collection is saved, said as it is. Proves:
 *
 * 1. In a browser that granted persistent storage, Backup, Settings and My plants still say the plants are in this browser
 *    only and what erases them; "promised" is said nowhere; what the browser answered is under a line that opens, as the
 *    browser's own words.
 * 2. With sync on, Backup and Settings say "Saved in this browser and in your sync.", My plants says nothing, and the
 *    controls under Backup's notice stand where the longer sentence leaves them.
 *
 * On f5dfdb10: 1 FAILED ("This browser has promised to keep your plants: yes", and no notice on Backup or My plants); 2
 * FAILED (Backup said "Your plants live only in this browser." with sync on).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { inject, type Row } from './helpers/inject';
import { fromAddress } from './helpers/address';

test.use({ serviceWorkers: 'block' });
const LOCAL = "Saved in this browser only, unless you turn on sync. A private window, or clearing the site's data, erases it, and some browsers clear a site left unused. Keep a backup.";
const rows: Row[] = Object.entries({ acc: '2026-0001', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species' }).map(([f, v]) => ['accession', 'k1', f, v] as Row);
async function answers(page: Page, yes: boolean) {
  await page.addInitScript((y) => { StorageManager.prototype.persisted = () => Promise.resolve(y); StorageManager.prototype.persist = () => Promise.resolve(y); }, yes);
}
async function open(page: Page) { await page.goto('/plants'); await ready(page); await inject(page, rows, Date.now() - 86_400_000, 'r380ddddddddddd'); }

for (const yes of [true, false]) {
  test(`r380d 1: saved in this browser only, whether the browser answered ${yes ? 'yes' : 'no'} @phone`, async ({ page }) => {
    await answers(page, yes);
    await open(page);
    await page.goto('/plants'); await ready(page);
    await expect(page.locator('#storage-notice')).toContainText('Saved in this browser only.');
    await page.goto('/backup'); await ready(page);
    await expect(page.locator('#bk-where')).toBeVisible();
    await expect(page.locator('#bk-where')).toContainText(LOCAL);
    await expect(page.locator('main')).not.toContainText(/promised/);
    await expect(page.locator('#storage-kept')).toBeHidden();
    await page.locator('#storage-says > summary').click();
    await expect(page.locator('#storage-kept')).toHaveText(yes ? "This browser says it will try not to clear this site's data." : "This browser has not said it will try not to clear this site's data.");
    await page.goto('/settings'); await ready(page);
    await expect(page.locator('#storage-where .now')).toHaveText(LOCAL);
    await expect(page.locator('main')).not.toContainText(/promised/);
  });
}

test('r380d 2: with sync on, this browser and the sync, and nothing moves for the shorter words', async ({ page }) => {
  await fromAddress(page);
  await answers(page, false);
  await open(page);
  await page.goto('/backup'); await ready(page);
  await expect(page.locator('#bk-where')).toBeVisible();
  const before = (await page.locator('#bk-export').boundingBox())!.y;
  await page.goto('/sync'); await ready(page);
  await page.click('#sync-start');
  await page.fill('#key-typeback', (await page.locator('#vault-key').textContent())!.trim().slice(-5));
  await page.click('#sync-create');
  await expect(page.locator('.card', { hasText: 'Status' })).toContainText('Synced', { timeout: 20_000 });
  await page.goto('/backup'); await ready(page);
  await expect(page.locator('#bk-where > .body > span:not(.unseen)')).toHaveText('Saved in this browser and in your sync.');
  await expect(page.locator('#bk-where')).toBeVisible();
  expect((await page.locator('#bk-export').boundingBox())!.y).toBe(before);
  await page.goto('/settings'); await ready(page);
  await expect(page.locator('#storage-where .now')).toHaveText('Saved in this browser and in your sync.');
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('.rows > *')).toHaveCount(1);
  await expect(page.locator('#storage-notice')).toHaveCount(0);
});
