/**
 * Round 136 (the owner's decisions of 28 and 29 November 2026; docs/REVIEW-ROUND-136.md):
 *
 * - A plant's page folds Provenance, Growing season, Papers and its notes to one line each with its state; Provenance's
 *   line names the source, the day and the field number, and an empty one says "none yet".
 * - A species page shows at most eight of its photographs, four of a kind, then "Show all N photographs", a button of its
 *   own under the grid.
 * - The species page's section tabs keep each label's width on a phone, so the row scrolls and no label runs into the next.
 *
 * On 8001dbe: FAILED (the sections stood open; eighteen photographs and "Show all" a link in the credits; the tabs shrank).
 */
import { test, expect } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

test('r136b 1: a plant page\'s sections fold to one line each with its state @phone', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, [
    ...Object.entries({ acc: '2026-0001', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', sourceFrom: 'a club plant sale', acquired: '2025-03-12', fieldNumber: 'SB 829' }).map(([f, v]) => ['accession', 'p1', f, v] as Row),
    ...Object.entries({ acc: '2026-0002', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species' }).map(([f, v]) => ['accession', 'p2', f, v] as Row)
  ], Date.now() - 86_400_000, 'r136bbbbbbbbb001');
  await page.goto('/plants/2026-0001'); await ready(page);
  const prov = page.locator('details#provenance');
  await expect(prov).not.toHaveAttribute('open', '');
  await expect(page.locator('#prov-state')).toHaveText('from a club plant sale · 2025-03-12 · field no. SB 829');
  await expect(page.locator('#field-number')).toBeHidden();
  await prov.locator('summary').click();
  await expect(page.locator('#field-number')).toBeVisible();
  await expect(page.locator('#papers-state')).toHaveText('none yet');
  await expect(page.locator('details#growing-season > summary')).toBeVisible();
  await page.goto('/plants/2026-0002'); await ready(page);
  await expect(page.locator('#prov-state')).toHaveText('none yet');
});

test('r136b 2: a species page shows eight photographs at most, then a button for the rest', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const tiles = page.locator('[data-fold="s-photos"] .rowhead + .grid a.ph'); // the gallery's rows, not the related species' grid below
  expect(await tiles.count()).toBeLessThanOrEqual(8);
  const all = page.locator('#photos-all');
  if (await all.count()) {
    await expect(all).toHaveText(/^Show all \d+ photographs$/);
    await all.click();
    await expect(all).toHaveText('Show fewer');
    await expect(all).toHaveAttribute('aria-expanded', 'true');
  }
});

test('r136b 3: on a phone the section tabs keep their width, and no label runs into the next @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const overlaps = await page.evaluate(() => {
    const as = [...document.querySelectorAll<HTMLElement>('nav.tabs a')];
    return as.filter((a) => a.scrollWidth > a.clientWidth + 1).map((a) => a.textContent?.trim());
  });
  expect(overlaps).toEqual([]);
});
