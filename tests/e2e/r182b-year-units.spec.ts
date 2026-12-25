/**
 * Round 182 (docs/REVIEW-ROUND-182.md; the review hand-off's round 68, its year, units, words and map), on the fixture
 * corpus's Copiapoa cinerea:
 * 1. at 390 px "Compare with" is drawn once: the select, not the six buttons as well (68.20, 68.23);
 * 2. the two halves of the year in words are runs, never "Jan to Dec", each half's rain its share (68.6, 68.14, 68.22);
 * 3. in °F and inches the brief says "inches" in full and the dry-month rule as "under 0.20 in (5 mm)", every temperature
 *    on the page with a true minus (68.21, 68.32, 68.40).
 *
 * On ac7a199: 1 FAILED (both shown: #lens-row display flex beside .lenssel); 2 FAILED (a half printed as "Jan to Dec" for
 * a half that holds December and January, and "of the year's" a second total); 3 FAILED ("Rain is … in a year" and "under
 * 5 mm" in °F).
 */
import { test, expect, type Page } from '@playwright/test';

async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

test('r182b 1: at 390 px "Compare with" is drawn once', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  await expect(page.locator('.lenssel')).toBeVisible();
  await expect(page.locator('#lens-row')).toBeHidden();
});

test('r182b 2: the halves of the year are runs, never "Jan to Dec"', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  const fold = page.locator('#year-halves');
  await fold.locator('summary').click();
  const t = (await fold.innerText()).replace(/\s+/g, ' ');
  expect(t).toMatch(/The (warmer six months|wet months)/);
  expect(t).not.toMatch(/Jan to Dec|January to December/);
  expect(t).toMatch(/\d+% of the twelve typical months' rain/);
});

test('r182b 3: in °F and inches the brief says "inches" and the rule\'s threshold with its own figure; a true minus', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea');
  await page.context().addCookies([{ name: 'cultifolio.units', value: 'us', url: page.url() }]);
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  const brief = (await page.locator('.brieftext').innerText()).replace(/\s+/g, ' ');
  expect(brief).toMatch(/\d inches a year/);
  expect(brief).not.toMatch(/\d in a year| in in |under 5\smm/);
  const body = await page.locator('main').innerText();
  expect(body).not.toMatch(/(^|[\s(])-\d+(\.\d+)? ?°[CF]/m);
});
