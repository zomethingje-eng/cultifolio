/**
 * r177b: a collection is not lost quietly (round 177; the review hand-off's 70).
 *
 * 1. After a backup and three changes, My plants says what was added or changed since is on this device only (round 365; it
 *    counted the changes until then).
 * 2. "Saved" only when it is known: the stamp does not move when a download is started and "No, try again" is pressed.
 * 3. /backup in an iPhone's browser does not say "so they are safe".
 * 4. A label this device does not hold never says whose it is.
 * 5. Settings prints what the site stores of what the browser allows, and what the browser says of keeping it, under a line that opens
 *    (the words changed in round 380, the reviewer's reply 91: "has promised to keep your plants: yes" read as a guarantee).
 *
 * On ac7a199: My plants said "backup today" and nothing of changes; the download stamped the backup at once; the label
 * said "This label is from someone's collection"; Settings printed neither fact. 1, 2, 4 and 5 FAILED; 3 passed there
 * only because /backup's iPhone sentence was the general one ("so they are safe") and is asserted absent here.
 */
import { test, expect, devices, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });
const plant = (id: string, no: string, name: string): Row[] => Object.entries({ acc: no, taxonName: name, status: 'growing', nameKind: 'species' }).map(([f, v]) => ['accession', id, f, v] as Row);
async function open(page: Page) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, [...plant('k1', '2026-0001', 'Refusia testii')], Date.now() - 86_400_000, 'r177bbbbbbbbbb01');
}
async function download(page: Page) {
  await page.goto('/backup'); await ready(page);
  await expect(page.locator('#bk-export')).toBeEnabled();
  const dl = page.waitForEvent('download');
  await page.locator('#bk-export').click();
  await dl;
  await expect(page.locator('#bk-started')).toContainText('Download started');
  await expect(page.locator('#bk-saved-q')).toContainText('Did the file save?');
}

test('r177b 1: after a backup and three changes, My plants says what changed since is on this device only', async ({ page }) => {
  await open(page);
  await download(page);
  await page.locator('#bk-saved-yes').click();
  await expect(page.locator('#bk-since')).toContainText('. Nothing added or changed since.');
  await inject(page, [['accession', 'k1', 'note', 'one'], ['accession', 'k1', 'note', 'two'], ['accession', 'k1', 'note', 'three']], Date.now() + 2_000, 'r177bbbbbbbbbb02');
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('#backup-age').first()).toContainText(/Last backup \d{1,2} \w+\. What you added or changed since is on this device only\./);
});

test('r177b 2: the stamp does not move when a download is started and "No, try again" is pressed', async ({ page }) => {
  await open(page);
  await download(page);
  const again = page.waitForEvent('download');
  await page.locator('#bk-saved-no').click();
  await again;
  await page.goto('/backup'); await ready(page);
  await expect(page.locator('#bk-since')).toContainText('1 plant and its log are on this device only.');
  const last = await page.evaluate(async () => {
    const d = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('cultifolio'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const v = await new Promise<unknown>((res) => { const r = d.transaction('meta').objectStore('meta').get('lastBackup'); r.onsuccess = () => res(r.result); r.onerror = () => res('error'); });
    d.close();
    return v ?? null;
  });
  expect(last).toBeNull();
});

test.describe('r177b 3: an iPhone in the browser', () => {
  test.use({ userAgent: devices['iPhone 13'].userAgent, viewport: { width: 390, height: 844 } });
  test('/backup does not say "so they are safe", and says the Home Screen app keeps its own collection', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'standalone', { get: () => false, configurable: true })); // Apple's mobile WebKit, in the browser (r116b's way)
    await open(page);
    await page.goto('/backup'); await ready(page);
    await expect(page.locator('main')).not.toContainText('so they are safe');
    await expect(page.locator('.cult.warn')).toContainText('the Home Screen app is not cleared that way, and keeps a collection of its own'); // round 380's words
  });
});

test('r177b 4: a label this device does not hold never says whose it is', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await page.goto('/plants/rNOPE177#s=copiapoa-cinerea&n=Copiapoa%20cinerea'); await ready(page);
  const fl = page.locator('#foreign-label');
  await expect(fl).toContainText("This device's collection does not hold this plant");
  await expect(page.locator('main')).not.toContainText(/someone/i);
  await expect(page.locator('#foreign-not-here')).toBeVisible();
});

test('r177b 5: Settings prints the storage the site uses of what the browser allows, and what the browser says of keeping it', async ({ page }) => {
  await page.goto('/settings'); await ready(page);
  // Round 279: the lines as shown; each holds an unseen copy of its longest answer beside it, read by no one.
  await expect(page.locator('#storage-kept')).toBeHidden();
  await page.locator('#storage-says > summary').click();
  await expect(page.locator('#storage-kept')).toHaveText(/^This browser (says it will try not to clear this site's data|has not said it will try not to clear this site's data|does not say whether it will try not to clear this site's data)\.$/);
  await expect(page.locator('#storage-use')).toContainText(/This site is using about .+ of about .+ this browser allows|does not report how much storage/);
});
