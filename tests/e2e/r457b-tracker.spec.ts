/**
 * Round 457 (an outside review), the collection's forms and a few pages' words, in the browser. Proves:
 *
 * 1. An import asks about a line under the name a plant was received under; a line left out is said with its day when the sheet comes
 *    again, and is left out again until it is taken in; a plant typed in by hand is not said to be "imported before".
 * 2. "Record…" opens on the row of kinds, six of them and "More…"; an empty Note and a Measured with no figure are asked for, not saved.
 * 3. "Select several", Repotted: the pot and the mix once for all, checked, on every line and plant; Undo puts them back.
 * 4. "Use <town>…" stands clear of the box above it on /flowering; a region with a list there links to it; Today's heading covers heat; a
 *    ready-made view has a short name, its rule under it.
 *
 * On 8e20cde1: 1 to 4 FAILED (line 2 was a new plant, "Add 1 plant" for the line left out; the note had the focus and both were saved; no
 * pot or mix on many; the button against the box, no link, "Frost watch", the rule for a name).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { inject, type Row } from './helpers/inject';
import { writeWait } from './helpers/pace';
import { openRow, pickKind } from './helpers/record';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });
const DAY = 86_400_000;
const plant = (id: string, acc: string, taxonName: string, more: Record<string, unknown> = {}): Row[] => Object.entries({ acc, taxonName, status: 'growing', nameKind: 'species', ...more }).map(([f, v]) => ['accession', id, f, v] as Row);
async function open(page: Page, at: string) {
  await page.goto(at); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
}
async function seed(page: Page, rows: Row[], writer: string) { await open(page, '/plants'); await inject(page, rows, Date.now() - 60 * DAY, writer); }

test('r457b 11: an import asks by the name received, and remembers a line left out @phone', async ({ page }) => {
  test.setTimeout(150_000);
  page.on('dialog', (d) => void d.accept());
  await seed(page, plant('p1', '2026-0001', 'Aristaloe aristata', { nameAsReceived: 'Aloe aristata' }), 'r457baaaaaaaa011');
  await open(page, '/plants/import');
  const check = async () => {
    await page.click('#imp-mode-csv');
    await page.locator('#imp-file').setInputFiles({ name: 'plants.csv', mimeType: 'text/csv', buffer: Buffer.from('Name,Source\nAloe aristata,Ochre Club\nHaworthia truncata,Ochre Club\nLithops lesliei,Ochre Club\n') });
    await page.click('#imp-check');
    await expect(page.locator('#imp-review-h')).toBeFocused({ timeout: 30_000 });
  };
  const line = (n: number) => page.locator(`.rvrow[data-line="${n}"]`);
  await check();
  await expect(page.locator('#imp-maybe')).toContainText('One line has');
  await line(2).getByRole('button', { name: 'Same plant' }).click();
  await page.getByRole('button', { name: 'Drop line 3' }).click();
  await expect(page.locator('#imp-add')).toHaveText('Add 1 plant');
  await expect(page.locator('#imp-add')).toHaveAttribute('aria-disabled', 'false', { timeout: 30_000 });
  await page.click('#imp-add');
  await expect(page.locator('#imp-done-h')).toHaveText('The import is done', { timeout: writeWait(30_000, 5) });
  const today = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  await open(page, '/plants/import');
  await check();
  await expect(page.locator('#imp-left')).toContainText(`You left this line out on ${today}, so it is left out again: line 3`);
  await expect(page.locator('#imp-add')).not.toHaveText('Add 1 plant');
  await expect(page.locator('#imp-done-lines')).toContainText('One line was imported before (every plant it makes is here), and one more is a plant you have already');
  await page.click('#imp-left-in');
  await expect(page.locator('#imp-add')).toHaveText('Add 1 plant and fill 1 you have'); // the plant typed in lacks the source
});

test('r457b 12: Record… asks what first, and saves nothing empty @phone', async ({ page }) => {
  await seed(page, plant('p1', '2026-0001', 'Aloe vera'), 'r457baaaaaaaa012');
  await open(page, '/plants/p1');
  await page.getByRole('button', { name: 'Record…' }).click();
  const kinds = page.locator('#ev-kinds input[type=radio]'), save = page.locator('#ev-save');
  await expect(page.locator('#ev-kinds input:checked')).toBeFocused();
  await expect(page.locator('#ev-kinds .evk')).toHaveText(['Watered', 'Repotted', 'Flowered', 'Fed', /Cold night/, 'Note', 'More…']);
  await save.click();
  await expect(page.locator('#ev-bad')).toHaveText('Type the note first: it has no words yet.');
  await expect(page.locator('#ev-note')).toBeFocused();
  await page.locator('#ev-more').click();
  await expect(kinds).toHaveCount(16);
  await expect(page.locator('#ev-kinds input[value=dry]')).toBeFocused();
  await pickKind(page, 'measure');
  await save.click();
  await expect(page.locator('#ev-bad')).toHaveText('Give one figure at least; words alone are a Note.');
  await page.locator('.measures input').first().fill('40');
  await expect(page.locator('#ev-bad')).toHaveCount(0);
  await save.click();
  await expect(page.locator('form.evform')).toHaveCount(0);
  await openRow(page, 'log');
  await expect(page.locator('.tlrow', { hasText: 'Measured' })).toHaveCount(1);
  await expect(page.locator('.tlrow', { hasText: 'Note' })).toHaveCount(0);
});

test('r457b 13: one repotting on several plants @phone', async ({ page }) => {
  await seed(page, [...plant('p1', '2026-0001', 'Aloe vera', { medStep: 'some', medParts: ['bark'] }), ...plant('p2', '2026-0002', 'Haworthia truncata')], 'r457baaaaaaaa013');
  await open(page, '/plants');
  await page.click('#select-toggle');
  for (const i of [0, 1]) await page.locator('.selrow input').nth(i).check();
  await page.click('#sel-record');
  await page.locator('#sel-rec-kind').selectOption('repot');
  await page.locator('#sel-rec-pot').fill('0');
  await page.click('#sel-rec-yes');
  await expect(page.locator('#sel-rec-why')).toContainText('is no pot');
  await page.locator('#sel-rec-pot').fill('90');
  await page.locator('#sel-rec-same').uncheck();
  await page.locator('#sel-med .mpart', { hasText: /pumice/i }).first().click();
  await page.click('#sel-rec-yes');
  await expect(page.locator('#sel-rec-why')).toContainText('Choose how much of it is mineral');
  await page.locator('#sel-med .mstep').nth(1).click();
  await expect(page.locator('#sel-rec-yes')).toBeInViewport();
  await page.click('#sel-rec-yes');
  await expect(page.locator('.toast')).toContainText('Repotted recorded on 2 plants.');
  const med = () => page.evaluate(async () => { const db = await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('cultifolio'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); const name = [...db.objectStoreNames].find((s) => /change|log/i.test(s))!; const all = await new Promise<Array<{ kind: string; id: string; field: string; value: unknown }>>((ok) => { const q = db.transaction(name).objectStore(name).getAll(); q.onsuccess = () => ok(q.result); }); db.close(); return all.filter((c) => c.field === 'medParts' && c.kind === 'accession').map((c) => `${c.id} ${JSON.stringify(c.value)}`); });
  await expect.poll(async () => (await med()).filter((x) => x.includes('pumice')).length).toBe(2);
  await page.locator('.toast .undo').click();
  await expect(page.locator('.toast')).toContainText('Undone: the lines are removed, and each medium is as it was.');
  await open(page, '/plants/p1');
  await openRow(page, 'log');
  await expect(page.locator('.tlrow', { hasText: 'Repotted' })).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(/pumice/i);
});

test('r457b 14: a gap, a link, a heading and short names @phone', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cultifolio.frost.site', JSON.stringify({ lat: -25.4, lon: -70.45, name: 'Taltal', place: 'Taltal, Chile' })));
  await page.goto('/flowering'); await ready(page);
  const [box, btn] = [(await page.locator('#fl-town-q').boundingBox())!, (await page.locator('#fl-held').boundingBox())!];
  expect(btn.y - (box.y + box.height)).toBeGreaterThanOrEqual(8);
  const list = (await page.locator('ul.plain a[href^="/flowering/"]').first().getAttribute('href'))!;
  await page.goto(list.replace('/flowering/', '/region/')); await ready(page);
  const link = page.locator('#region-flowers');
  await expect(link).toHaveAttribute('href', list);
  await expect(link).toHaveClass(/\bhit\b/); // 44 px to a finger, as the link beside it
  await open(page, '/today');
  await expect(page.locator('#frost-h')).toHaveText('Frost and heat watch');
  await page.goto('/views'); await ready(page);
  const first = page.locator('#ready-views > li').first();
  await expect(first.locator('a')).toHaveText('Cacti and succulents of the hardest frosts');
  await expect(first.locator('.rule')).toHaveText(/\S/);
});
