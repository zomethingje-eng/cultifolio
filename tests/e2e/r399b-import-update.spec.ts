/**
 * r399b: a corrected sheet puts right the plants the grower has (round 399).
 *
 * 1. The whole way, by keyboard at the press: the sheet run again offers what differs, old and new; the plant whose line
 *    names another species is left and said; Update writes it, the plant's page has it, and Undo puts it back. Adding a new
 *    line stays its own button. On a phone 360 px wide nothing scrolls sideways.
 * 2. Past five plants the changes are folded, and one press opens them.
 * 3. An import that stopped part way and was finished with a second press is undone whole, but for a plant watered between
 *    the two, which is counted and can stay; My plants offers the same.
 *
 * On b89f44a2, read from its code and not run there: 1 and 2 fail (the lines were skipped, or offered under new numbers, with no word of updating); 3 fails
 * (Undo removed the second press's two plants and said nothing of the first).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { pressOnce, expectOneTap } from './helpers/disclosure';

test.use({ serviceWorkers: 'block' });

const HEAD = 'Number,Name,Space,Source,Pot,Notes\n';
async function check(page: Page, text: string) {
  await page.goto('/plants/import'); await ready(page);
  await page.click('#imp-mode-csv');
  await page.locator('#imp-file').setInputFiles({ name: 'plants.csv', mimeType: 'text/csv', buffer: Buffer.from(HEAD + text) });
  await page.click('#imp-check');
  await expect(page.locator('#imp-review-h')).toBeFocused({ timeout: 30_000 });
  await expect(page.locator('#imp-summary')).not.toContainText('still checking', { timeout: 15_000 }); // round 403: no Add bar where nothing is new
}
async function add(page: Page, button: string) {
  await expect(page.locator('#imp-add')).toHaveText(button);
  await expect(page.locator('#imp-add')).toHaveAttribute('aria-disabled', 'false');
  await page.click('#imp-add');
  await expect(page.locator('#imp-done-h')).toBeFocused({ timeout: 30_000 });
}
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test('r399b 1: a corrected sheet updates the plants here, and Undo puts them back @phone', async ({ page }, info) => {
  test.setTimeout(120_000);
  if (info.project.name.includes('phone')) await page.setViewportSize({ width: 360, height: 640 });
  await check(page, 'A1,Copiapoa cinerea,Bench 1,Mesa,9 cm,two heads\nA2,Copiapoa humilis,Bench 1,Uhlig,,\nA3,Welwitschia mirabilis,Bench 1,Mesa,,\n');
  await expect(page.locator('#imp-update')).toHaveCount(0); // nothing here yet: not offered
  await add(page, 'Add 3 plants and 1 space');

  await check(page, `A1,Copiapoa cinerea,Bench 2,Mesa,11 cm,"${'three heads, the longest one leaning over the edge of its pot and '.repeat(3)}staked"\nA2,Copiapoa humilis,,,,\nA3,Copiapoa cinerea,Bench 1,Mesa,12 cm,\n,Copiapoa humilis,Bench 1,Mesa,,\n`);
  const box = page.getByRole('region', { name: 'Plants you already have' });
  await expect(box).toContainText('1 plant you have differs from this sheet, matched by your collection number. Nothing changes on it until you press Update. The new plant below is added separately. 1 plant is already the same.');
  await expect(box.locator('#imp-update-list')).toContainText('Pot: 9 cm → changes to 11 cm');
  await expect(box.locator('#imp-update-list')).toContainText('Bench 1 → changes to Bench 2 (new)');
  await expect(box.locator('#imp-update-list')).not.toContainText('Source');
  await expect(box.locator('#imp-update-not')).toContainText('Line 4 (A3): names another plant: the sheet says Copiapoa cinerea, your plant is Welwitschia mirabilis.');
  await expect(box.locator('#imp-update-rule')).toContainText('A blank cell clears nothing you have not ticked.');
  await expect(page.locator('#imp-add')).toHaveText('Add 1 plant'); // what the import does is as it was
  expect(await sideways(page)).toBeLessThanOrEqual(0);
  await box.locator('#imp-update-go').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#imp-updated-h')).toBeFocused();
  await expect(page.locator('#imp-updated')).toContainText('1 plant updated from the sheet.');
  await expect(page.locator('#imp-status')).toHaveText('1 plant updated.');
  await expect(box).toContainText('2 plants are already the same.');
  await expect(box.locator('#imp-update-go')).toHaveCount(0);
  expect(await sideways(page)).toBeLessThanOrEqual(0);

  const other = await page.context().newPage();
  await other.goto('/plants?q=A1'); await ready(other);
  await other.locator('a.accrow').first().click();
  await expect(other.locator('h1')).toContainText('Copiapoa cinerea');
  await expect(other.locator('#medium-state')).toHaveText(/11 cm/);
  await expect(other.locator('main')).toContainText('Bench 2');

  await page.bringToFront();
  await page.click('#imp-update-undo');
  await expect(page.locator('#imp-updated-h')).toBeFocused();
  await expect(page.locator('#imp-update-undone')).toHaveText('1 plant put back as it was, and 1 new space removed.');
  await expect(box.locator('#imp-update-go')).toHaveText('Update 1 plant');
  await expect(other.locator('#medium-state')).toHaveText(/9 cm/);
  await expect(other.locator('main')).not.toContainText('Bench 2');
});

test('r399b 2: more than five plants are folded, and one press opens them @phone', async ({ page }) => {
  test.setTimeout(120_000);
  const rows = (pot: string) => Array.from({ length: 7 }, (_, i) => `B${i + 1},Copiapoa cinerea,,,${pot},\n`).join('');
  await check(page, rows('9 cm'));
  await add(page, 'Add 7 plants');
  await check(page, rows('10 cm'));
  await expect(page.locator('#imp-update-go')).toHaveText('Update 7 plants');
  await expect(page.locator('#imp-update-list > summary')).toHaveText('What changes on the 7 plants');
  await expectOneTap(await pressOnce(page, 'details.updfold'));
  await expect(page.locator('#imp-update-list li').first()).toBeVisible();
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});

test('r399b 3: an import finished with a second press is undone whole, a plant watered between them kept', async ({ page, context }) => {
  test.setTimeout(120_000);
  // The device refuses one line's write until it is told otherwise, as a full disk would.
  await page.addInitScript(() => {
    (window as unknown as { refuse: boolean }).refuse = true;
    for (const f of ['add', 'put'] as const) {
      const real = IDBObjectStore.prototype[f];
      IDBObjectStore.prototype[f] = function (this: IDBObjectStore, v: { value?: unknown }, ...a: []) { if ((window as unknown as { refuse: boolean }).refuse && v?.value === 'stop here') throw new DOMException('The disk is full', 'QuotaExceededError'); return real.call(this, v, ...a); };
    }
  });
  await check(page, 'C1,Copiapoa cinerea,Bench 1,,,\nC2,Copiapoa humilis,Bench 1,,,stop here\nC3,Welwitschia mirabilis,Bench 1,,,\n');
  await add(page, 'Add 3 plants and 1 space');
  await expect(page.locator('#imp-done')).toContainText('Stopped at line 3');
  await expect(page.locator('#imp-done')).toContainText('1 plant added');

  const tab = await context.newPage();
  await tab.goto('/plants'); await ready(tab);
  await tab.locator('a.accrow').first().click();
  await expect(tab.locator('h1')).toContainText('Copiapoa cinerea');
  await tab.getByRole('button', { name: 'Water', exact: true }).click();
  await expect(tab.locator('.toastregion')).toContainText('Watering recorded');

  await page.bringToFront();
  await page.evaluate(() => { (window as unknown as { refuse: boolean }).refuse = false; });
  await add(page, 'Add 2 plants');
  await expect(page.locator('#imp-undo-what')).toContainText('This sheet was added in parts, 3 plants in all, and Undo covers them all.');
  await tab.goto('/plants'); await ready(tab);
  await expect(tab.locator('main')).toContainText('Imported 3 plants and 1 space today.');
  await page.click('#imp-undo');
  await expect(page.locator('#imp-undo-ask')).toBeFocused();
  await expect(page.locator('#imp-undo-ask')).toContainText('made since the import (C1)');
  await expect(page.locator('#imp-undo-all')).toHaveText('Remove all 3');
  await page.click('#imp-undo-keep');
  await expect(page.locator('#imp-undone')).toContainText('Undone: 2 plants removed');
  await expect(page.locator('#imp-undone')).toContainText('1 plant worked on since the import stays');
});
