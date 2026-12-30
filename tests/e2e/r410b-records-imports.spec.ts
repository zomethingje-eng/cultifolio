/**
 * r410b (round 410, docs/REVIEW-ROUND-410.md): the records and the imports in the browser.
 *
 * 1. A measurement of 4 mm, its line opened in inches and saved with only a note, stays 4 mm; the size reads 0.16 in.
 * 2. An import whose page closed after its plants were in and before it was counted says they are in, names its own Undo
 *    beside no other, and that Undo removes those and leaves the earlier import.
 * 3. The update box: what changes and Update first, then the choices; the same change on many plants is one line and one
 *    tick, and the words follow the ticks.
 * 4. A paper in a backup is counted apart; what is picked outside a filter is said on Labels.
 *
 * 5. In the example collection, a plant's page at 961 to 1100 px keeps Add in the top bar (35 px too wide on the live site).
 *
 * Round 443: the line on such an import stands when the list is read again (f52ee2d6: it went; run there, FAILED).
 *
 * On 92d3cb2f, read from its code and not run there: each fails.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { inject, type Row } from './helpers/inject';

test.use({ serviceWorkers: 'block' });

const plant = (id: string, no: string, name = 'Copiapoa cinerea'): Row[] => Object.entries({ acc: no, taxonName: name, status: 'growing', nameKind: 'species' }).map(([f, v]) => ['accession', id, f, v] as Row);
const changes = (page: Page) => page.evaluate(async () => {
  const d = await new Promise<IDBDatabase>((res) => { const r = indexedDB.open('cultifolio'); r.onsuccess = () => res(r.result); });
  const all = await new Promise<Array<{ t: string; kind: string; id: string; field: string; value: unknown }>>((res) => { const r = d.transaction('changes').objectStore('changes').getAll(); r.onsuccess = () => res(r.result); });
  d.close();
  return all;
});

test('r410b 1: a note added in inches leaves the size as it was @phone', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await page.context().addCookies([{ name: 'cultifolio.units', value: 'us', url: page.url() }]);
  const day = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  await inject(page, [...plant('m1', 'M1'), ...Object.entries({ acc: 'm1', d: day, t: 'measure', measures: { h: 4, diam: 9 } }).map(([f, v]) => ['event', 'em1', f, v] as Row)], Date.now() - 86_400_000, 'r410bbbbbbbbb1');
  await page.goto('/plants/M1'); await ready(page);
  await page.locator('details#log').evaluate((e) => { (e as HTMLDetailsElement).open = true; });
  const row = page.locator('.tlrow', { hasText: '0.16' }).first();
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: /^Correct this entry/ }).click();
  await page.locator('#ev-note').fill('first true leaves');
  await page.locator('#ev-save').click();
  await expect(page.locator('.tlrow', { hasText: 'first true leaves' })).toContainText('0.16');
  const last = (await changes(page)).filter((c) => c.id === 'em1' && c.field === 'measures').sort((a, b) => (a.t < b.t ? -1 : 1)).at(-1)!;
  expect(last.value).toEqual({ h: 4, diam: 9 });
});

const HEAD = 'Number,Name,Space,Pot\n';
async function sheet(page: Page, text: string, head = HEAD) {
  await page.goto('/plants/import'); await ready(page);
  await page.click('#imp-mode-csv');
  await page.locator('#imp-file').setInputFiles({ name: 'plants.csv', mimeType: 'text/csv', buffer: Buffer.from(head + text) });
  await page.click('#imp-check');
  await expect(page.locator('#imp-review-h')).toBeFocused({ timeout: 30_000 });
  await expect(page.locator('#imp-summary')).not.toContainText('still checking', { timeout: 15_000 });
}
async function added(page: Page) {
  await expect(page.locator('#imp-add')).toHaveAttribute('aria-disabled', 'false');
  await page.click('#imp-add');
  await expect(page.locator('#imp-done-h')).toBeFocused({ timeout: 30_000 });
}

test('r410b 2: an import closed before it was counted is counted, and its Undo is its own', async ({ page, context }) => {
  test.setTimeout(180_000);
  await sheet(page, 'A1,Copiapoa humilis,,\n');
  await added(page);
  const N = 29;
  await sheet(page, Array.from({ length: N }, (_, i) => `B${i + 1},Copiapoa cinerea,,`).join('\n') + '\n');
  // Closed as the plants land, before the page writes how many: the browser stops there.
  await page.evaluate(() => {
    const put = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k: string, v: string) {
      if (this.getItem('test.cut')) return; // closed: nothing more is written (round 448; as r403b 3)
      if (k === 'cultifolio.lastImport') { put.call(this, 'test.cut', '1'); IDBDatabase.prototype.transaction = () => { throw new Error('closed'); }; Storage.prototype.removeItem = () => {}; location.replace('/privacy.txt'); for (const t0 = Date.now(); Date.now() - t0 < 50; ); throw new Error('closed'); }
      put.call(this, k, v);
    };
  });
  await page.click('#imp-add');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('test.cut')).catch(() => null), { timeout: 60_000 }).toBe('1');
  // The catch block of a page that is going can still run and clear the note; a page truly closed cannot.
  // Read once that page is gone, from a page with none of the app (round 423: read before, the note could be cleared after; and the next page is opened first, so the browser is never without one).
  const next = await context.newPage();
  await page.close();
  await next.goto('/privacy.txt'); // before the start, on purpose: a text file, with none of the app to start
  const note = await next.evaluate(() => localStorage.getItem('cultifolio.importOpen'));
  await next.goto('/plants'); await ready(next);
  if (!note) {
    const all = await changes(next);
    const keys = all.filter((c) => c.kind === 'accession' && c.field === 'importKey').sort((a, b) => (a.t < b.t ? -1 : 1)).slice(-N).map((c) => c.value as string);
    await next.evaluate((keys) => localStorage.setItem('cultifolio.importOpen', JSON.stringify({ at: new Date(Date.now() - 5000).toISOString(), name: 'plants.csv', done: 0, total: keys.length, keys })), keys);
    await next.reload(); await ready(next);
  }
  await expect(next.locator('#import-cut-short')).toContainText(`The import of plants.csv finished: all ${N} plants are in`);
  await expect(next.locator('#imported-undo-btn')).toHaveText(`Undo the import of ${N} plants`);
  // The list is read again as another tab adds a plant, and the line stands until it is put away (round 443: it went, unread).
  const tab = await context.newPage();
  await tab.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013'); await ready(tab);
  await tab.getByRole('button', { name: /^Add/ }).last().click();
  await expect(next.locator('a.accrow')).toHaveCount(N + 2, { timeout: 20_000 });
  await tab.close();
  await expect(next.locator('#import-cut-short')).toContainText(`all ${N} plants are in`);
  await next.click('#imported-undo-btn');
  await next.click('#imported-undo-yes');
  await expect(next.locator('#imported-undone')).toContainText(`${N} plants removed`);
  await expect(next.locator('#import-cut-short')).toHaveCount(0);
  await expect(next.locator('a.accrow')).toHaveCount(2);
  await next.locator('#imported-undone a').click();
  await expect(next.locator('#gone-removed')).toBeVisible();
});

test('r410b 3: many plants moved alike are one line and one tick @phone', async ({ page }, info) => {
  test.setTimeout(120_000);
  if (info.project.name.includes('phone')) await page.setViewportSize({ width: 390, height: 844 });
  const rows = (space: string, pot: string) => Array.from({ length: 12 }, (_, i) => `A${i + 1},Copiapoa cinerea,${space},${i ? '8 cm' : pot}`).join('\n') + '\n';
  await sheet(page, rows('Bench 1', '8 cm'));
  await added(page);
  const all = await changes(page), ids = all.filter((c) => c.kind === 'accession' && c.field === 'acc').map((c) => c.id);
  await inject(page, [['location', 'gh', 'name', 'Greenhouse'], ...ids.map((id) => ['accession', id, 'locationId', 'gh'] as Row)], Date.now() + 1000);
  await sheet(page, rows('Bench 1', '9 cm'));
  const box = page.locator('#imp-update');
  expect(await box.evaluate((b) => { const y = (q: string) => b.querySelector(q)!.getBoundingClientRect().y; return y('#imp-update-list') < y('#imp-update-go') && y('#imp-update-go') < y('#imp-update-kept'); })).toBe(true);
  await expect(box.locator('#imp-update-go')).toHaveText('Update 1 plant');
  // Round 413 (Design's reply 24): right over the button, what becomes of the values changed here; a tick changes its words and moves nothing.
  const over = box.locator('#imp-update-over');
  await expect(over).toHaveText('The 12 values you changed here since the import stay as they are. Choose below to take the sheet’s.');
  expect(await over.evaluate((e) => e.nextElementSibling?.id)).toBe('imp-update-go');
  await expect(box.locator('#imp-update-kept > li')).toHaveCount(1);
  await expect(box.locator('#imp-update-kept > li > label')).toHaveText('12 plants: Space, here Greenhouse, in the sheet Bench 1');
  await expect(box.locator('#imp-update-kept-h')).toHaveText('Changed here since the import, so kept: 12');
  await box.locator('#imp-update-kept details > summary').click();
  await box.locator('#imp-update-kept details li').first().getByRole('checkbox').check();
  await expect(box.locator('#imp-update-kept-h')).toHaveText('Changed here since the import: 11 kept, 1 replaced by the sheet’s');
  await expect(over).toHaveText('1 of the 12 values you changed here since the import will be replaced by the sheet’s. Choose below.');
  await box.locator('#imp-update-kept > li > label').getByRole('checkbox').check();
  await expect(over).toHaveText('All 12 values you changed here since the import will be replaced by the sheet’s. Choose below.');
  await expect(box.locator('#imp-update-go')).toHaveText('Update 12 plants');
  await expect(page.locator('main')).not.toContainText('already imported: skipped');
  if (process.env.R410_SHOT) await page.screenshot({ path: `${process.env.R410_SHOT}-box-${info.project.name}.png`, fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('r410b 4: Labels says what is picked outside the filter @phone', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await inject(page, [...plant('l1', 'L1'), ...plant('l2', 'L2', 'Copiapoa humilis')], Date.now() - 1000);
  await page.goto('/labels'); await ready(page);
  await expect(page.locator('#lb-outside')).toHaveCount(0);
  await page.fill('#lb-q', 'humilis');
  await expect(page.locator('#lb-outside')).toContainText('1 picked is outside this filter, and prints too.');
  await page.click('#lb-outside-clear');
  await expect(page.locator('#lb-outside')).toHaveCount(0);
  await expect(page.locator('#lb-print')).toContainText('Print 1 label');
});

test('r410b 5: the example plant\'s bar fits a narrow computer screen, scroll bar and all', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/plants?example=1');
  await expect(page.locator('a.accrow').first()).toBeVisible({ timeout: 30_000 });
  await ready(page);
  await page.goto('/plants/2026-0001'); await ready(page);
  await expect(page.locator('#example-chip')).toBeVisible();
  // A test browser draws no scroll bar; a computer's takes 15 px of the bar's room.
  await page.addStyleTag({ content: '#topbar { margin-right: 15px; }' });
  for (const width of [961, 1024, 1100, 1101]) {
    await page.setViewportSize({ width, height: 768 });
    expect(await page.locator('#topbar a.addbtn').evaluate((a) => a.getBoundingClientRect().right), `at ${width} px`).toBeLessThanOrEqual(width - 15);
  }
});
