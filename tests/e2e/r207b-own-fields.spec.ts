/**
 * r207b: fields of the grower's own, on the pages (round 207; the review hand-off's 85.2).
 *
 * 1. Settings: a field named, a name the app already reads as one of its own refused; filled on a plant's Edit, shown on
 *    the plant under its name; My plants searched by it and sorted by it, a plant with none stated last; renamed, the
 *    value stays; removed, it is not shown, and a new field does not show the removed one's value under its own name;
 *    the removed name given again brings the value back.
 * 2. The import: a column named as one of the grower's fields is read into it, not the notes; an unmatched column is made
 *    a field by its button, and read into it too.
 *
 * On 8ad255b + d13bcc2: 1 FAILED (no such section in Settings), 2 FAILED (no such reading or button).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { openDisclosure } from './helpers/disclosure';

test.use({ serviceWorkers: 'block' });

async function addPlant(page: Page, species: string): Promise<string> {
  await page.goto(`/plants/new?species=${encodeURIComponent(species)}`); await ready(page);
  await page.getByRole('button', { name: /^Add/ }).click();
  await expect(page).toHaveURL(/\/plants\/\d{4}-\d{4}$/, { timeout: 20_000 });
  return new URL(page.url()).pathname;
}
async function nameField(page: Page, name: string) {
  await page.goto('/settings#own-fields'); await ready(page);
  await page.fill('#own-new', name);
  await page.click('#own-add');
  await expect(page.locator('#own-list')).toContainText(name);
}
async function setValue(page: Page, at: string, key: string, value: string) {
  await page.goto(at); await ready(page);
  await page.getByRole('button', { name: /More for this plant/ }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await page.fill(`#ed-${key}`, value);
  await page.locator('.editform button[type=submit]').click();
  await expect(page.locator('.editform')).toHaveCount(0);
}

test('r207b 1: named, filled, shown, searched, sorted, renamed and removed', async ({ page }) => {
  await page.goto('/settings#own-fields'); await ready(page);
  await page.fill('#own-new', 'Notes');
  await page.click('#own-add');
  await expect(page.locator('#own-msg')).toContainText('"Notes" is already one of the app\'s own fields or columns');
  await nameField(page, 'Grade');
  const b = await addPlant(page, 'Copiapoa humilis');
  const a = await addPlant(page, 'Copiapoa cinerea');
  await addPlant(page, 'Welwitschia mirabilis');
  await setValue(page, b, 'own1', 'B');
  await setValue(page, a, 'own1', 'A');
  await expect(page.locator('.own-field[data-own="own1"]')).toHaveText(/Grade\s*A/);
  // Sorted by it: A, then B, then the plant with none stated.
  await page.goto('/plants?sort=own1'); await ready(page);
  await expect(page.locator('#plants-sort')).toHaveValue('own1');
  const rows = page.locator('a[href^="/plants/2"]');
  await expect(rows.nth(0)).toHaveAttribute('href', a);
  await expect(rows.nth(1)).toHaveAttribute('href', b);
  await expect(rows.nth(2)).toContainText('Welwitschia mirabilis');
  // Renamed, the value stays.
  await page.goto('/settings#own-fields'); await ready(page);
  await page.locator('#own-list').getByRole('button', { name: 'Rename' }).click();
  await page.getByRole('textbox', { name: 'New name for Grade' }).fill('Quality');
  await page.locator('#own-list').getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.locator('#own-msg')).toContainText('Renamed'); // the write done before the page is left (WebKit, 4 December)
  await page.goto(a); await ready(page);
  await expect(page.locator('.own-field[data-own="own1"]')).toHaveText(/Quality\s*A/);
  // Removed: not shown; a new field takes another number and shows nothing of it; the name again brings it back.
  await page.goto('/settings#own-fields'); await ready(page);
  await page.locator('#own-list').getByRole('button', { name: 'Remove' }).click();
  await expect(page.locator('#own-msg')).toContainText('the plants keep its values, unshown');
  await nameField(page, 'Tag');
  await page.goto(a); await ready(page);
  await expect(page.locator('.own-field')).toHaveCount(0);
  await nameField(page, 'Quality');
  await page.goto(a); await ready(page);
  await expect(page.locator('.own-field[data-own="own1"]')).toHaveText(/Quality\s*A/);
});

test('r207b 2: the import reads a column named as a field, and makes one of an unmatched column', async ({ page }) => {
  await nameField(page, 'Grade');
  await page.goto('/plants/import'); await ready(page);
  await page.locator('#imp-mode-csv').click();
  await openDisclosure(page, '#imp-csv-paste-box');
  await page.fill('#imp-csv-text', 'species,grade,tray\nCopiapoa cinerea,A,T-4\n');
  await page.locator('#imp-csv-read').click();
  await expect(page.locator('#imp-own-fields')).toContainText('Read into your own fields: grade');
  await expect(page.locator('#imp-unmapped')).toContainText('Not matched to a field: tray');
  await page.getByRole('button', { name: 'Make “tray” a field' }).click();
  await expect(page.locator('#imp-own-fields')).toContainText('grade, tray');
  await page.locator('#imp-check').click();
  await page.locator('#imp-add').click();
  await page.locator('#imp-done-h').waitFor();
  await page.goto('/plants?q=T-4'); await ready(page);
  const row = page.locator('a[href^="/plants/2"]');
  await expect(row).toHaveCount(1);
  await row.click(); await ready(page);
  await expect(page.locator('.own-field[data-own="own1"]')).toHaveText(/Grade\s*A/);
  await expect(page.locator('.own-field[data-own="own2"]')).toHaveText(/tray\s*T-4/);
  await expect(page.locator('main')).not.toContainText('tray: T-4'); // not in the notes
});
