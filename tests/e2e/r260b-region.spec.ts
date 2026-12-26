/**
 * r260b-region: round 260, the UX hand-off's 94.7, a region's page on a phone: the plants before the sources.
 *
 * 1. At 390 x 844 on a region's page the first species link is above 844 px, and the regions' sources paragraph ("Regions:
 *    TDWG's World Geographical Scheme…") is on the page after the last tile, whole (moved, not shortened: rule 1).
 * 2. A family's page treats its sources paragraph the same: after the last tile; "Most native to" stays in the head.
 * 3. A care group's page keeps its definition line in the head (it says what a group is and is not, before the plants).
 *
 * The fixture corpus has no Angola, so the region is the fixture's Namibia (the hand-off measured /region/angola live).
 * Not run on the old code. There the paragraph sat in the head, above the results (101 px at 390 px on Angola).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { REGIONS_CITED_PAGE } from '../../src/lib/browse/words';

test.use({ serviceWorkers: 'block' });

/** Where the paragraph sits against the last tile: after it in the page's order and below it on the screen. */
async function afterLastTile(page: Page, sel: string) {
  return page.evaluate((sel) => {
    const p = document.querySelector(sel)!;
    const tiles = [...document.querySelectorAll('.tiles a[href^="/species/"]')];
    const last = tiles[tiles.length - 1];
    if (!last) return { tiles: 0, after: false, below: false, inHead: !!p.closest('header') };
    return { tiles: tiles.length, after: !!(last.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING), below: p.getBoundingClientRect().top >= last.getBoundingClientRect().bottom, inHead: !!p.closest('header') };
  }, sel);
}

test('r260b-region 1: on a region\'s page the first plant is on the first screen, the sources after the last tile @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/region/namibia'); await ready(page);
  const first = page.locator('main a[href^="/species/"]').first();
  await expect(first).toBeVisible();
  const top = await first.evaluate((a) => a.getBoundingClientRect().top + scrollY);
  expect(top).toBeLessThan(844);
  const src = page.locator('#region-sources');
  await expect(src).toHaveCount(1);
  await expect(src).toContainText(REGIONS_CITED_PAGE);
  await expect(src).toContainText('Next door: regions whose outlines touch, read from those shapes');
  await expect(page.locator('header.ehead')).not.toContainText("World Geographical Scheme");
  const at = await afterLastTile(page, '#region-sources');
  expect(at.tiles).toBeGreaterThan(0);
  expect(at).toMatchObject({ after: true, below: true, inHead: false });
});

test('r260b-region 2: a family\'s sources after the last tile; "Most native to" stays in the head @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/family/testaceae'); await ready(page);
  const src = page.locator('#family-sources');
  await expect(src).toContainText('A species counts in every region it is native to. Native ranges: Kew\'s World Checklist of Vascular Plants');
  const at = await afterLastTile(page, '#family-sources');
  expect(at.tiles).toBeGreaterThan(0);
  expect(at).toMatchObject({ after: true, below: true, inHead: false });
  if (await page.locator('.near', { hasText: 'Most native to:' }).count()) await expect(page.locator('header.ehead .near', { hasText: 'Most native to:' })).toBeVisible();
});

test('r260b-region 3: a care group\'s definition line stays in its head', async ({ page }) => {
  await page.goto('/group'); await ready(page);
  const a = page.locator('main a[href^="/group/"]').first();
  test.skip(!(await a.count()), 'the fixture index holds no care groups');
  await a.click(); await ready(page);
  await expect(page.locator('header.ehead .src')).toContainText("The list is the site's reading of growers' practice, and the words are Kew's. Neither says what a plant needs.");
});
