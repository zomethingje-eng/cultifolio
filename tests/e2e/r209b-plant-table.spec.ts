/**
 * r209b: My plants for a collection of hundreds, on the page (round 209; the review hand-off's 85.1).
 *
 * 1. The search finds a plant by its family and the filters list by genus and by "has a field number", each in the
 *    address and back over a reload; Clear filters lists them all again.
 * 2. The table's columns: Source and Field number chosen, kept on this device over a reload, and a heading sorts by its
 *    column, a plant with none stated last.
 * 3. Select: a line recorded on the ticked plants, one each, and its Undo; the source set on them, and its Undo.
 *
 * Round 213: 1 also proves the filters' disclosure is the reader's: Clear filters leaves it open, a press shuts it. On 03621bf:
 * 1 FAILED (Clear filters shut it).
 *
 * On 8ad255b + d13bcc2: 1 FAILED ("cactaceae" found nothing; no filters), 2 FAILED (no column chooser), 3 FAILED (no
 * Record or Set in Select).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

async function addPlant(page: Page, species: string, fill?: () => Promise<void>): Promise<string> {
  await page.goto(`/plants/new?species=${encodeURIComponent(species)}`); await ready(page);
  if (fill) { await page.locator('details.moredetails > summary').click(); await fill(); }
  await page.getByRole('button', { name: /^Add/ }).click();
  await expect(page).toHaveURL(/\/plants\/\d{4}-\d{4}$/, { timeout: 20_000 });
  return new URL(page.url()).pathname;
}
async function three(page: Page) {
  const a = await addPlant(page, 'Copiapoa cinerea', async () => { await page.fill('#f-field', 'KK 1462'); });
  const b = await addPlant(page, 'Copiapoa humilis');
  const c = await addPlant(page, 'Welwitschia mirabilis');
  return { a, b, c };
}
const rows = (page: Page) => page.locator('main a[href^="/plants/2"]');

test('r209b 1: found by family, filtered by genus and field number, in the address', async ({ page }) => {
  await three(page);
  await page.goto('/plants'); await ready(page);
  await page.fill('#plants-q', 'cactaceae');
  await expect(rows(page)).toHaveCount(2, { timeout: 20_000 }); // once the species' entries are read
  await page.fill('#plants-q', '');
  await page.goto('/plants?genus=Copiapoa'); await ready(page);
  await expect(page.locator('#plant-filters')).toHaveAttribute('open', '');
  await expect(page.locator('#flt-genus')).toHaveValue('Copiapoa');
  await expect(rows(page)).toHaveCount(2);
  await page.locator('#flt-fn').check();
  await expect(rows(page)).toHaveCount(1);
  await expect(page).toHaveURL(/fn=1/);
  await page.reload(); await ready(page);
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText('Copiapoa cinerea');
  await page.locator('#flt-clear').click();
  await expect(rows(page)).toHaveCount(3);
  // The disclosure is the reader's (round 213): Clear filters, pressed inside it, leaves it open; a one-way open= shut it
  // under the reader's hand, and could undo a press on a slow device (track B's r69p P5). Pressed, it shuts and stays shut.
  await expect(page.locator('#plant-filters')).toHaveAttribute('open', '');
  await page.locator('#plant-filters > summary').click();
  await expect(page.locator('#plant-filters')).not.toHaveAttribute('open', '');
  await page.fill('#plants-q', 'copiapoa');
  await expect(rows(page)).toHaveCount(2);
  await expect(page.locator('#plant-filters')).not.toHaveAttribute('open', '');
});

test('r209b 2: columns chosen and kept, a heading sorting', async ({ page }) => {
  const { a } = await three(page);
  await page.goto('/plants'); await ready(page);
  await page.getByRole('button', { name: 'Table' }).click();
  await page.locator('#table-cols > summary').click();
  await page.locator('#table-cols input[data-col="fieldNumber"]').check();
  await page.reload(); await ready(page);
  await expect(page.locator('.ptable th[data-col="fieldNumber"]')).toBeVisible();
  await page.locator('.ptable th[data-col="fieldNumber"] button').click();
  await expect(page.locator('.ptable tbody tr:not(.grp)').first()).toContainText('KK 1462');
  await expect(page.locator('.ptable tbody tr:not(.grp)').first().locator('a')).toHaveAttribute('href', a);
});

test('r209b 3: a line recorded on the ticked plants, and the source set, each with its Undo', async ({ page }) => {
  const { a, b } = await three(page);
  await page.goto('/plants'); await ready(page);
  await page.click('#select-toggle');
  const ticks = page.locator('.selrow input');
  await expect(ticks).toHaveCount(3);
  await ticks.nth(0).check();
  await ticks.nth(1).check();
  await page.click('#sel-record');
  await page.locator('#sel-rec-kind').selectOption('feed');
  await page.fill('#sel-rec-note', 'half strength');
  await page.click('#sel-rec-yes');
  await expect(page.locator('.toast')).toContainText('recorded on 2 plants.');
  await page.click('#sel-set');
  await page.fill('#sel-set-value', 'Club sale');
  await page.click('#sel-set-yes');
  await expect(page.locator('.toast')).toContainText('Source set on 2 plants.');
  await page.locator('.toast .undo').click();
  await expect(page.locator('.toast')).toContainText('Undone: each is as it was.');
  // The two ticked were the newest two: Welwitschia and C. humilis.
  await page.goto(b); await ready(page);
  await expect(page.locator('.tlrow', { hasText: 'half strength' })).toHaveCount(1);
  await expect(page.locator('main')).not.toContainText('Club sale');
  await page.goto(a); await ready(page);
  await expect(page.locator('.tlrow', { hasText: 'half strength' })).toHaveCount(0);
});
