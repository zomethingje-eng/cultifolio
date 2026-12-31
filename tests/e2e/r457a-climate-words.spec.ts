/**
 * Round 457, the climate's words on the drawn page (tests/unit/r457a-true-of-the-plant.test.ts holds the rest).
 *
 * 1. CHELSA's days less than 3 °C above its nights in every month: both temperature cards say "Reads like sea air.", their sheets and the
 *    climate's section say what that means, and nothing slides sideways. With one month at 3 °C none of it is there.
 * 2. The Air sheet says how far CHELSA's humidity and dryness stand from weather stations, and its link lands on /about/how's line.
 *
 * Copiapoa humilis by a client-side visit, its data changed on the way in (the r86r pattern): the figures are made up.
 * Before (02f96684, by its code; not run on it): none of these words is on a page.
 */
import { test, expect, type Page, type Route } from '@playwright/test';
import * as devalue from 'devalue';
import { ready } from './helpers/smoke';
import { openSix, closeSix } from './helpers/six';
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

const gap = (c: Climate, g: (i: number) => number) => { c.months = c.months.map((m, i) => ({ ...m, tmin: 20, tmean: 20 + g(i) / 2, tmax: 20 + g(i) })); delete c.p10; delete c.p90; };
const SEA = 'CHELSA gives days here less than 3\u00a0°C warmer than nights in every month, as over open sea. On the land itself days may be warmer and nights colder.';

test('r457a 1: days and nights that read as the sea’s @phone', async ({ page }) => {
  await humilis(page, (c) => gap(c, () => 1.6));
  await expect(page.locator('dl.six .m-heat .nm')).toHaveText('Reads like sea air.');
  await expect(page.locator('dl.six .m-cold .nm')).toContainText('Reads like sea air.');
  await expect(page.locator('#sea-air')).toHaveText(`Reads like sea air. ${SEA}`);
  await expect((await openSix(page, 'heat')).locator('#heat-sea-air')).toHaveText(SEA); await closeSix(page, 'heat');
  await expect((await openSix(page, 'cold')).locator('#cold-sea-air')).toHaveText(SEA); await closeSix(page, 'cold');
  expect(await page.evaluate(() => { window.scrollTo(300, window.scrollY); const x = window.scrollX; window.scrollTo(0, window.scrollY); return x; })).toBe(0);
});

test('r457a 2: one month at 3 °C, and the air’s own error @phone', async ({ page }) => {
  await humilis(page, (c) => gap(c, (i) => (i === 6 ? 3 : 1.6)));
  await expect(page.locator('dl.six .m-heat')).toBeVisible();
  await expect(page.locator('#sea-air')).toHaveCount(0);
  await expect(page.locator('dl.six')).not.toContainText('sea air');
  const air = (await openSix(page, 'air')).locator('#air-error');
  await expect(air).toContainText('its humidity averaged 10 points too low. Its dryness (VPD) averaged 0.14\u00a0kPa too high at 4,143 stations.');
  await air.getByRole('link').click();
  await expect(page).toHaveURL(/\/about\/how#air-error$/);
  await expect(page.locator('#air-error')).toBeInViewport();
});
