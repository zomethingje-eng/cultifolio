/**
 * Round 442, part A (the outside reviews of 29 December 2026), on the served pages. Proves:
 *
 * 1. A space's light read in lux is the same light: 185 µmol/m²/s is 10,000 lux and back; the unit changed alone writes
 *    nothing; 185 typed in lux is written though its digits are the ones stored; reopened, the box holds what is stored.
 * 2. A light with no hours shows the reading and no DLI, and "add hours" opens the editor at the hours; with them, the DLI.
 * 3. A sheet read beside plants typed in by hand asks which are those; the questions and answers are there after a reload
 *    and after a look at another page, with nothing asked on leaving; resolved, nothing is offered; "Same plant" is not
 *    asked again by the same sheet, which then offers the plant what it lacks. Dismiss takes a kept one away.
 *
 * On 5c912c67: all three FAILED: 1 the box still said 185 under lux; 2 "DLI 8" of 12 assumed hours; 3 both lines were new
 * plants with no question.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { inject, type Row } from './helpers/inject';
import { writeWait } from './helpers/pace';

test.use({ locale: 'en-GB', serviceWorkers: 'block' });
const DAY = 86_400_000;
const plant = (id: string, acc: string, taxonName: string): Row[] => Object.entries({ acc, taxonName, status: 'growing', nameKind: 'species' }).map(([f, v]) => ['accession', id, f, v] as Row);
const space = (id: string, more: Record<string, unknown>): Row[] => Object.entries({ type: 'bench', sort: 1, ...more }).map(([f, v]) => ['location', id, f, v] as Row);
async function open(page: Page, at: string) {
  await page.goto(at); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
}
async function seed(page: Page, rows: Row[], writer: string) { await open(page, '/plants'); await inject(page, rows, Date.now() - 60 * DAY, writer); }
const editor = async (page: Page) => { await page.click('#space-menu-btn'); await page.locator('#space-menu').getByRole('button', { name: 'Edit', exact: true }).click(); await expect(page.locator('#e-ppfd')).toBeVisible(); };
const save = async (page: Page) => { await page.getByRole('button', { name: 'Save', exact: true }).click(); await expect(page.locator('#e-ppfd')).toHaveCount(0, { timeout: writeWait(20_000, 1) }); };

test('r442a 1: the light changes its unit, not its amount', async ({ page }) => {
  await seed(page, space('l1', { name: 'Lamp shelf', ppfd: 185, lightHours: 14 }), 'r442aaaaaaaa001');
  await open(page, '/places/l1');
  const box = page.locator('#e-ppfd'), unit = page.locator('#e-ppfd-unit'), card = page.locator('#light-card');
  await editor(page);
  await unit.selectOption('lux');
  await expect(box).toHaveValue('10000');
  await unit.selectOption('umol');
  await expect(box).toHaveValue('185');
  await unit.selectOption('lux');
  await save(page);
  await expect(card).toContainText('185\u00a0µmol × 14\u00a0h');
  await editor(page);
  await unit.selectOption('lux');
  await box.fill('185');
  await save(page);
  await expect(card).toContainText('3.4\u00a0µmol × 14\u00a0h');
  await editor(page);
  await expect(box).toHaveValue('3.4');
  // A reading typed before its unit was chosen is left as typed.
  await box.fill('16000');
  await unit.selectOption('lux');
  await expect(box).toHaveValue('16000');
  await save(page);
  await expect(card).toContainText('296\u00a0µmol × 14\u00a0h');
});

test('r442a 2: no hours, no DLI', async ({ page }) => {
  await seed(page, space('l2', { name: 'Sill', ppfd: 185 }), 'r442aaaaaaaa002');
  await open(page, '/places/l2');
  const card = page.locator('#light-card');
  await expect(card).toContainText('185\u00a0µmol/m²/s');
  await expect(page.locator('main')).not.toContainText('DLI');
  await card.getByRole('button', { name: 'add hours' }).click();
  await expect(page.locator('#e-hours')).toBeFocused();
  await page.locator('#e-hours').fill('10');
  await save(page);
  await expect(card).toContainText('7\u00a0DLI');
});

const SHEET = 'Name,Source,Pot\nAloe vera,Ochre Club,8 cm\nHaworthia truncata,Ochre Club,9 cm\n';
async function check(page: Page, text: string) {
  await page.click('#imp-mode-csv');
  await page.locator('#imp-file').setInputFiles({ name: 'plants.csv', mimeType: 'text/csv', buffer: Buffer.from(text) });
  await page.click('#imp-check');
  await expect(page.locator('#imp-review-h')).toBeFocused({ timeout: 30_000 });
}
const line = (page: Page, n: number) => page.locator(`.rvrow[data-line="${n}"]`);

test('r442a 3: the questions are there after a reload, and the same sheet does not ask twice @phone', async ({ page }) => {
  test.setTimeout(150_000);
  const said: string[] = [];
  page.on('dialog', (d) => { said.push(d.message()); void d.accept(); });
  await seed(page, [...plant('p1', '2026-0001', 'Aloe vera'), ...plant('p2', '2026-0002', 'Haworthia truncata')], 'r442aaaaaaaa003');
  await open(page, '/plants/import');
  await check(page, SHEET);
  await expect(line(page, 2)).toContainText('Same name only: no date or source in common.');
  await expect(page.locator('#imp-maybe')).toContainText('2 lines have the name of a plant you have');
  await line(page, 2).getByRole('button', { name: 'Another plant' }).click();
  await expect(page.locator('#imp-maybe')).toContainText('One line has the name');
  // Away to another page, by the site's own link, and back.
  await page.locator('a[href="/plants"]:visible').first().click();
  await expect(page).toHaveURL(/\/plants$/);
  expect(said).toEqual([]);
  await open(page, '/plants/import');
  await expect(page.locator('#imp-draft')).toContainText('plants.csv');
  await expect(page.locator('#imp-draft')).toContainText('has one line you have not answered yet');
  await page.click('#imp-resume');
  await expect(page.locator('#imp-review-h')).toBeFocused({ timeout: 30_000 });
  await expect(page.locator('#imp-draft')).toHaveCount(0);
  await expect(line(page, 2).getByRole('button', { name: 'Another plant' })).toHaveAttribute('aria-pressed', 'true');
  await line(page, 3).getByRole('button', { name: 'Same plant' }).click();
  await expect(page.locator('#imp-add')).toHaveText('Add 1 plant');
  // Every line answered and one still to add: a reload keeps that too, once the answer is written (until then the browser asks before it goes).
  await expect(page.locator('.secrule[data-kept]')).toHaveAttribute('data-kept', 'true', { timeout: writeWait(20_000, 1) });
  await page.reload(); await ready(page);
  await expect(page.locator('#imp-draft')).toContainText('is answered and not added yet');
  await page.click('#imp-resume');
  await expect(page.locator('#imp-add')).toHaveText(/^Add 1 plant/, { timeout: 30_000 });
  await expect(page.locator('#imp-add')).toHaveAttribute('aria-disabled', 'false', { timeout: 30_000 });
  await page.click('#imp-add');
  await expect(page.locator('#imp-done-h')).toHaveText('The import is done', { timeout: writeWait(30_000, 5) });
  await open(page, '/plants/import');
  await expect(page.locator('#imp-text')).toBeVisible();
  await expect(page.locator('#imp-draft')).toHaveCount(0);
  // The same sheet again: no question.
  await check(page, SHEET);
  await expect(page.locator('#imp-maybe')).toHaveCount(0);
  // Another, kept and dismissed.
  await check(page, 'Name\nHaworthia truncata\n');
  await expect(page.locator('#imp-maybe')).toContainText('One line has the name');
  await page.click('#imp-mode-paste'); // another list begun: this one is offered again
  await expect(page.locator('#imp-draft')).toContainText('has one line you have not answered yet');
  await page.reload(); await ready(page);
  await page.click('#imp-dismiss');
  await expect(page.locator('#imp-draft')).toHaveCount(0);
  await page.reload(); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await expect(page.locator('#imp-draft')).toHaveCount(0);
});
