/**
 * r403b (round 403; the second outside reviews of 25 December 2026): the import's page and the pages beside it.
 *
 * 1. A pot changed here since the import is listed as kept, stays when Update is pressed, and gives way to a tick; with
 *    nothing new in the sheet there is no "Add 0 plants", and Update is in sight and not covered.
 * 2. Plants removed here are named, and brought back from the import's page.
 * 3. An import whose page is closed says so on My plants and on the import's page, can be undone, and is finished by the
 *    same list.
 * 4. A paper kept with a plant is counted as a paper on Backup, and not as a photograph.
 * 5. A frost whose hour is over draws no bar.
 *
 * On a0e3518d, read from its code and not run there: each fails.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { inject, type Row } from './helpers/inject';
import { openFold } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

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
/** The record ids of the plants, by number. */
const ids = (page: Page) => page.evaluate(async () => {
  const d = await new Promise<IDBDatabase>((res) => { const r = indexedDB.open('cultifolio'); r.onsuccess = () => res(r.result); });
  const all = await new Promise<Array<{ kind: string; id: string; field: string; value: unknown }>>((res) => { const r = d.transaction('changes').objectStore('changes').getAll(); r.onsuccess = () => res(r.result); });
  d.close();
  return Object.fromEntries(all.filter((c) => c.kind === 'accession' && c.field === 'acc').map((c) => [String(c.value), c.id]));
});
const write = async (page: Page, rows: Row[]) => { await inject(page, rows, Date.now() + 1000); };

test('r403b 1: a corrected sheet keeps what was changed here, until ticked @phone', async ({ page }, info) => {
  test.setTimeout(120_000);
  if (info.project.name.includes('phone')) await page.setViewportSize({ width: 390, height: 844 });
  await sheet(page, 'A1,Copiapoa cinerea,Bench 1,8 cm\nA2,Copiapoa humilis,Bench 1,6 cm\n');
  await added(page);
  const id = await ids(page);
  await write(page, [['accession', id.A1, 'medPot', '11 cm']]);
  await sheet(page, 'A1,Copiapoa cinerea,Bench 1,9 cm\nA2,Copiapoa humilis,Bench 1,7 cm\n');
  await expect(page.locator('#imp-summary')).toContainText('Nothing new to add');
  await expect(page.locator('#imp-add')).toHaveCount(0);
  const kept = page.locator('#imp-update-kept');
  await expect(page.locator('#imp-update-kept-h')).toHaveText('Changed here since the import, so kept: 1');
  await expect(kept.locator('li')).toHaveText('A1 Copiapoa cinerea: Pot, here 11 cm, in the sheet 9 cm');
  await expect(page.locator('#imp-update-list')).toContainText('A2');
  await expect(page.locator('#imp-update-list')).not.toContainText('A1');
  const go = page.locator('#imp-update-go');
  await go.scrollIntoViewIfNeeded();
  expect(await go.evaluate((b) => { const r = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); })).toBe(true);
  if (process.env.R403_SHOT) await page.screenshot({ path: `${process.env.R403_SHOT}-1-${info.project.name}.png`, fullPage: true });
  await go.click();
  await expect(page.locator('#imp-updated')).toContainText('1 plant updated');
  await expect(kept.locator('li')).toHaveCount(1);
  await kept.getByRole('checkbox').check();
  await expect(go).toHaveText('Update 1 plant');
  await go.click();
  await expect(kept).toHaveCount(0);
  await expect(page.locator('#imp-update-sum')).toContainText('2 plants are already the same.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('r403b 2: a plant removed here is named, and brought back', async ({ page }) => {
  test.setTimeout(120_000);
  const list = 'Copiapoa cinerea,Bench 1\nCopiapoa humilis,Bench 1\n', head = 'Name,Space\n';
  await sheet(page, list, head);
  await added(page);
  const [no, id] = Object.entries(await ids(page))[0];
  await write(page, [['accession', id, '_deleted', true]]);
  await sheet(page, list, head);
  await expect(page.locator('#imp-removed')).toContainText(`One plant in this sheet was removed here: ${no}. It stays removed unless you want it back.`);
  await page.click('#imp-bring-back');
  await expect(page.locator('#imp-back')).toHaveText(`1 plant brought back: ${no}.`);
  await expect(page.locator('#imp-removed')).toHaveCount(0);
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('a.accrow')).toHaveCount(2);
});

