/**
 * r393d: the import and the backup say what they did (round 393; the outside reviews of 24 December 2026).
 *
 * 1. Excel's plain CSV keeps its accents, and the page says how it read the file; the columns no field takes stand above
 *    the matcher, and the fields not found are folded; the review names the row with no name and the lines the same, and
 *    counts each column; the first Add says where the plants are kept.
 * 2. The same sheet with a line corrected leaves that line out until it is added.
 * 3. A pasted list with columns goes to the sheet reader, with what the form gave every line; a plain list does not.
 * 4. Undo, after a plant was watered in another tab, counts it and offers to keep it.
 *    My plants' own Undo asks the same (7).
 * 5. On a phone, "Did the file save?" is on the screen and has the focus; the file brings the hemisphere, the appearance
 *    and the label choices to a device with none; a plant removed there is named, and brought back by one press.
 * 6. The spreadsheet's download says what is not in it, with the way to a backup.
 *
 * On af98cffc: 1 FAILED ("G\ufffdrtnerei"); 2 FAILED (the changed line was added); 3 FAILED (the heading was a plant);
 * 4 and 5 FAILED (neither was asked, and the settings were not in the file).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { inject } from './helpers/inject';

test.use({ serviceWorkers: 'block' });

const NAMES = ['Copiapoa cinerea', 'Copiapoa humilis', 'Welwitschia mirabilis'];
async function sheet(page: Page, text: string, latin1 = false) {
  await page.goto('/plants/import'); await ready(page);
  await page.click('#imp-mode-csv');
  await page.locator('#imp-file').setInputFiles({ name: 'plants.csv', mimeType: 'text/csv', buffer: Buffer.from(text, latin1 ? 'latin1' : 'utf8') });
}
async function check(page: Page) {
  await page.click('#imp-check');
  await expect(page.locator('#imp-review-h')).toBeFocused({ timeout: 30_000 });
}
async function add(page: Page, button: string) {
  await expect(page.locator('#imp-add')).toHaveText(button);
  await expect(page.locator('#imp-add')).toHaveAttribute('aria-disabled', 'false');
  await page.click('#imp-add');
  await expect(page.locator('#imp-done-h')).toBeFocused({ timeout: 30_000 });
}

test('r393d 1 and 2: a sheet from Excel is read whole and said; corrected and run again, it adds nothing twice', async ({ page }) => {
  test.setTimeout(120_000);
  // The corrected line has its date: since round 442 a line is left out by itself only where the date and the source are both the plant's.
  const rows = (first: string) => `Name,Source,Pot,Shelf,Notes,Acquired\n${NAMES[0]},Gärtnerei Müller,9 cm,A,${first},2024-05-01\n,Uhlig,,B,,\n${NAMES[1]},Mesa,,,,\n${NAMES[1]},Mesa,,,,\n`;
  await sheet(page, rows(''), true);
  await expect(page.locator('#imp-encoding')).toContainText('read as Windows-1252');
  await expect(page.locator('#imp-encoding')).toContainText('Gärtnerei Müller');
  await expect(page.locator('#imp-unmapped')).toContainText('Not matched to a field: Shelf');
  const y = async (sel: string) => (await page.locator(sel).boundingBox())!.y;
  expect(await y('#imp-unmapped')).toBeLessThan(await y('#map-name'));
  await expect(page.locator('#map-pot')).toBeVisible();
  await expect(page.locator('#map-lot')).toBeHidden(); // folded: this sheet has no such column
  await check(page);
  await expect(page.locator('#imp-nameless')).toHaveText('line 3 (Uhlig, B)');
  await expect(page.locator('#imp-same')).toContainText('line 5 as line 4');
  await page.locator('#imp-columns > summary').click();
  await expect(page.locator('#imp-columns')).toContainText('Pot: 1 filled, 2 blank');
  await expect(page.locator('#imp-columns')).toContainText('Shelf (in the notes): 1 filled, 2 blank');
  await expect(page.locator('.rvrow[data-line="2"]')).toContainText('from Gärtnerei Müller');
  await expect(page.locator('#imp-keep-local')).toContainText('Saved in this browser only.');
  await expect(page.locator('#imp-keep-local a')).toHaveAttribute('href', '/backup');
  await page.click('#imp-drop-same');
  await add(page, 'Add 2 plants');

  await sheet(page, rows('two heads'), true);
  await check(page);
  await expect(page.locator('#imp-changed')).toContainText('line 2');
  await expect(page.locator('.rvrow[data-line="2"]')).toContainText('changed: left out');
  await expect(page.locator('.rvrow[data-line="2"] button', { hasText: 'Keep' })).toBeVisible();
  await expect(page.locator('#imp-keep-local')).toHaveCount(0);
  await expect(page.locator('#imp-left')).toContainText('line 5,'); // the line dropped as the same stays out, with its day, and can be taken in (round 457)
  await page.click('#imp-left-in');
  await expect(page.locator('#imp-add')).toHaveText('Add 1 plant');
  await page.click('#imp-add-changed');
  await expect(page.locator('#imp-add')).toHaveText('Add 2 plants');
  await expect(page.locator('.rvrow[data-line="2"]')).toContainText('matched');
  await page.click('#imp-add-changed');
  await expect(page.locator('#imp-add')).toHaveText('Add 1 plant');
});

test('r393d 3 and 4: a list with columns is read as a sheet; undone, a plant watered since can stay', async ({ page, context }) => {
  test.setTimeout(120_000);
  await page.goto('/plants/import'); await ready(page);
  await page.fill('#imp-text', `${NAMES[0]}; Old Clone\n${NAMES[1]}`);
  await check(page);
  await expect(page.locator('.rvrow').first()).toContainText('‘Old Clone’'); // a plain list, as before
  await page.fill('#imp-text', `Name\tField number\tAcquired\n${NAMES[0]}\tKK 1398\t2024-05-01\n${NAMES[2]}\t\t\n`);
  await page.fill('#imp-from', 'Mesa');
  await page.click('#imp-check');
  await expect(page.locator('#imp-sheet')).toBeFocused();
  await expect(page.locator('#imp-list-columns')).toContainText('read as a sheet');
  await expect(page.locator('#map-fieldNumber')).toHaveValue('1');
  await check(page);
  await expect(page.locator('.rvrow')).toHaveCount(2);
  await expect(page.locator('.rvrow').first()).toContainText('KK 1398');
  await expect(page.locator('.rvrow').nth(1)).toContainText('from Mesa');
  await add(page, 'Add 2 plants');

  const tab = await context.newPage();
  await tab.goto(`/plants?q=${encodeURIComponent(NAMES[2])}`); await ready(tab);
  await tab.locator('a.accrow').click();
  await expect(tab.locator('h1')).toContainText(NAMES[2]);
  await tab.getByRole('button', { name: 'Water', exact: true }).click();
  await expect(tab.locator('.toastregion')).toContainText('Watering recorded');
  await page.bringToFront();
  await page.click('#imp-undo');
  await expect(page.locator('#imp-undo-ask')).toBeFocused();
  await expect(page.locator('#imp-undo-ask')).toContainText('One of these plants has entries, photographs or changes made since');
  await page.click('#imp-undo-keep');
  await expect(page.locator('#imp-undone')).toContainText('Undone: 1 plant removed');
  await expect(page.locator('#imp-undone')).toContainText('1 plant worked on since the import stays');
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('.accrow')).toHaveCount(1);
  await expect(page.locator('.accrow')).toContainText('Welwitschia');
});

test('r393d 5 and 6: the backup question is seen, the settings travel, a removed plant is offered back', async ({ page, browser }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => { localStorage.setItem('cultifolio.hemisphere', 's'); localStorage.setItem('cultifolio.theme', 'dark'); localStorage.setItem('cultifolio.labels', '{"sheetK":"l7160","withLocality":true,"bigNo":true}'); });
  const wall = Date.now() - 86_400_000;
  const plants = NAMES.slice(0, 2).flatMap((n, i) => [['accession', `u${i}`, 'acc', `2024-000${i + 1}`], ['accession', `u${i}`, 'taxonName', n], ['accession', `u${i}`, 'status', 'growing']] as Array<[string, string, string, unknown]>);
  await page.goto('/plants'); await ready(page);
  await inject(page, plants, wall);
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('.accrow')).toHaveCount(2);
  await page.click('#plants-menu-btn');
  await page.click('#plants-sheet');
  await expect(page.locator('.toastregion')).toContainText('Their log and photographs are not in it');
  await page.locator('.toastregion').getByRole('button', { name: 'Backup' }).click();
  await expect(page).toHaveURL(/\/backup$/);
  await expect(page.locator('#bk-export')).toBeEnabled();
  const dl = page.waitForEvent('download');
  await page.click('#bk-export');
  const file = await (await dl).path();
  await expect(page.locator('#bk-saved-q')).toBeFocused();
  await expect(page.locator('#bk-saved-q')).toBeInViewport({ ratio: 1 });

  const other = await browser.newContext({ serviceWorkers: 'block' });
  const b = await other.newPage();
  await b.goto('/plants'); await ready(b);
  await inject(b, [...plants, ['accession', 'u1', '_deleted', true]], wall);
  await b.goto('/backup'); await ready(b);
  await b.locator('#bk-file').setInputFiles(file);
  await expect(b.locator('#bk-removed-here')).toContainText('1 plant in this file was removed here (2024-0002 Copiapoa humilis)');
  await expect(b.locator('#bk-preview')).toContainText('hemisphere, appearance and label settings');
  await b.click('#bk-bring-back');
  await expect(b.locator('#bk-brought')).toHaveText('Brought back: 2024-0002.');
  await expect(b.locator('#bk-removed-here')).toHaveCount(0);
  await b.click('#bk-merge');
  await expect(b.locator('#bk-done')).toContainText('This device had no hemisphere, appearance or label settings of its own');
  expect(await b.evaluate(() => [localStorage.getItem('cultifolio.hemisphere'), localStorage.getItem('cultifolio.theme'), JSON.parse(localStorage.getItem('cultifolio.labels')!), document.documentElement.dataset.theme])).toEqual(['s', 'dark', { sheetK: 'l7160', withLocality: true, bigNo: true }, 'dark']);
  await b.goto('/plants'); await ready(b);
  await expect(b.locator('.accrow')).toHaveCount(2);
  await other.close();
});

test('r393d 7: My plants’ Undo of an import counts a plant watered since, and can keep it', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/plants/import'); await ready(page);
  await page.fill('#imp-text', `${NAMES[0]}\n${NAMES[2]}`);
  await check(page);
  await add(page, 'Add 2 plants');
  await page.goto(`/plants?q=${encodeURIComponent(NAMES[2])}`); await ready(page);
  await page.locator('a.accrow').click();
  await expect(page.locator('h1')).toContainText(NAMES[2]);
  await page.getByRole('button', { name: 'Water', exact: true }).click();
  await expect(page.locator('.toastregion')).toContainText('Watering recorded');
  await page.goto('/plants'); await ready(page);
  await page.click('#imported-undo-btn');
  await expect(page.locator('#imported-undo-since')).toContainText('One of these plants has entries, photographs or changes made since');
  await expect(page.locator('#imported-undo-keep')).toBeFocused();
  await page.click('#imported-undo-keep');
  await expect(page.locator('#imported-undone')).toContainText('1 plant removed');
  await expect(page.locator('.accrow')).toHaveCount(1);
  await expect(page.locator('.accrow')).toContainText('Welwitschia');
});
