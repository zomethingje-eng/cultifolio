/**
 * r175b: no plant has a watering rhythm its grower did not set (round 175; the review hand-off's 66).
 *
 * 1. A plant with no rhythm, 40 days since its record, is never listed as due on Today: its space lists it by the days
 *    since, longest first, "never counted as due"; with a rhythm set on its space it is listed to look at.
 * 2. Today's calendar file is not offered while no rhythm is set, and is once one is.
 * 3. A new windowsill says, as it is made, that it is indoors by its kind, so the frost watch leaves it out.
 *
 * On ac7a199: every plant had 21 days by default, so 1's plant was due and the calendar wrote 21-day events for every
 * space; the new-space form said nothing of indoors. Each FAILED.
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });
const DAY = 86_400_000;
const plant = (id: string, no: string, name: string): Row[] => Object.entries({ acc: no, taxonName: name, status: 'growing', nameKind: 'species', locationId: 'b1' }).map(([f, v]) => ['accession', id, f, v] as Row);
async function open(page: Page, rows: Row[]) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, [['location', 'b1', 'name', 'Bench'], ...rows], Date.now() - 40 * DAY, 'r175bbbbbbbbbb01');
}

test('r175b 1: a plant with no rhythm is never due; its space lists it by the days since; a rhythm set makes it due', async ({ page }) => {
  await open(page, [...plant('p1', '2026-0001', 'Refusia testii'), ...plant('p2', '2026-0002', 'Refusia otheri')]);
  await page.goto('/today'); await ready(page);
  const stop = page.locator('#water .stop', { hasText: 'Bench' });
  await expect(stop).toHaveCount(1);
  await expect(stop.locator('.row.norhythm')).toContainText('No watering rhythm set: longest since watering first, never counted as due' /* round 268's words */);
  await expect(stop.locator('.row.norhythm .chip')).toHaveCount(2);
  await expect(stop.locator('.look')).toHaveCount(0);
  await expect(page.locator('#nothing')).toHaveCount(0); // round 365: nothing is "caught up" with no rhythm set
  await expect(page.locator('#today-no-rhythm')).toContainText('Your 2 plants have no watering check yet.');
  await expect(page.locator('#calendar')).toHaveCount(0);
  // a rhythm on the space: now both are past it
  await inject(page, [['location', 'b1', 'waterDays', 7]], Date.now(), 'r175bbbbbbbbbb02');
  await page.goto('/today'); await ready(page);
  await expect(stop.getByRole('button', { name: 'Done · 2 watered' })).toBeVisible();
  await expect(stop.locator('.look').first()).toContainText('you set 7 days for this space');
  await expect(page.locator('#calendar')).toHaveCount(1);
});

test('r175b 2: a new windowsill is indoors by its kind, said as it is made', async ({ page }) => {
  await page.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013'); await ready(page);
  await page.locator('.field', { hasText: 'Where it lives' }).getByRole('button', { name: 'New…' }).click();
  await page.fill('#f-loc-new-name', 'Kitchen sill');
  await page.selectOption('#f-loc-new-kind', 'windowsill');
  await expect(page.locator('#f-loc-new-indoor')).toContainText('Indoors: yes (a windowsill), so the frost watch leaves it out');
});