test('r403b 3: an import cut short is said, can be undone, and is finished by the same list', async ({ page, context }) => {
  test.setTimeout(240_000);
  const N = 110; // three groups of up to 50: closed after the first is in
  const list = Array.from({ length: N }, (_, i) => `Copiapoa cinerea; ; ${i + 1}`).join('\n');
  await page.goto('/plants/import'); await ready(page);
  await page.fill('#imp-text', list);
  await page.click('#imp-check');
  await expect(page.locator('#imp-add')).toHaveText(`Add ${N} plants`, { timeout: 30_000 });
  // Closed the moment the first group is in, as a tab closed in the middle is. A closed page writes nothing more: until the next
  // page took its place this one went on, and on a slow machine a second group went in (round 448: "stopped at 100 of 110", truly said).
  await page.evaluate(() => {
    const put = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k: string, v: string) {
      if (this.getItem('test.cut')) return; // closed: nothing more is written
      put.call(this, k, v);
      if (k === 'cultifolio.lastImport' && JSON.parse(localStorage.getItem('cultifolio.importOpen') ?? '{}').done > 0) { put.call(localStorage, 'test.cut', '1'); IDBDatabase.prototype.transaction = () => { throw new Error('closed'); }; Storage.prototype.removeItem = () => {}; location.replace('/privacy.txt'); for (const t0 = Date.now(); Date.now() - t0 < 50; ); throw new Error('closed'); }
    };
  });
  await page.click('#imp-add');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('test.cut')).catch(() => null), { timeout: 60_000 }).toBe('1');
  await page.close();
  const next = await context.newPage();
  await next.goto('/plants'); await ready(next);
  await expect(next.locator('#import-cut-short')).toHaveText(/^The import of your list stopped at 50 of 110 plants, when its page was closed\. Finish it\. Put this away$/); // round 430: it can be put away with plants still missing
  await expect(next.locator('#imported-undo-btn')).toBeVisible();
  await next.locator('#import-cut-short a').click();
  await expect(next.locator('#imp-cut-short')).toContainText('stopped at 50 of 110 plants');
  await next.fill('#imp-text', list);
  await next.click('#imp-check');
  await expect(next.locator('#imp-add')).toHaveText('Add 60 plants', { timeout: 30_000 });
  await next.click('#imp-add');
  await expect(next.locator('#imp-done-h')).toBeFocused({ timeout: 60_000 });
  await expect(next.locator('#imp-cut-short')).toHaveCount(0);
  await next.goto('/plants'); await ready(next);
  await expect(next.locator('#imported-undo')).toBeVisible();
  await expect(next.locator('#import-cut-short')).toHaveCount(0);
});

test('r403b 4: a paper is counted as a paper', async ({ page }) => {
  await sheet(page, 'A1,Copiapoa cinerea,Bench 1,8 cm\n');
  await added(page);
  await page.goto('/plants?q=A1'); await ready(page);
  await page.locator('a.accrow').first().click();
  await expect(page).toHaveURL(/\/plants\/[^?]+/); await ready(page);
  await openFold(page, 'attachments');
  await page.locator('#att-add').click();
  await page.locator('#att-file').setInputFiles({ name: 'invoice.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF\n') });
  await page.locator('#att-save').click();
  await expect(page.locator('#attachments .files li')).toHaveCount(1);
  await page.goto('/backup'); await ready(page);
  await expect(page.locator('main')).toContainText('1 plant · 0 photos · 1 paper');
});

test('r403b 5: a frost that is over draws no bar, and Today keeps its night', async ({ page }) => {
  const now = Date.now(), day = (h: number) => new Date(now + h * 3600_000).toISOString();
  const days = [{ at: day(-5), tmin: -2 }, { at: day(19), tmin: 8 }].map((d) => ({ date: d.at.slice(0, 10), tmin: d.tmin, tmax: 14, precipMm: 0, steps: 24, tminAt: d.at }));
  // The answer as it was read before the night: the page stays open past it.
  const body = { lat: 40.38, lon: -80.05, forecast: { source: 'met.no', fetched: day(-6), days, hoursCovered: 48, offsetH: -5, firstFrost: days[0].date, firstCold: days[0].date }, alerts: [], alertsStatus: 'none', attribution: ['MET Norway'], risk: { level: 'frost', text: `Frost forecast: −2.0 °C around 05:00 today, solar time (${days[0].date}, MET Norway).` } };
  await page.route(/\/api\/forecast/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }));
  await page.goto('/plants'); await ready(page);
  await inject(page, Object.entries({ acc: 'A1', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species' }).map(([f, v]) => ['accession', 'r403frost', f, v] as Row), now - 60 * 86_400_000);
  await page.evaluate(() => localStorage.setItem('cultifolio.frost.site', JSON.stringify({ lat: 40.38, lon: -80.05, name: 'Home' })));
  await page.goto('/today'); await ready(page);
  await expect(page.locator('#frost summary').first()).toContainText('The next 2 nights', { timeout: 20_000 }); // the answer is read, and the bar reads the same one
  await page.locator('a[href="/plants"]:visible').first().click();
  await expect(page.locator('a.accrow')).toHaveCount(1);
  await expect(page.locator('.frostbar')).toHaveCount(0);
});
