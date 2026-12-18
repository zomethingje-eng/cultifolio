/**
 * Round 200 (docs/REVIEW-ROUND-200.md; the review hand-off's round 77, step one). Proves, as served on the test corpus.
 * Round 319: the corpus's index is the builder's own (scripts/dev/r319-fixture-index.ts) and holds the record low, the
 * rain a year and the season of the two Copiapoas, so the tests moved from "not held" to held. The words for an index
 * without them, as these tests held them before, are held mounted in Chromium (tests/unit/r200c-not-held-mounted.test.ts).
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

test('r200b 1: the three habitat filters, held by this index, with their ticks @phone', async ({ page }) => {
  await page.goto('/browse'); await ready(page);
  for (const [key, head] of [['cold', "Habitat's record low"], ['rain', "Habitat's rain a year"], ['season', "Habitat's season"]]) {
    const box = page.locator(`#bv-filter-${key}`);
    await expect(box.locator('h3')).toHaveText(head); // round 202: under the rail's Habitat head
    await expect(box).not.toContainText('Not in this build of the index');
    expect(await box.locator('input').count()).toBeGreaterThan(1);
    await expect(box).toContainText('3 species have no'); // the three with no habitat figures are said, never counted as 0 (rule 2)
  }
});

test('r200b 2: an address asking for them keeps its spelling and narrows the view to the species they hold', async ({ page }) => {
  await page.goto('/browse?cold=p5&rain=r100&season=little-rain&view=list'); await ready(page);
  await expect(page).toHaveURL(/\/browse\?cold=p5&rain=r100&season=little-rain&view=list$/);
  await expect(page.locator('.count').first()).toHaveText('2 species'); // the two Copiapoas: 4 °C, 72 mm, little rain
  expect(await page.locator('.pills').count()).toBeGreaterThan(0); // the filters applied, said
  await expect(page.locator('main')).not.toContainText(/hardy/i);
  await expect(page.locator('table.list td[data-label="Season"]').first()).toHaveText('Little rain');
  await expect(page.locator('table.list td[data-label="Rain a year"]').first()).not.toHaveText('not in this index');
});
