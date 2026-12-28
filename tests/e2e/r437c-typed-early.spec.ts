/**
 * Round 437 (the reviewer's reply 138): words typed before the page's scripts are ready are searched. On the front page they stood in
 * the box and nothing was asked until the next key (3 of 8 tries). The scripts are held back here until the words are in the box.
 *
 * 1. The front page's box, on a desktop and a phone: the rows come with no further key, and Enter opens the first.
 * 2. The box of the results page, the report's box on Growers, Compare's, Regions' and the species list's: the same.
 * 3. Left before the scripts came, the box asks nothing and opens nothing over the page; back in it, the rows come.
 *
 * On 6167a638: 1, 2 (the results page's and Growers') and 3's last line FAILED; Compare, Regions and the species list are guards.
 */
import { test, expect, type Locator, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

/** Opens a page with its scripts held; `go` lets them run. */
async function held(page: Page, path: string): Promise<() => void> {
  let go = () => {};
  const until = new Promise<void>((r) => (go = r));
  await page.route(/\/_app\/immutable\/.*\.js(\?.*)?$/, async (r) => { await until; await r.continue(); });
  await page.goto(path, { waitUntil: 'commit' }); // before the start, on purpose
  return go;
}

/**
 * The words in the box before the scripts run. Typed before Firefox has read the whole page they can be lost (1 try in 24 on this PC:
 * the `input` event came before DOMContentLoaded and the box still held its old word), which is not what is asked here.
 */
const typed = (box: Locator, word: string) => expect(async () => { await box.fill(word); await expect(box).toHaveValue(word, { timeout: 500 }); }).toPass({ timeout: 10_000 });

test('r437c 1: typed on the front page before its scripts @phone', async ({ page }) => {
  const go = await held(page, '/');
  const box = page.locator('.frontsearch input');
  await typed(box, 'copiapoa');
  expect(await page.locator('html[data-ready]').count()).toBe(0); // (guard) nothing has run yet
  go();
  await ready(page);
  await expect(page.locator('.frontsearch [role=option]').first()).toContainText('Copiapoa');
  await expect(box).toHaveValue('copiapoa');
  await box.press('Enter');
  await expect(page).toHaveURL(/copiapoa/);
});

for (const [name, path, sel, word, rows] of [
  ['the results page', '/search?q=oak', '#search-again', 'aloe', '#search-again-list [role=option]'],
  ['Compare', '/compare', '#cmp-q', 'copiapoa', '.found li'],
  ['Regions', '/region', '#where-q', 'ohio', '#where-rows li'],
  ['the species list', '/?by=genus', '#search', 'copiapoa', 'main a[href*="opiapoa"]']
] as const) test(`r437c 2: typed on ${name} before its scripts`, async ({ page }) => {
  const go = await held(page, path);
  const box = page.locator(sel);
  await typed(box, word);
  go();
  await ready(page);
  await expect(page.locator(rows).first()).toBeVisible();
  await expect(box).toHaveValue(word);
});

test('r437c 2b: typed in the report\'s box on Growers before its scripts', async ({ page }) => {
  const go = await held(page, '/growers');
  const box = page.locator('#growers-species');
  if (!(await box.isVisible())) for (const id of ['growers-pick', 'growers-frommem']) { const s = page.locator(`details#${id}:not([open]) > summary`); if (await s.count()) await s.click(); }
  await typed(box, 'copiapoa');
  go();
  await ready(page);
  await expect(page.locator('#growers-species-list a').first()).toBeVisible();
});

test('r437c 3: typed and left', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (q) => { if (q.url().includes('/api/search')) asked.push(q.url()); });
  const go = await held(page, '/');
  const box = page.locator('.frontsearch input');
  await typed(box, 'copiapoa');
  await box.evaluate((e) => (e as HTMLElement).blur());
  go();
  await ready(page);
  await expect(page.locator('.frontsearch .list')).toBeHidden();
  await box.click();
  await expect(page.locator('.frontsearch [role=option]').first()).toContainText('Copiapoa');
  expect(asked).toHaveLength(1); // one question, on coming back; one asked as the box came alive would make two
});
