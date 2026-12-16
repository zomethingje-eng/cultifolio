/**
 * Round 270 (GitHub's first gate of 456ae364, and the coordinator's ruling on it): From growers is its quiet line only
 * when it holds nothing for this reader. Since round 265 a phone showed "From growers · no guide or report yet" in the
 * section's place whenever the species had no guide and no report, and hid under it what the section held for this
 * reader: "Write a report on your plant" for a plant of it in their record, their own waiting report, the genus's reports
 * and "could not be loaded". Proves, at 390 px:
 * 1. A reader with a plant of the species in their record has the section and its "Write a report on your plant", and no
 *    quiet line (Welwitschia mirabilis: no guide, and no report unless another test has just posted one).
 * 2. A reader with nothing of it has the quiet line, when the species has no guide and no report.
 * On main (f201097c): 1 FAILED (#write-report hidden under the quiet line).
 */
import { test, expect } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { allowWrites } from './helpers/pace';

const SLUG = 'welwitschia-mirabilis';
const plant = (id: string): Row[] => Object.entries({ taxonName: 'Welwitschia mirabilis', status: 'growing', nameKind: 'species', acc: '2025-0270', acquired: '2025-03-01' }).map(([f, v]) => ['accession', id, f, v] as Row);

test.use({ viewport: { width: 390, height: 844 } });

test('r270c 1: a reader with a plant of it has the section and its write button, not the quiet line @phone', async ({ page }) => {
  allowWrites(30_000);
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, plant('wm270'), Date.now() - 86_400_000, 'a270c00000000001');
  await page.goto(`/species/${SLUG}`); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await expect(page.locator('#write-report')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('#growers-quiet')).toHaveCount(0);
});

test('r270c 2: a reader with nothing of it has the quiet line on a species with no guide and no report @phone', async ({ page }) => {
  await page.goto(`/species/${SLUG}`); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  const reports = await page.locator('.growers .rc').count();
  test.skip(reports > 0, 'another test has just posted a report on this species');
  await expect(page.locator('#growers-quiet')).toBeVisible();
  await expect(page.locator('#write-report')).toBeHidden();
});
