/**
 * Round 394 (docs/REVIEW-ROUND-394.md): My plants' list, the Add form and the labels.
 *
 * 1. "Select several" is by the sort too. "Set…" with an empty box writes nothing and says what to do, in every field it
 *    offers, the grower's own among them; Clear asks with the count and has its Undo.
 * 2. "No plants match" says where it looked and what is elsewhere, one press away, and offers the reference.
 * 3. The Add form: where the plants are kept and Backup; the grower's own fields; "Add space" clear of the pinned bar.
 * 4. The labels: the habitat line off until ticked, a kept choice standing, no record low, one label enlarged.
 * 5. "Botanical names first" in Settings.
 *
 * On af98cffc: 1 an empty Set cleared the source of every ticked plant; 2 the three words alone; 3 "kept on this device"
 * with no Backup, no own fields, and Add space under the bar at 390 px; 4 "Care line" ticked, with a floor; 5 no setting.
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { growsIn } from './helpers/hemisphere';

test.use({ serviceWorkers: 'block' });

const plant = (id: string, no: string, name: string, more: Record<string, unknown> = {}): Row[] => Object.entries({ acc: no, taxonName: name, status: 'growing', nameKind: 'species', ...more }).map(([f, v]) => ['accession', id, f, v] as Row);
const ROWS: Row[] = [
  ['location', 'of', 'name', 'Office'], ['location', 'ba', 'name', 'Bathroom'], ['setting', 'own-field-1', 'name', 'Shelf mark'],
  ...plant('a1', '2026-0001', 'Copiapoa cinerea', { locationId: 'of', sourceFrom: 'Uhlig', own1: 'B2' }),
  ...plant('a2', '2026-0002', 'Welwitschia mirabilis', { locationId: 'of', sourceFrom: 'Club sale' }),
  ...plant('a3', '2026-0003', 'Copiapoa humilis', { locationId: 'ba' }),
  ...plant('a4', '2025-0009', 'Copiapoa humilis', { status: 'dead', deacc: 'died', deaccOn: '2026-01-02' }),
  ...plant('a5', '2026-0005', 'Lithops lesliei', { locationId: 'ba' }), ...plant('a6', '2026-0006', 'Lithops lesliei', { locationId: 'ba' })
];
async function open(page: Page, device: string, to: string) {
  await page.goto('/plants'); await ready(page);
  await inject(page, ROWS, Date.now() - 86_400_000, device);
  await page.goto(to); await ready(page);
}

test('r394e 1: Select several by the sort; an empty Set writes nothing; Clear asks first and is undone @phone', async ({ page }) => {
  await open(page, 'r394eeeeeeeeee1', '/plants');
  await page.locator('#select-several').click();
  await expect(page.locator('#select-toggle')).toHaveText('Done selecting');
  await page.getByRole('button', { name: /^Tick all/ }).click();
  await page.locator('#sel-set').click();
  await page.locator('#sel-set-yes').click();
  await expect(page.locator('#sel-set-why')).toHaveText('Nothing is set. Type a value first, or press Clear to empty the source.');
  await page.locator('#sel-clear').click();
  await expect(page.locator('#sel-clear-ask')).toHaveText('Clear the source of 2 plants?');
  await expect(page.locator('#sel-clear-keep')).toBeFocused();
  await page.locator('#sel-clear-yes').click();
  await expect(page.locator('.toast')).toContainText('Source cleared on 2 plants.');
  await page.locator('.toast .undo').click();
  await expect(page.locator('.toast')).toContainText('Undone: each is as it was.');
  await page.locator('#sel-set').click();
  await page.locator('#sel-set-field').selectOption({ label: 'Provenance' });
  await page.locator('#sel-set-yes').click();
  await expect(page.locator('#sel-set-why')).toContainText('Choose a provenance first');
  await page.locator('#sel-clear').click();
  await expect(page.locator('#sel-set-why')).toHaveText('Nothing to clear: none of the ticked plants has a provenance.');
  await page.locator('#sel-set-field').selectOption({ label: 'Shelf mark' });
  await page.locator('#sel-clear').click();
  await expect(page.locator('#sel-clear-ask')).toHaveText('Clear “Shelf mark” on 1 plant?');
  await page.keyboard.press('Escape');
  await expect(page.locator('#sel-clear')).toBeFocused();
  await page.keyboard.press('Escape');
  await page.locator('#select-toggle').click();
  await expect(page.locator('#select-several')).toBeFocused();
});

test('r394e 2: an empty list says where it looked and what is elsewhere @phone', async ({ page }) => {
  await open(page, 'r394eeeeeeeeee2', '/plants?place=of&q=humilis');
  const box = page.locator('#none-match');
  await expect(box).toContainText('No plants match “humilis” in Office.');
  await expect(box.locator('#none-elsewhere li')).toHaveText(['1 in Bathroom', '1 no longer held']);
  await expect(box.locator('#none-reference')).toHaveAttribute('href', '/search?q=humilis');
  await box.getByRole('button', { name: '1 in Bathroom' }).click();
  await expect(page.locator('main a[href^="/plants/2026-0003"]').first()).toBeVisible();
  await expect(box).toHaveCount(0);
});

test('r394e 3: the Add form says where plants are kept, holds the grower\'s own fields, and shows Add space @phone', async ({ page }) => {
  await open(page, 'r394eeeeeeeeee3', '/plants/new?species=Copiapoa%20cinerea');
  await expect(page.locator('#add-device')).toContainText('Saved in this browser only');
  await expect(page.locator('#add-device a[href="/backup"]')).toBeVisible();
  await page.getByRole('button', { name: 'New…' }).click();
  await expect(page.locator('#f-loc-new-name')).toBeFocused();
  // The middle of "Add space" is the button itself, not the pinned Add bar over it.
  const add = page.getByRole('button', { name: 'Add space' });
  await expect.poll(() => add.evaluate((b) => { const r = b.getBoundingClientRect(); const at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!at && (at === b || b.contains(at)); })).toBe(true);
  await page.getByRole('button', { name: 'Cancel', exact: true }).first().click();
  await page.locator('details.moredetails > summary').click();
  await page.getByLabel('Shelf mark').fill('C7');
  await page.locator('form').getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/plants/${new Date().getFullYear()}-\\d{4}$`)); // (round 457: the year was written here, and the test failed on 1 January 2027)
  await expect(page.locator('main')).toContainText('C7');
});

test('r394e 4: a label\'s habitat line is off until ticked, holds no record low, and one label is drawn enlarged @phone', async ({ page, context }) => {
  await growsIn(context, 'n');
  await open(page, 'r394eeeeeeeeee4', '/labels?acc=a1');
  const line = page.getByLabel('Habitat line');
  await expect(line).not.toBeChecked();
  await expect(page.locator('.page .label .care')).toHaveCount(0);
  await expect(page.locator('main')).toContainText('opens the record on a device that holds your collection');
  await line.check();
  const care = page.locator('.page .label .care').first();
  await expect(care).toContainText('(your months)');
  await expect(care).not.toContainText(/floor|NASA/);
  const [real, big, over] = await page.evaluate(() => { const w = (s: string) => document.querySelector(s)!.getBoundingClientRect().width; return [w('.page .label'), w('.enlab'), document.documentElement.scrollWidth - innerWidth]; });
  expect(big).toBeGreaterThan(real * 1.25);
  expect(over).toBeLessThanOrEqual(0);
  await page.reload(); await ready(page);
  await expect(line).toBeChecked();
});

test('r394e 5: Botanical names first', async ({ page }) => {
  await open(page, 'r394eeeeeeeeee5', '/settings');
  await page.locator('#pref-botanical').check();
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('main a[href^="/plants/2026-0001"]').first()).toContainText('Copiapoa cinerea');
  await page.goto('/settings'); await ready(page);
  await expect(page.locator('#pref-botanical')).toBeChecked();
});
