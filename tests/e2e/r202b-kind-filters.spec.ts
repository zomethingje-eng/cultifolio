/**
 * Round 202 (docs/REVIEW-ROUND-202.md; the review hand-off's round 77, step one, the rest). Proves, as served on the test
 * corpus. Round 319: the corpus's index is the builder's own (scripts/dev/r319-fixture-index.ts) and holds the coldest
 * month's night, Copiapoa cinerea's care group (arid) and two life forms, so the tests moved from "not held" to held.
 * The words for an index without them, as these tests held them before, are held mounted in Chromium
 * (tests/unit/r202c-not-held-mounted.test.ts).
 *
 * 1. The rail draws Habitat and Kind of plant first, before Native to, as mock 11 has them; the coldest month's night,
 *    the care group and Kew's life form are each said as not held by this index, with no tick (rule 2).
 * 2. The care groups' pages answer: /group lists the eight groups and says this index counts none; a group's page says
 *    so and lists no species (never the whole reference as the group); a name that is no group is a 404.
 * 3. An address asking for the three keeps its spelling and claims no filter it did not apply.
 *
 * The filters at work, their counts, the night beside Lithops' missing record low, the jumps, the search's group row and
 * the CSV's columns are proved on an index that holds them (tests/unit/r202a-kind-filters.test.ts).
 *
 * On 1242ad0: 1 FAILED (the habitat filters were after Show only, and there was no Kind of plant); 2 FAILED (/group was a
 * 404); 3 FAILED (night=, group= and life= were not read, and the address moved).
 */
import { test, expect, type Page } from '@playwright/test';

test.use({ locale: 'en-GB' });
async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

test('r202b 1: Habitat and Kind of plant first in the rail, the new three held, with their ticks @phone', async ({ page }) => {
  await page.goto('/browse'); await ready(page);
  const heads = await page.locator('#bv-rail h2').allInnerTexts();
  expect(heads.slice(0, 3).map((h) => h.trim().toLowerCase())).toEqual(['habitat', 'kind of plant', 'native to']);
  for (const [key, head] of [['night', "Habitat's coldest month, mean night"], ['group', 'Plant group'], ['life', "Kew's life form"]]) {
    const box = page.locator(`#bv-filter-${key}`);
    await expect(box.locator('h3')).toHaveText(head);
    await expect(box).not.toContainText('Not in this build of the index');
    expect(await box.locator('input').count()).toBeGreaterThan(0);
  }
  await expect(page.locator('.sort')).toContainText("coldest month's nights, coldest first");
});

test('r202b 2: the care groups\' pages', async ({ page, request }) => {
  await page.goto('/group'); await ready(page);
  await expect(page.locator('h1')).toHaveText('Plant groups');
  await expect(page.locator('#groups-not-held')).toHaveCount(0);
  await expect(page.locator('p.lead').last()).toHaveText('8 groups; 4 of the 5 species are in none.');
  await expect(page.locator('table.fl tbody tr')).toHaveCount(8);
  await expect(page.locator('table.fl tbody a').first()).toHaveAttribute('href', '/group/cacti-and-succulents');
  await expect(page.locator('table.fl tbody tr').first().locator('td')).toHaveText('1');
  await page.goto('/group/cacti-and-succulents'); await ready(page);
  await expect(page.locator('#group-not-held')).toHaveCount(0);
  await expect(page.locator('main')).toContainText('Copiapoa cinerea');
  await page.goto('/group/carnivorous-plants'); await ready(page);
  await expect(page.locator('h1')).toHaveText('Carnivorous plants');
  await expect(page.locator('#group-not-held')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText('Copiapoa'); // a group with none of the five is never the whole reference
  expect((await request.get('/group/not-a-group')).status()).toBe(404);
  const moved = await request.get('/group/Orchids', { maxRedirects: 0 });
  expect([moved.status(), moved.headers().location]).toEqual([301, '/group/orchids']);
});

test('r202b 3: an address asking for the three keeps its spelling, and narrows to the species they hold', async ({ page }) => {
  await page.goto('/browse?night=p10&group=arid&life=succulent&view=list'); await ready(page);
  await expect(page).toHaveURL(/\/browse\?night=p10&group=arid&life=succulent&view=list$/);
  await expect(page.locator('.count').first()).toHaveText('1 species'); // Copiapoa cinerea: a night of 9 °C, arid, a succulent subshrub
  expect(await page.locator('.pills').count()).toBeGreaterThan(0);
  await expect(page.locator('table.list tbody tr')).toHaveCount(1);
  await expect(page.locator('table.list tbody tr').first()).toContainText('Copiapoa cinerea');
  await expect(page.locator('table.list td[data-label="Coldest month\'s nights, average"]').first()).not.toHaveText('not in this index');
});
