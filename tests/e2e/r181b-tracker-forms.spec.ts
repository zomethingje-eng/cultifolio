/**
 * r181b: the tracker's forms and lists (round 181; the review hand-off's 75).
 *
 * 1. A sheet with a location column puts its plants in their spaces, made by the import, and "Undo this import" takes
 *    away exactly the plants and the spaces it made (75.1, 75.6).
 * 2. A cultivar and a cross are shown in full on a space's page, in its audit, and in a plant picker (75.4).
 * 3. With 250 plants in one space, the table's heading for it says 250, not the 200 drawn (75.8; shipped in 18d6742, its
 *    test here).
 * 4. One way to end a record: No longer held… asks why first; Died asks the cause and writes the Died line; the menu has no
 *    "Died…" of its own, and Remove reads "Remove: added by mistake…" (75.13).
 * 5. A plant's rest months are set beside its space's dry months on its page, and the space's page lists the plant
 *    growing in the months it keeps dry (75.5).
 *
 * On ac7a199: 1 FAILED (the spaces were made only when a box was ticked, and the done page had no Undo); 2 FAILED (the
 * space page, the audit and the picker showed the species alone: "Crassula ovata", "Aloe"); 3 FAILED (the heading read
 * 200 until the list was scrolled); 4 FAILED (No longer held… opened on Given away and Died wrote a note with no cause,
 * the menu held "Died…" and "Remove…"); 5 FAILED (neither page named the other's months).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready, more } from './helpers/smoke';
import { openDisclosure } from './helpers/disclosure';

test.use({ serviceWorkers: 'block' });
const DAY = 86_400_000;
const rows = (id: string, f: Record<string, unknown>): Row[] => Object.entries({ status: 'growing', nameKind: 'species', ...f }).map(([k, v]) => ['accession', id, k, v] as Row);
async function open(page: Page, r: Row[], dev = 'r181bbbbbbbbbb01') {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, r, Date.now() - 10 * DAY, dev);
}

test('r181b 1: a location column puts the plants in their spaces, and the import is undone exactly', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/plants/import'); await ready(page);
  await page.click('#imp-mode-csv');
  await openDisclosure(page, '#imp-csv-paste-box');
  await page.fill('#imp-csv-text', 'species,location\nCopiapoa cinerea,Greenhouse › Bench 1\nLithops lesliei,Greenhouse › Bench 1\n');
  await page.click('#imp-csv-read');
  await page.click('#imp-check');
  await expect(page.locator('#imp-review-h')).toBeFocused({ timeout: 30_000 });
  await expect(page.locator('#imp-make-places')).toBeChecked(); // made by default
  await expect(page.locator('#imp-add')).toHaveText('Add 2 plants and 2 spaces');
  await page.click('#imp-add');
  await expect(page.locator('#imp-done-h')).toBeFocused({ timeout: 30_000 });
  await page.goto('/places'); await ready(page);
  await expect(page.locator('main')).toContainText('Bench 1');
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('#imported-undo')).toContainText('Imported 2 plants and 2 spaces today.');
  await page.locator('#imported-undo-btn').click();
  await page.locator('#imported-undo-yes').click();
  await expect(page.locator('#imported-undone')).toContainText('2 plants removed');
  await expect(page.locator('.accrow')).toHaveCount(0);
  await page.goto('/places'); await ready(page);
  await expect(page.locator('main')).not.toContainText('Bench 1');
  await page.goto('/plants/gone'); await ready(page);
  await expect(page.locator('.gonelist')).toContainText('Copiapoa cinerea');
});

test('r181b 2: a cultivar and a cross in full on a space page, in its audit and in a picker', async ({ page }) => {
  await open(page, [
    ['location', 'b1', 'name', 'Bench'],
    ...rows('p1', { acc: '2026-0001', taxonName: 'Crassula ovata', cultivar: 'Gollum', nameKind: 'cultivar', locationId: 'b1' }),
    ...rows('p2', { acc: '2026-0002', taxonName: 'Aloe', nameKind: 'hybrid', parentage: 'Aloe vera × Aloe ferox', locationId: 'b1' }),
    ...rows('p3', { acc: '2026-0003', taxonName: 'Copiapoa cinerea', locationId: 'b1' })
  ]);
  await page.goto('/places/b1'); await ready(page);
  const main = page.locator('main');
  await expect(main).toContainText('Crassula ovata ‘Gollum’');
  await expect(main).toContainText('Aloe vera × ferox');
  await page.locator('#audit-start').click();
  await expect(page.locator('label.row', { hasText: '2026-0001' })).toContainText('Crassula ovata ‘Gollum’');
  await expect(page.locator('label.row', { hasText: '2026-0002' })).toContainText('Aloe vera × ferox');
  await page.goto('/plants/2026-0003'); await ready(page);
  await more(page, 'Edit');
  await expect(page.locator('#ed-mother option', { hasText: '2026-0001' })).toHaveText('2026-0001 · Crassula ovata ‘Gollum’');
  await expect(page.locator('#ed-mother option', { hasText: '2026-0002' })).toHaveText('2026-0002 · Aloe vera × ferox');
});

test('r181b 3: 250 plants in one space: the table heading says 250', async ({ page }) => {
  test.setTimeout(120_000);
  const r: Row[] = [['location', 'b1', 'name', 'Long bench']];
  for (let i = 1; i <= 250; i++) r.push(...rows(`q${i}`, { acc: `2026-${String(i).padStart(4, '0')}`, taxonName: 'Copiapoa cinerea', locationId: 'b1' }));
  await open(page, r);
  await page.goto('/plants'); await ready(page);
  await page.getByRole('button', { name: 'Table' }).click();
  await expect(page.locator('.ptable .grp', { hasText: 'Long bench' }).locator('th > span.muted')).toHaveText('250');
});

test('r181b 4: No longer held… asks why first; Died writes the Died line with its cause; Remove is for a mistake', async ({ page }) => {
  await open(page, rows('d1', { acc: '2026-0041', taxonName: 'Conophytum minimum' }));
  await page.goto('/plants/2026-0041'); await ready(page);
  await page.locator('.idcard .cardmenu > button').click();
  const menu = page.locator('#card-menu');
  await expect(menu.getByRole('menuitem', { name: 'Died…', exact: true })).toHaveCount(0);
  await expect(menu.getByRole('menuitem', { name: 'Remove: added by mistake…', exact: true })).toBeVisible();
  await menu.getByRole('menuitem', { name: 'No longer held…', exact: true }).click();
  await expect(page.locator('#deacc-reason')).toHaveValue(''); // "Choose…" since round 394
  await page.locator('#deacc-reason').selectOption('died');
  await page.fill('#deacc-cause', 'rot at the base');
  await page.locator('#deacc-save').click();
  await expect(page.locator('.toast')).toContainText('Death recorded');
  await expect(page.locator('.tlrow', { hasText: 'rot at the base' })).toContainText('Died');
  await expect(page.locator('#deacc-open')).toHaveCount(0);
});

test("r181b 5: rest months beside the space's dry months, on the plant's page and the space's", async ({ page }) => {
  await open(page, [
    ['location', 'g1', 'name', 'Greenhouse'], ['location', 'g1', 'dryMonths', [12, 1, 2]],
    ...rows('s1', { acc: '2026-0051', taxonName: 'Copiapoa cinerea', locationId: 'g1', season: 'winter', restMonths: [5, 6, 7, 8, 9, 10], seasonFrom: 'grower' })
  ]);
  await page.goto('/plants/2026-0051'); await ready(page);
  await page.locator('details#growing-season').evaluate((e) => { (e as HTMLDetailsElement).open = true; });
  await expect(page.locator('#season-dry')).toHaveText('Greenhouse is kept dry December to February, so Today counts it as due by its rhythm only in Mar, Apr and Nov.');
  await page.goto('/places/g1'); await ready(page);
  await expect(page.locator('#space-dry-grow')).toContainText('2026-0051');
  await expect(page.locator('#space-dry-grow')).toContainText('(Dec to Feb)');
});
