/**
 * Round 394 (docs/REVIEW-ROUND-394.md): a plant's page keeps what the grower wrote.
 *
 * 1. A repot into a new medium, its line removed: the mix and the pot are as they were, and Undo brings both back. A repot
 *    at a new size is the pot now, with its day, the earlier size beside it.
 * 2. "No longer held…", also reached from Record, starts on "Choose…" and records nothing until one is; a Died line removed
 *    leaves the plant growing.
 * 3. A cold-night bar shown only for a plant with no space says so and opens that plant's Move box.
 *
 * On af98cffc: 1 the new mix stayed with no line, and "Medium and pot" kept the old size; 2 the select opened on Died, no
 * way there from Record, and the plant stayed dead; 3 the bar gave no reason and went to Today.
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

const plant = (id: string, no: string, more: Record<string, unknown> = {}): Row[] => Object.entries({ acc: no, taxonName: 'Welwitschia mirabilis', status: 'growing', nameKind: 'species', ...more }).map(([f, v]) => ['accession', id, f, v] as Row);
async function open(page: Page, rows: Row[], device: string, to: string) {
  await page.goto('/plants'); await ready(page);
  await page.context().addCookies([{ name: 'cultifolio.units', value: 'metric', url: page.url() }]);
  await inject(page, rows, Date.now() - 3 * 86_400_000, device);
  await page.goto(to); await ready(page);
}
const openFold = (page: Page, id: 'log' | 'medium') => page.locator(`details#${id}`).evaluate((e) => { (e as HTMLDetailsElement).open = true; });
const removeLine = async (page: Page, text: string) => {
  const row = page.locator('.tlrow', { hasText: text }).first();
  await row.getByRole('button', { name: /^Remove this entry/ }).click();
  await page.locator('.tlrow .rm.confirm').click();
};

test('r394d 1: a repot removed puts the medium and the pot back; the pot now is the newest said @phone', async ({ page }) => {
  await open(page, plant('p1', '2026-0001', { medStep: 'all', medParts: ['pumice'], medPot: '9 cm terracotta' }), 'r394dddddddddd1', '/plants/2026-0001');
  const state = page.locator('#medium-state');
  await expect(state).toHaveText('all mineral · pumice · pot 9 cm terracotta');
  await page.getByRole('button', { name: 'Record…', exact: true }).click();
  await page.locator('#ev-kinds label', { hasText: /^Repotted$/ }).click();
  await page.locator('#ev-same-medium').uncheck();
  await page.locator('#ev-med label.mstep', { hasText: 'Mostly mineral' }).click();
  await page.locator('#ev-med .mpart', { hasText: /^coir$/ }).click();
  await page.locator('#ev-med-pot').fill('long tom');
  await page.locator('#ev-save').click();
  await expect(state).toHaveText('mostly mineral · pumice, coir · pot long tom');
  await openFold(page, 'log');
  await removeLine(page, 'Repotted');
  await expect(page.locator('.toast')).toContainText('Entry removed: the medium is as it was before it.');
  await expect(state).toHaveText('all mineral · pumice · pot 9 cm terracotta');
  await page.locator('.toast .undo').click();
  await expect(state).toHaveText('mostly mineral · pumice, coir · pot long tom');
  await expect(page.locator('.tlrow', { hasText: 'Repotted' })).toHaveCount(1);
  await removeLine(page, 'Repotted');
  await expect(state).toHaveText('all mineral · pumice · pot 9 cm terracotta');
  // The same medium in a new size: the pot now is the line's, its day said; nothing the grower wrote is written over.
  await page.getByRole('button', { name: 'Record…', exact: true }).click();
  await page.locator('#ev-kinds label', { hasText: /^Repotted$/ }).click();
  await page.locator('#ev-pot').fill('110');
  await page.locator('#ev-save').click();
  await expect(state).toHaveText('all mineral · pumice · pot 110 mm');
  await openFold(page, 'medium');
  await expect(page.locator('#pot-now')).toHaveText(/^Pot\s*110 mm, repotted \d{4}-\d\d-\d\d \(before: 9 cm terracotta, recorded \d{4}-\d\d-\d\d\)$/);
  // Corrected with the pot untouched, the plant's own words stay its own.
  await page.locator('#medium-change').click();
  await page.locator('#pm-save').click();
  await expect(page.locator('#pot-now')).toContainText('(before: 9 cm terracotta');
});

test('r394d 2: No longer held… asks why first, is reached from Record, and a Died line removed gives the plant back @phone', async ({ page }) => {
  await open(page, plant('p2', '2026-0002'), 'r394dddddddddd2', '/plants/2026-0002');
  await page.getByRole('button', { name: 'Record…', exact: true }).click();
  await page.locator('#ev-gone').click();
  await expect(page.locator('#deacc-reason')).toBeFocused();
  await expect(page.locator('#deacc-reason')).toHaveValue('');
  await expect(page.locator('#deacc-save')).toHaveAttribute('aria-disabled', 'true');
  await page.locator('#deacc-save').click({ force: true });
  await expect(page.locator('#deacc-bad')).toHaveText('Choose why it is no longer held.');
  await page.locator('#deacc-reason').selectOption('died');
  await page.fill('#deacc-cause', 'rot');
  await page.locator('#deacc-save').click();
  await expect(page.locator('#no-longer-held')).toContainText('died');
  await openFold(page, 'log');
  await removeLine(page, 'rot');
  await expect(page.locator('.toast')).toContainText('Entry removed: growing again.');
  await expect(page.locator('#no-longer-held')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Water', exact: true })).toBeVisible();
  await page.locator('.toast .undo').click();
  await expect(page.locator('#no-longer-held')).toContainText('died');
});

test('r394d 3: a bar shown for one plant with no space says so and opens its Move box', async ({ page }) => {
  const night = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  const body = { lat: 40.38, lon: -80.05, forecast: { source: 'met.no', fetched: new Date().toISOString(), days: [{ date: night, tmin: -2, tmax: 9, precipMm: 0, steps: 24 }], hoursCovered: 48, offsetH: -5, firstFrost: night, firstCold: night }, alerts: [], alertsStatus: 'none', risk: { level: 'frost', text: `Frost forecast: −2.0 °C (${night}, MET Norway).` }, attribution: ['Forecast data from MET Norway (CC BY 4.0)'] };
  await page.route(/\/api\/forecast/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }));
  await open(page, [['location', 'w1', 'name', 'Sill'], ['location', 'w1', 'type', 'windowsill'], ...plant('p3', '2026-0003'), ...plant('p4', '2026-0004', { locationId: 'w1' })], 'r394dddddddddd3', '/plants');
  await page.evaluate(() => localStorage.setItem('cultifolio.frost.site', JSON.stringify({ lat: 40.38, lon: -80.05, name: 'Home' })));
  await page.goto('/today'); await ready(page);
  await expect(page.locator('#frost-unplaced')).toContainText('One plant has no space, so it is read as one that may be outside.');
  await page.goto('/plants'); await ready(page);
  const bar = page.locator('#frostbar');
  await expect(bar).toContainText('Shown because one plant has no space, so may be outside.');
  await bar.click();
  await expect(page).toHaveURL(/\/plants\/p3\?space=1$/);
  await expect(page.locator('#mv-loc')).toBeFocused();
  await page.locator('#mv-loc').selectOption({ label: 'Sill' });
  await page.getByRole('button', { name: 'Move', exact: true }).click();
  await expect(bar).toHaveCount(0); // every plant indoors: no bar
});
