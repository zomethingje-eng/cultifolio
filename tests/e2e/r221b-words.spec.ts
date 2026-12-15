/**
 * Round 221 (docs/REVIEW-ROUND-221.md; the review hand-off's round 84, its words), in the browser. Proves:
 *
 * 1. One name for a batch (84.7): the top bar's + on Batches is "New batch", the empty state's link is "New batch", and
 *    the form's heading is "New batch: seed".
 * 2. One name for the list (84.20): a species page's button is "Add to wanted", then "On your wanted list ✓"; on My
 *    plants the way to add the plant is "I have it now".
 * 3. The tracker's words (84.18): a space's "Stock check"; a greenhouse not heated is "under glass, follows the
 *    weather", never "outdoors"; How Today decides is a list of rules.
 *
 * On 93e0645 (in a worktree made for it, Chromium, no retry): FAILED (see the record: each test's first failing line).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready, addPlant } from './helpers/smoke';
import { waitAdded } from './helpers/added';

test.use({ serviceWorkers: 'block' });
test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => { try { localStorage.setItem('cultifolio.persistAfterFirst', '1'); sessionStorage.setItem('cultifolio.backupNudgeHidden', '1'); } catch { /* fine */ } });
});

async function own(page: Page) {
  await page.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013');
  await ready(page);
  await expect(page.getByRole('button', { name: /^Add/ })).toBeEnabled();
  await addPlant(page);
  await waitAdded(page);
}

test('r221b 1: a batch is "New batch" in the top bar, the empty state and the form', async ({ page }) => {
  await own(page);
  await page.goto('/propagation');
  await ready(page);
  await expect(page.locator('#topbar a.addbtn')).toHaveAccessibleName(/New batch/);
  await expect(page.locator('.emptybox a')).toHaveText('New batch');
  await page.goto('/propagation/new');
  await ready(page);
  await expect(page.locator('h1')).toHaveText('New batch: seed');
});

test('r221b 2: "Add to wanted", then "On your wanted list ✓"; on My plants, "I have it now"', async ({ page }) => {
  await own(page);
  await page.goto('/species/welwitschia-mirabilis');
  await ready(page);
  await page.getByRole('button', { name: 'Add to wanted', exact: true }).click();
  await expect(page.getByRole('button', { name: 'On your wanted list ✓' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'See the list ›' })).toHaveAttribute('href', '/plants#wanted');
  await page.goto('/plants');
  await ready(page);
  const wanted = page.locator('#wanted');
  await expect(wanted).toContainText('Species you want and do not grow yet.');
  await expect(wanted.getByRole('link', { name: 'I have it now' })).toHaveAttribute('href', /\/plants\/new\?species=Welwitschia%20mirabilis/);
  await expect(wanted).not.toContainText('Got it');
});

test('r221b 3: a space\'s Stock check, a greenhouse under glass, and How Today decides as a list of rules', async ({ page }) => {
  await own(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  const rows: Row[] = [
    ['location', 'gh', 'name', 'Greenhouse'], ['location', 'gh', 'type', 'greenhouse'], ['location', 'gh', 'indoor', false],
    ...Object.entries({ acc: '2026-0901', taxonName: 'Refusia testii', status: 'growing', nameKind: 'species', locationId: 'gh', waterDays: 7 }).map(([f, v]) => ['accession', 'p901', f, v] as Row)
  ];
  await inject(page, rows, Date.now() - 20 * 86_400_000, 'r221bbbbbbbbb001');
  await page.goto('/places/gh');
  await ready(page);
  await expect(page.locator('.vern')).toContainText('under glass, follows the weather');
  await expect(page.locator('.vern')).not.toContainText('outdoors');
  await expect(page.locator('#audit-start')).toContainText('Stock check');
  await expect(page.locator('#audit-start')).toContainText('never checked');
  await page.goto('/today');
  await ready(page);
  const how = page.locator('#how-today');
  await how.locator('summary').click();
  await expect(how.locator('ul.rules > li')).toHaveCount(7);
  await expect(how.locator('ul.rules > li b').first()).toHaveText('Watering rhythm you set:') /* round 268's words */;
  await expect(how).toContainText('missed at a stock check');
  await expect(how).not.toContainText(/audit|species sheet/);
});
