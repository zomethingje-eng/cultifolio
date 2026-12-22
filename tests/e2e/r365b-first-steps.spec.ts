/**
 * r365b (rounds 365, 366 and 367; Design's hand-off of 22 December 2026, stages 4, 6 and 9). Proves:
 * 1. with one plant and no rhythm Today never says "All caught up"; the choice of a log without reminders holds and undoes;
 *    with a rhythm set and not passed it does say it. No line counts changes.
 * 2. a sentence naming a place lists places in the box and on the results page, and no species; an unknown place is said;
 * 3. a name nothing matches offers two ways on; a genus near it is headed "The nearest name";
 * 4. Growers with no report leads with what there is to read.
 * On f791e487: 1 FAILED ("All caught up" with no rhythm); 2 and 3 FAILED (one species; no ways); 4 FAILED (the form first).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });
const plant = (id: string, no: string, name: string): Row[] => Object.entries({ acc: no, taxonName: name, status: 'growing', nameKind: 'species', locationId: 'b1' }).map(([f, v]) => ['accession', id, f, v] as Row);
async function open(page: Page, rows: Row[], ago: number) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, [['location', 'b1', 'name', 'Windowsill'], ...rows], Date.now() - ago, 'r365bbbbbbbbbb01');
}

test('r365b 1: no rhythm set is said as that; a log without reminders holds and undoes; a rhythm brings "All caught up"', async ({ page }) => {
  await open(page, plant('p1', '2026-0001', 'Refusia testii'), 3_600_000);
  await page.goto('/today'); await ready(page);
  const main = page.locator('main');
  await expect(page.locator('#today-no-rhythm')).toContainText('Your 1 plant has no watering check yet.');
  await expect(page.locator('#rhythm-set')).toHaveText('Set a rhythm for Windowsill');
  await expect(page.locator('#rhythm-set')).toHaveAttribute('href', '/places/b1?edit=1');
  await expect(main).not.toContainText('All caught up');
  await expect(main).not.toContainText('Nothing to look at');
  await expect(main).not.toContainText(/\d+ changes?\b/);
  await expect(main).not.toContainText('on this device only'); // one plant, an hour old: the first backup's line waits
  await page.locator('#rhythm-none').click();
  await expect(page.locator('#today-log-only')).toContainText('You keep a log without watering reminders.');
  await page.goto('/today'); await ready(page);
  await expect(page.locator('#today-log-only')).toBeVisible();
  await expect(page.locator('#today-no-rhythm')).toHaveCount(0);
  await inject(page, [['location', 'b1', 'waterDays', 21]], Date.now(), 'r365bbbbbbbbbb02');
  await page.goto('/today'); await ready(page);
  await expect(page.locator('#nothing')).toContainText('All caught up.');
  await expect(page.locator('#today-log-only')).toHaveCount(0);
});

test('r365b 2: a sentence naming a place lists places and no species', async ({ page }) => {
  await page.goto('/search?q=plants%20native%20to%20chile'); await ready(page);
  await expect(page.locator('#search-browse-h')).toHaveText('Places');
  await expect(page.locator('.search-page .rows li').first()).toContainText(/Plants native to Chile\s*[\d,]+ native species in this reference/);
  await expect(page.locator('#search-hits, #search-said, #search-none')).toHaveCount(0);
  expect(await page.locator('.search-page .rows a[href^="/species/"]').count()).toBe(0);
  await page.goto('/search?q=plants%20native%20to%20narnia'); await ready(page);
  await expect(page.locator('#search-no-place')).toContainText('No country or region here is called “narnia”');
  expect(await page.locator('.search-page a[href^="/species/"]').count()).toBe(0);
  const box = page.locator('#search-again');
  await box.fill('plants native to chile');
  await expect(page.locator('#search-again-list .gh').first()).toHaveText('Places');
  await box.press('Enter');
  await expect(page).toHaveURL(/\/region\/chile|\/browse\?/);
});

test('r365b 3: nothing matches: two ways on; a near genus is the nearest name', async ({ page }) => {
  await page.goto('/search?q=zzyzx%20plant'); await ready(page);
  await expect(page.locator('#search-none')).toContainText('No name in the reference matches “zzyzx plant”.');
  await expect(page.locator('#search-ways a')).toHaveText(['Add “zzyzx plant” to my plants anyway', 'Browse plants by place']);
  await page.locator('#search-again').fill('zzyzx plant');
  await expect(page.locator('#search-again-all')).toContainText('Search for “zzyzx plant”'); // not "Every species matching", where none does
  await expect(page.locator('#search-again-add')).toHaveAttribute('href', '/plants/new?species=zzyzx%20plant');
  await expect(page.locator('#search-again-regions')).toHaveAttribute('href', '/region');
  await page.goto('/search?q=copiopoa'); await ready(page);
  await expect(page.locator('#search-browse-h')).toHaveText('The nearest name');
});

test('r365b 4: Growers with no report leads with what there is to read', async ({ page }) => {
  await page.goto('/growers'); await ready(page);
  const n = await page.locator('#growers-opening').count();
  test.skip(!n && (await page.locator('#growers-latest').count()) > 0, 'another test has posted a report on this server');
  await expect(page.locator('#opening-h')).toHaveText('Reports are just opening. None published yet.');
  const top = async (s: string) => (await page.locator(s).boundingBox())!.y;
  expect(await top('#growers-opening')).toBeLessThan(await top('#growers-write'));
  await expect(page.locator('#growers-first-read')).toHaveText("A grower's first report is read by the editor before it appears.");
  await page.goto('/guides'); await ready(page);
  const none = page.locator('#guides-none');
  if (await none.count()) { await expect(none).toContainText("A grower's first report is read by the editor before it appears."); await expect(none).not.toContainText('needs no editor'); }
});
