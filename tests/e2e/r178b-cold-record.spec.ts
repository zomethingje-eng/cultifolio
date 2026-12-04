/**
 * Round 178 (docs/REVIEW-ROUND-178.md; the review hand-off's round 69), on the fixture page Copiapoa cinerea:
 * 1. the header chip says "Habitat zone", never "USDA zone" under the plant's name, no RHS chip, and the title puts
 *    "habitat" before the zone words (69.4, 69.12);
 * 2. the IUCN Red List's assessment leads the risk line and Kew's model is folded under it (69.9); a line under the
 *    quoted summary points to the record's sources, judging neither (69.16).
 *
 * On ac7a199: 1 FAILED (the chip read "USDA zone 11a", an RHS chip beside it, the title "…: hardiness zone, minimum
 * temperature, habitat climate"); 2 FAILED (the line led with the prediction, "the model is confident of this class", and
 * no line under the summary).
 */
import { test, expect, type Page } from '@playwright/test';

async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

test('r178b 1: the chip and the title say the habitat\'s zone', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  const chip = page.locator('.chip-usda');
  await expect(chip).toContainText('Habitat zone');
  await expect(chip).not.toContainText('USDA zone');
  await expect(page.locator('.chip-rhs')).toHaveCount(0);
  const title = await page.title();
  expect(title).toMatch(/: habitat (hardiness zone and climate|climate and coldest night)/);
  expect(title).not.toMatch(/\): hardiness zone/);
});

test('r178b 2: the assessment leads, the model folded; the summary points to the record', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  const iucn = page.locator('#risk-iucn');
  await expect(iucn).toContainText('Assessed by the IUCN Red List:');
  await expect(iucn.locator('a[href="https://www.iucnredlist.org/details/152240/0"]')).toHaveText('read the assessment there');
  const fold = page.locator('details#risk-model');
  await expect(fold).not.toHaveAttribute('open', '');
  await expect(fold).toContainText('21% probability of being threatened');
  await expect(fold).not.toContainText('confident');
  const ptr = page.locator('#summary-conserve');
  await expect(ptr).toHaveText("On its conservation status, see The record: the IUCN Red List's assessment, Kew's prediction and CITES.");
  await expect(ptr.locator('a[href="#conservation"]')).toHaveCount(1);
});
