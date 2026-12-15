/**
 * Round 278 (UX-4's round 113; docs/REVIEW-ROUND-278.md): the type specimen in the names block, on made-up fixture
 * entries (not GBIF's records): Copiapoa humilis a holotype at SGO on its basionym's sheet, two duplicates; Hesperocyparis
 * lusitanica read with none; Copiapoa cinerea not read.
 * 1. The line follows "Published in": the kind, the herbarium, the year collected, the sheet's name where it is not the
 *    page's, the GBIF record linked, the duplicates, and the download's DOI and day; "Type specimen" is a glossary word.
 * 2. Read with none: "none among the openly licensed records read", never "no type".
 * 3. Not read: no line.
 * 4. At 320 px, no sideways scroll.
 *
 * On round-277: 1, 2 FAILED (no type line); 3 and 4 passed, and must keep passing.
 */
import { test, expect, type Page } from '@playwright/test';

async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

test('r278b 1: the type line', async ({ page }) => {
  await page.goto('/species/copiapoa-humilis');
  await ready(page);
  const line = page.locator('#type-specimen');
  await expect(line).toContainText('Type specimen: the holotype, at SGO, collected 1856, of Echinocactus humilis Phil. (the GBIF record); 2 duplicates.');
  await expect(line.getByRole('link', { name: 'the GBIF record' })).toHaveAttribute('href', 'https://www.gbif.org/occurrence/999100');
  await expect(line).toContainText("GBIF's type specimens, CC0 and CC BY records only; download doi:10.15468/dl.mmhn4x of 2026-12-14.");
  await expect(line.locator('i')).toHaveText('Echinocactus humilis Phil.');
  // After where the name was published, before Elsewhere.
  const order = await page.evaluate(() => ['first-published', 'type-specimen', 'elsewhere'].map((id) => document.getElementById(id)).filter(Boolean).map((e) => e!.id));
  expect(order.indexOf('type-specimen')).toBeLessThan(order.indexOf('elsewhere'));
  if (order.includes('first-published')) expect(order.indexOf('first-published')).toBeLessThan(order.indexOf('type-specimen'));
});

test('r278b 2: read with none', async ({ page }) => {
  await page.goto('/species/hesperocyparis-lusitanica');
  await ready(page);
  const line = page.locator('#type-specimen');
  await expect(line).toContainText('Type specimen: none among the openly licensed records read.');
  await expect(line).not.toContainText('no type');
});

test('r278b 3: not read, no line', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  await expect(page.locator('#type-specimen')).toHaveCount(0);
});

test('r278b 4: no sideways scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/species/copiapoa-humilis');
  await ready(page);
  await expect(page.locator('#type-specimen')).toBeAttached();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
