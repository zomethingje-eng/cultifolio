/**
 * Round 200 (docs/REVIEW-ROUND-200.md; the review hand-off's round 77, step one). Proves, as served on the test corpus,
 * whose index (fixtures/dossiers/index.json, of before round 87) holds no record low, rain a year or season:
 *
 * 1. The rail names the three habitat filters and says of each that this build of the index does not hold it, with no
 *    tick and no count (rule 2: not held is said, never shown as 0).
 * 2. An address that asks for them keeps its spelling, and the view is the whole one: the title and the pills claim no
 *    filter that was not applied; the list says "not in this index" in the rain and season columns.
 *
 * The filtering itself, the counts beside each choice and the species a filter cannot place are proved on a table that
 * holds the figures (tests/unit/r200a-habitat-filters.test.ts).
 *
 * On dc33561: 1 FAILED (no #bv-filter-cold); 2 FAILED (the address moved: cold=, rain= and season= were not read).
 */
import { test, expect, type Page } from '@playwright/test';

test.use({ locale: 'en-GB' });
async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

test('r200b 1: the three habitat filters, said as not held by this index @phone', async ({ page }) => {
  await page.goto('/browse'); await ready(page);
  for (const [key, head] of [['cold', "Habitat's record low"], ['rain', "Habitat's rain a year"], ['season', "Habitat's season"]]) {
    const box = page.locator(`#bv-filter-${key}`);
    await expect(box.locator('h3')).toHaveText(head); // round 202: under the rail's Habitat head
    await expect(box).toContainText('Not in this build of the index. Each species page gives its own.' /* round 268: two sentences */);
    await expect(box.locator('input')).toHaveCount(0);
  }
});

test('r200b 2: an address asking for them keeps its spelling, and nothing claims a filter not applied', async ({ page }) => {
  await page.goto('/browse?view=list'); await ready(page);
  const whole = (await page.locator('.count').first().innerText()).trim();
  await page.goto('/browse?cold=m20&rain=r100&season=wet-winters&view=list'); await ready(page);
  await expect(page).toHaveURL(/\/browse\?cold=m20&rain=r100&season=wet-winters&view=list$/);
  await expect(page.locator('.count').first()).toHaveText(whole);
  await expect(page.locator('h1').first()).not.toContainText("habitat's");
  await expect(page.locator('.pills')).toHaveCount(0); // no filter applied, so no pill
  await expect(page.locator('main')).not.toContainText(/hardy/i);
  await expect(page.locator('table.list td[data-label="Rain a year"]').first()).toHaveText('not in this index');
  await expect(page.locator('table.list td[data-label="Season"]').first()).toHaveText('not in this index');
});
