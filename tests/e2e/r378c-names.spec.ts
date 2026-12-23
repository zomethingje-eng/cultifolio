/**
 * Round 378 (Design's reply 14, 8): everyday names in My plants and Today. Proves:
 * 1. A row of My plants leads with the name the grower uses, else the everyday name the site's index gives, else the
 *    botanical name, the botanical name under it; the number is at the row's end, in the mono face, in one place in every
 *    row, inside the link. The order by name is of the names shown.
 * 2. "Lead with the number" at the list's foot puts the number first, with the record's name, on My plants and on Today;
 *    it is kept for the next visit, and pressed again goes back.
 * 3. Today's rows lead with the name, the number at the end.
 * 4. A name that comes after the list is drawn moves no row, its watering line or its number.
 * On f5dfdb10: every test FAILED (the number led every row).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';

test.use({ locale: 'en-GB', serviceWorkers: 'block' });
const DAY = 86_400_000;
const plant = (id: string, no: string, name: string, more: Record<string, unknown> = {}): Row[] =>
  Object.entries({ acc: no, taxonName: name, status: 'growing', nameKind: 'species', locationId: 'b1', ...more }).map(([f, v]) => ['accession', id, f, v] as Row);
const ROWS: Row[] = [
  ['location', 'b1', 'name', 'Bench 1'], ['location', 'b1', 'type', 'bench'], ['location', 'b1', 'waterDays', 7],
  ...plant('p1', '2026-0001', 'Hesperocyparis lusitanica'), ...plant('p2', '2026-0002', 'Copiapoa cinerea', { knownAs: 'The grey one' }), ...plant('p3', '2026-0003', 'Copiapoa humilis')
];
async function seed(page: Page, writer: string) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, ROWS, Date.now() - 30 * DAY, writer);
}
const list = async (page: Page) => { await page.goto('/plants'); await ready(page); await expect(page.locator('a.accrow')).toHaveCount(3, { timeout: 20_000 }); };
const text = async (page: Page, sel: string) => (await page.locator(sel).allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());

test('r378c 1: My plants leads with the name, the number at the row\'s end @phone', async ({ page }) => {
  await seed(page, 'r378ccccccccc001');
  await list(page);
  const row = (no: string) => page.locator('li.accline', { hasText: no });
  await expect(row('2026-0001').locator('.nm')).toHaveText(/^\s*Mexican cypress\s+Hesperocyparis lusitanica\s*$/, { timeout: 20_000 });
  await expect(row('2026-0002').locator('.nm')).toHaveText(/^\s*The grey one\s+Copiapoa cinerea\s*$/);
  await expect(row('2026-0003').locator('.nm')).toHaveText(/^\s*Copiapoa humilis\s*$/);
  await expect(page.locator('a.accrow .accno')).toHaveCount(3);
  const right = await page.locator('a.accrow .accno').evaluateAll((es) => es.map((e) => Math.round(e.getBoundingClientRect().right)));
  expect(new Set(right).size, 'one place in every row').toBe(1);
  for (const no of ['2026-0001', '2026-0002', '2026-0003']) {
    const n = (await row(no).locator('.accno').boundingBox())!, nm = (await row(no).locator('.nm').boundingBox())!, w = (await row(no).locator('.wbtn').boundingBox())!;
    expect(n.x, no).toBeGreaterThanOrEqual(nm.x + nm.width - 1);
    expect(n.y + n.height <= w.y + 1 || n.x + n.width <= w.x + 1, `${no}: clear of Water`).toBe(true);
  }
  expect(await page.locator('a.accrow .accno').first().evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/mono/i);
  await page.locator('#plants-sort').selectOption('name');
  expect((await text(page, 'a.accrow .nm')).map((s) => s.split(' ')[0])).toEqual(['Copiapoa', 'Mexican', 'The']);
});

test('r378c 2: "Lead with the number", kept, on My plants and Today @phone', async ({ page }) => {
  await seed(page, 'r378ccccccccc002');
  await list(page);
  const by = page.locator('#number-first');
  await expect(by).toHaveAttribute('aria-pressed', 'false');
  await by.click();
  await expect(by).toHaveAttribute('aria-pressed', 'true');
  const lead = () => page.locator('li.accline', { hasText: '2026-0001' }).locator('.txt').innerText();
  expect((await lead()).trim()).toMatch(/^2026-0001\s+Hesperocyparis lusitanica/);
  await list(page);
  expect((await lead()).trim()).toMatch(/^2026-0001\s+Hesperocyparis lusitanica/);
  await page.goto('/today'); await ready(page);
  await expect(page.locator('.look .lname').first()).toHaveText(/^2026-000\d/, { timeout: 20_000 });
  await list(page);
  await page.locator('#number-first').click();
  expect((await lead()).trim()).toMatch(/^Mexican cypress/);
});

test('r378c 3: Today\'s rows lead with the name, the number at the end @phone', async ({ page }) => {
  await seed(page, 'r378ccccccccc003');
  await page.goto('/today'); await ready(page);
  const row = page.locator('.look', { hasText: '2026-0001' });
  await expect(row.locator('.lname')).toHaveText(/^\s*Mexican cypress\s+Hesperocyparis lusitanica/, { timeout: 20_000 });
  const no = (await row.locator('.lno').boundingBox())!, nm = (await row.locator('.lname').boundingBox())!;
  expect(no.x).toBeGreaterThanOrEqual(nm.x + nm.width - 1);
  await expect(page.locator('.look', { hasText: '2026-0002' }).locator('.lname')).toHaveText(/^\s*The grey one\s+Copiapoa cinerea/);
});

test('r378c 4: a name that comes late moves nothing @phone', async ({ page }) => {
  await seed(page, 'r378ccccccccc004');
  let go!: () => void;
  const gate = new Promise<void>((r) => (go = r));
  await page.route('**/api/entries**', async (route) => { await gate; await route.continue().catch(() => undefined); });
  await list(page);
  const row = page.locator('li.accline', { hasText: '2026-0001' });
  await expect(row.locator('.nm')).toHaveText(/^\s*Hesperocyparis lusitanica\s*$/);
  await page.evaluate(() => document.fonts.ready);
  const at = () => page.locator('li.accline, li.accline .me, li.accline .accno, li.accline .wbtn').evaluateAll((es) => es.map((e) => Math.round(e.getBoundingClientRect().top + scrollY)));
  const before = await at();
  go();
  await expect(row.locator('.nm')).toHaveText(/^\s*Mexican cypress/, { timeout: 20_000 });
  expect(await at()).toEqual(before);
});
