/**
 * Round 138 (GROWERS round 32; docs/REVIEW-ROUND-138.md): the medium and a cold night in the tracker.
 *
 * - Add a plant: the medium folded and optional; "All mineral" with bark is asked, not fixed, and the plant is not added
 *   until the grower answers; the plant's page reads the medium as one line.
 * - A repot into a new medium: "Same medium" by default; a change is on the repot line and becomes the plant's.
 * - A cold night on a plant: the lowest in the reader's unit, the coldest come through on the page; a plant with none and
 *   a space floor set reads "not recorded", the floor apart.
 * - A cold night for a space: one line on each plant there, each written by the place-wide action (not seen).
 * - A plant with no medium reads "not recorded", never "none".
 *
 * On ab59c84: FAILED (no medium fold, no cold line, no #medium or #cold-nights on a plant's page).
 */
import { test, expect } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

const metric = async (page: import('@playwright/test').Page) => page.context().addCookies([{ name: 'cultifolio.units', value: 'metric', url: page.url() || 'http://localhost' }]);

test('r138b 1: Add a plant with its medium; a mismatch is asked; the plant page reads it @phone', async ({ page }) => {
  await page.goto('/plants/new?species=Welwitschia%20mirabilis&key=5275521'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await page.locator('details.medfold > summary').click();
  await page.locator('#f-medium label.mstep', { hasText: 'All mineral' }).click();
  await page.locator('#f-medium .mpart', { hasText: /^pumice$/ }).click();
  await page.locator('#f-medium .mpart', { hasText: /^bark$/ }).click();
  await expect(page.locator('#f-medium-ask')).toContainText('All mineral and bark disagree');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page).toHaveURL(/\/plants\/new/); // not added while the question stands
  await page.locator('#f-medium-ask').getByRole('button', { name: 'Take out bark' }).click();
  await expect(page.locator('#f-medium-ask')).toHaveCount(0);
  await page.locator('#f-medium-pot').fill('30 cm deep');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/plants/${new Date().getFullYear()}-0001$`)); // (round 457: the year was written here, and the test failed on 1 January 2027)
  await ready(page);
  await expect(page.locator('#medium-state')).toHaveText('all mineral · pumice · pot 30 cm deep');
  await expect(page.locator('#cold-state')).toHaveText('not recorded');
});

test('r138b 2: a repot into a new medium, and a cold night on the plant', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await metric(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, [
    ['location', 'g1', 'name', 'Greenhouse'], ['location', 'g1', 'type', 'greenhouse'], ['location', 'g1', 'floorC', 3],
    ...Object.entries({ acc: '2026-0001', taxonName: 'Welwitschia mirabilis', status: 'growing', nameKind: 'species', locationId: 'g1', medStep: 'all', medParts: ['pumice'] }).map(([f, v]) => ['accession', 'p1', f, v] as Row)
  ], Date.now() - 86_400_000, 'r138bbbbbbbbb001');
  await page.goto('/plants/2026-0001'); await ready(page);
  await expect(page.locator('#medium-state')).toHaveText('all mineral · pumice');
  // The floor is the space's setting; the coldest come through is not recorded until a line says it.
  await page.locator('details#cold-nights > summary').click();
  await expect(page.locator('#cold-through')).toContainText('not recorded');
  await expect(page.locator('#cold-floor')).toContainText('3.0 °C');
  // A repot: "Same medium" is ticked; unticked, a new one goes on the line and becomes the plant's.
  await page.locator('#cold-record').click();
  await page.locator('#ev-kinds label', { hasText: /^Repotted$/ }).click();
  await expect(page.locator('#ev-same-medium')).toBeChecked();
  await page.locator('#ev-same-medium').uncheck();
  await page.locator('#ev-med label.mstep', { hasText: 'Mostly mineral' }).click();
  await page.locator('#ev-med .mpart', { hasText: /^coir$/ }).click();
  await page.locator('form.evform button[type=submit]').click();
  await expect(page.locator('#medium-state')).toHaveText('mostly mineral · pumice, coir');
  await expect(page.locator('.tlrow .t').first()).toContainText('Repotted · into mostly mineral · pumice, coir');
  await page.locator('details#medium > summary').click();
  await expect(page.locator('#medium-history')).toContainText('mostly mineral · pumice, coir');
  // A cold night: −2 °C, roots dry, marked.
  await page.locator('#cold-record').click();
  await page.locator('#ev-low').fill('-2');
  await page.locator('#ev-roots').selectOption('dry');
  await page.locator('#ev-outcome').selectOption('marked');
  await page.locator('form.evform button[type=submit]').click();
  await expect(page.locator('#cold-state')).toHaveText('came through −2.0 °C');
  await expect(page.locator('#cold-floor')).toContainText('3.0 °C'); // never merged
});

test('r138b 3: a cold night for a space writes one line per plant, none of them seen', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await metric(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  const plant = (id: string, no: string) => Object.entries({ acc: no, taxonName: 'Aloe vera', status: 'growing', nameKind: 'species', locationId: 'c1' }).map(([f, v]) => ['accession', id, f, v] as Row);
  await inject(page, [['location', 'c1', 'name', 'Cold frame'], ['location', 'c1', 'type', 'coldframe'], ...plant('q1', '2026-0001'), ...plant('q2', '2026-0002')], Date.now() - 86_400_000, 'r138bbbbbbbbb002');
  await page.goto('/places/c1'); await ready(page);
  await page.locator('#space-menu-btn').click();
  await page.locator('#cold-space').click();
  await page.locator('#cold-low').fill('-4');
  await page.locator('#cold-save').click();
  await expect(page.locator('.toast, [role=status]').filter({ hasText: 'recorded on 2 plants' }).first()).toBeVisible();
  for (const no of ['2026-0001', '2026-0002']) {
    await page.goto(`/plants/${no}`); await ready(page);
    const row = page.locator('.tlrow', { hasText: 'Cold night' });
    await expect(row).toHaveClass(/\bauto\b/); // the place-wide action's line: not the plant being seen
    await expect(page.locator('#cold-state')).toHaveText('came through −4.0 °C');
  }
});
