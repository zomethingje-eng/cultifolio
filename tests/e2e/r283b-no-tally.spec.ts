/**
 * Round 283 (docs/REVIEW-ROUND-283.md): a page the fill leaves without a tally (its climate read from cells, but its
 * records not read again offline) makes no ecoregion claim at all (the coordinator's rule 2 of 16 December): no line, no
 * facts row, never "none", nothing that reads as checked. Round 277's page draws nothing for a missing tally, and says
 * nothing in its place; /about/how says so, so a reader of the method knows a page may have none.
 *
 * The page is the fixture Copiapoa cinerea, whose climate is ok and read from cells, with no tally (r283a 6 holds the
 * fixture to that, so this test proves the case it names).
 *
 * On round-281 (44154b11): passed (277's page already drew nothing), and must keep passing; the /about/how sentence of 2
 * FAILED (not there).
 */
import { test, expect, type Page } from '@playwright/test';

async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

test('r283b 1: an ok climate with no tally: no ecoregion claim anywhere on the page', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  // The page has its climate: the case is an ok climate without a tally, not a page with no climate.
  await expect(page.locator('#s-habitat')).toBeAttached();
  await expect(page.locator('#ecoregions')).toHaveCount(0);
  await expect(page.locator('#eco-row')).toHaveCount(0);
  const main = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
  expect(main).not.toMatch(/ecoregion/i);
  expect(main).not.toMatch(/\bbiome/i);
  expect(main).not.toMatch(/RESOLVE/);
});

test('r283b 2: /about/how says a page may have none, and why', async ({ page }) => {
  await page.goto('/about/how');
  await ready(page);
  await expect(page.locator('#ecoregions')).toContainText('A page whose records were not read against the map says nothing of ecoregions: no line, no row, never "none".');
});
