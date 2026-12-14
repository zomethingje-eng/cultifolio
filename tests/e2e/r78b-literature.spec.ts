/**
 * Round seventy-eight, agent B: a species page's literature and summary under the build's new sources.
 *
 *   - A page built since literature was set aside (the fixture Copiapoa humilis carries the record the builder now
 *     writes) says "Not checked." under Papers, with why in one sentence, and never reads as having no papers. FAILED on
 *     r78base: the page said "Not asked. OpenAlex was not asked when this page was built."
 *   - A dossier built before keeps what it holds until it is built again: Welwitschia's paper is listed (guard).
 *   - The summary is quoted and credited as before, with its licence and the article's address (guard: the batched
 *     source writes the same fields).
 */
import { allOpen } from './helpers/folds';
import { test, expect, type Page } from '@playwright/test';

test.use({ serviceWorkers: 'block' });
// Round 265: this test reads the long page; every section starts open (helpers/folds.ts).
test.beforeEach(async ({ context }) => allOpen(context));
async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

// Round eighty-two (the independent review's 23): no Papers section or tab while papers are not asked; the record of
// sources says it (r82u-pages.spec.ts 2). On r78base the page said "Not asked. OpenAlex was not asked when this page was built."
test('r78b: a page built now has no Papers section, and its record says the papers are not checked, and why @phone', async ({ page }) => {
  await page.goto('/species/copiapoa-humilis');
  await ready(page);
  await expect(page.locator('#s-research')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText('OpenAlex was not asked');
  await expect(page.locator('a[href="#s-research"]')).toHaveCount(0);
  // The record says it, beside "not asked", never "nothing to report".
  await page.locator('details.prov summary').click();
  const row = page.locator('details.prov .row', { hasText: 'OpenAlex papers' });
  await expect(row).toContainText('not asked');
  // Round eighty-five (E; outside review A9f): no promise of a later fill, in a page built before (these words) or after.
  await expect(row).toContainText('the reference does not ask OpenAlex for papers');
  await expect(row).not.toContainText('nothing to report');
});

test('r78b: a page built before keeps its papers, and its summary is quoted and credited as before @phone', async ({ page }) => {
  await page.goto('/species/welwitschia-mirabilis');
  await ready(page);
  await expect(page.locator('#s-research')).toHaveText('Papers naming this species');
  await expect(page.locator('.paper a').first()).toHaveText('The biology of Welwitschia mirabilis (fixture)');
  await expect(page.locator('main')).not.toContainText('Papers are not yet asked');
  await expect(page.locator('#s-summary')).toHaveText('What it is'); // round 106: the summary's heading ("Summary" until then)
  const credit = page.locator('#summary-source'); // round 157: under the quotation in "What it is"'s left column
  await expect(credit).toContainText('Quoted from');
  // The quoted article's link among the credit's (round eighty-five, E: the licence and the route are linked too).
  await expect(credit.getByRole('link', { name: /^Wikipedia, / })).toHaveAttribute('href', 'https://en.wikipedia.org/wiki/Welwitschia');
  await expect(credit).toContainText('CC BY-SA 4.0');
});

test('r78b: a cultivated photograph is marked as grown in cultivation, as the page words it (guard) @phone', async ({ page }) => {
  // The cultivated set's rule changed in round seventy-eight (observations marked captive whose identifications agree);
  // the page shows them as it showed the set before: a "cultivated" mark on the thumbnail, "in cultivation" in its credit.
  await page.goto('/species/welwitschia-mirabilis');
  await ready(page);
  const all = page.locator('#photos-all'); // round 136: a button of its own under the grid
  if (await all.count()) await all.click();
  // Round 159: each photograph carries its tag, wild or cultivated; the cultivated one is found by its own.
  const cult = page.locator('[data-fold="s-photos"] .grid a.ph', { has: page.locator('.tag', { hasText: /^cultivated$/ }) }).first();
  await expect(cult.locator('.tag')).toHaveText('cultivated');
  await expect(cult).toHaveAttribute('title', /· in cultivation$/);
  // Round 219: the name starts with what the tile shows, the tag and the credit (axe label-content-name-mismatch).
  await expect(cult).toHaveAttribute('aria-label', /^cultivated, .+: .+, in cultivation, photograph \d+ of \d+$/);
});
