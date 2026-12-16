/**
 * Round 135 (the owner's request of 28 November 2026; docs/REVIEW-ROUND-135.md): a grower with plants has the same front
 * page as a visitor at the bare address, the pitch and the one large search, with a line to their own species; their
 * species view is its own address, `/?view=mine`.
 *
 * On 8001dbe: FAILED (a grower's `/` drew "Species", the plants' search and the tiles of what they grow).
 */
import { test, expect } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

test('r135b 1: a grower\'s bare address is the front page, with a line to their species, which is its own address @phone', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, Object.entries({ acc: '2026-0001', taxonName: 'Copiapoa cinerea', taxonKey: 5384013, status: 'growing', nameKind: 'species' }).map(([f, v]) => ['accession', 'p1', f, v] as Row), Date.now() - 86_400_000, 'r135bbbbbbbbb001');
  await page.goto('/'); await ready(page);
  await expect(page.locator('#front-h')).toHaveText('Where each plant grows wild. How others grow it. A record of your own.'); // round 271 (UX-5 part 3, item 2)
  await expect(page.getByRole('heading', { name: 'Species', exact: true })).toHaveCount(0);
  const mine = page.locator('#front-mine');
  await expect(mine).toContainText('1 you grow');
  await mine.getByRole('link', { name: 'Your species' }).click();
  await expect(page).toHaveURL(/\/\?view=mine$/);
  await expect(page.locator('h1')).toHaveText('Species');
});
