/**
 * Round 427, a part (the reviewer's reply 131, items 1 and 6): what only the drawn page shows.
 *
 * 1. "How cold it gets": the crossings of freezing are drawn with how many of the range's cells hold a count where some hold none, not
 *    drawn where half or more hold none, and stand beside a page's "no frost" with the words that its nights are another source's.
 * 2. A page in the tropics whose wet months are cooler and whose coldest nights are in a dry month reads a rainy season, on
 *    average cooler than the dry months; "wet winters" is nowhere on it.
 *
 * Copiapoa humilis by a client-side visit, its data changed on the way in (the r86r pattern): the figures are made up.
 * Before (ba8b8312, by its code; this file was not run on it): the median of the counted cells said as the range's, and wet winters.
 */
import { test, expect, type Page, type Route } from '@playwright/test';
import * as devalue from 'devalue';
import { ready } from './helpers/smoke';
import { allOpen } from './helpers/folds';

test.beforeEach(async ({ context }) => allOpen(context));
test.use({ serviceWorkers: 'block' });
test.afterEach(async ({ page }) => { await page.unrouteAll({ behavior: 'ignoreErrors' }); });

type Climate = Record<string, unknown> & { extremes: Record<string, unknown>; months: Array<Record<string, number>> };
async function humilis(page: Page, change: (c: Climate) => void) {
  await page.route(/^https:\/\/(?!127\.0\.0\.1)/, (r: Route) => r.abort());
  await page.route(/\/species\/copiapoa-humilis\/__data\.json/, async (route: Route) => {
    const res = await route.fetch();
    const [first, ...rest] = (await res.text()).split('\n');
    const j = JSON.parse(first) as { nodes?: Array<{ type: string; data?: unknown[] } | null> };
    for (const n of j.nodes ?? []) {
      if (!n || n.type !== 'data' || !n.data) continue;
      const x = devalue.unflatten(n.data as never) as { d?: { climate: Climate } };
      if (x.d) change(x.d.climate);
      n.data = JSON.parse(devalue.stringify(x));
    }
    const headers = Object.fromEntries(Object.entries(res.headers()).filter(([k]) => !/^(content-length|transfer-encoding|content-encoding)$/i.test(k)));
    await route.fulfill({ status: res.status(), headers, body: [JSON.stringify(j), ...rest].join('\n') });
  });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await page.locator('a.reltile[href="/species/copiapoa-humilis"]').first().click();
  await expect(page.locator('h1.sci')).toContainText('Copiapoa humilis');
}

test('r427b 1: the crossings of freezing, counted in part of the range @phone', async ({ page }) => {
  await humilis(page, (c) => { c.cells = 20; c.extremes.frostNights = 0; c.freezeThaw = { p10: 1, p50: 12, p90: 20, cells: 14 }; });
  await expect(page.locator('#cold-chelsa')).toHaveText("In 14 of the range’s 20 cells CHELSA counts crossings of 0 °C, freezing or thawing: 12.0 a year there, the median. CHELSA V2.1, 1981–2010. The nights above are read at one spot, by another source.");
});

test('r427b 2: half the cells with no count, no line @phone', async ({ page }) => {
  await humilis(page, (c) => { c.cells = 20; c.freezeThaw = { p10: 1, p50: 12, p90: 20, cells: 10 }; });
  await expect(page.locator('#cold-floor')).toBeVisible();
  await expect(page.locator('#cold-chelsa')).toHaveCount(0);
});

test('r427b 3: a tropical rainy season cooler than the dry months @phone', async ({ page }) => {
  const T = [24, 26, 29, 31, 30, 26, 25, 24.5, 25, 25, 24.5, 24], R = [2, 2, 5, 15, 40, 180, 260, 280, 220, 120, 20, 5], N = [13, 15, 18, 21, 22, 21, 20, 20, 20, 19, 16, 14];
  await humilis(page, (c) => {
    c.at = { ...(c.at as object), lat: 14 };
    c.months = c.months.map((m, i) => ({ ...m, tmean: T[i], tmin: N[i], tmax: T[i] + 6, precipMm: R[i] }));
    delete c.p10; delete c.p90; delete c.hemispheres;
  });
  await expect(page.locator('#year-lines')).toContainText(/A rainy season, June to September at the habitat \(northern hemisphere\), on average cooler than the dry months\./);
  // Round 436: the page says why it is not called so, and nowhere calls it so.
  await expect(page.locator('main')).toContainText('so it is not called wet winters.');
  await expect(page.locator('main')).not.toContainText(/Wet winters|(?<!not called )wet winters/);
});
