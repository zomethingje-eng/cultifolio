/**
 * Round 378 (Design's reply 14 and the reviewer's reply 91, 7): the table on a growing space's page. Proves:
 * 1. The space's figure is said once with the day it was set; each plant's row gives the habitat's average coldest night of
 *    the year, its typical places' span and the difference, coldest against the habitat first; inside the span it says so
 *    and no difference; those not compared stand after with their reasons; the box's closing line and the sources with
 *    their day are under it; a control sorts by name; a press on a row opens the plant.
 * 2. It is a table to a screen reader: column heads, a row head a plant; on a phone three columns and nothing scrolls
 *    sideways (at 320 px with 200% text neither), on a desktop the number is the first column and the span is beside its figure.
 * 3. A space with no figure shows one line and its control, which opens the form at the field, and no table.
 * 4. Nothing under the table moves as the species pages answer, and the rows' count holds.
 * 5. With a light figure too, two chips; light is a whole day's beside the darkest month's.
 * 6. A garden's coldest month is set beside the habitat's, from the one-degree square alone.
 * 7. A species page not reached is said as that, never as none, and is asked again on a press.
 * On f5dfdb10: every test FAILED (no table).
 */
import { test, expect, type Page } from '@playwright/test';
import { gzipSync } from 'node:zlib';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { sheet, serveSheets } from './helpers/space-sheets';

test.use({ locale: 'en-GB', serviceWorkers: 'block' });
const DAY = 86_400_000;
const plant = (id: string, no: string, loc: string, name: string, more: Record<string, unknown> = {}): Row[] =>
  Object.entries({ acc: no, taxonName: name, status: 'growing', nameKind: 'species', locationId: loc, ...more }).map(([f, v]) => ['accession', id, f, v] as Row);
const place = (id: string, f: Record<string, unknown>): Row[] => Object.entries(f).map(([k, v]) => ['location', id, k, v] as Row);
const SHEETS = [
  sheet('Epipremnum aureum', { year: 17.3, span: [15.2, 19.1], month: 20 }), sheet('Crassula ovata', { year: 2.1, span: [0.4, 6.3], month: 6 }),
  sheet('Lithops lesliei', { year: -4.2, span: [-6.1, -2.8], month: 1, land: 0.6 }), sheet('Haworthia truncata', { month: 7.4 })
];
const SILL: Row[] = [
  ...plant('p1', '2026-0001', 'ws', 'Epipremnum aureum', { knownAs: 'Golden pothos' }), ...plant('p2', '2026-0002', 'ws', 'Crassula ovata', { knownAs: 'Jade plant' }),
  ...plant('p3', '2026-0003', 'ws', 'Lithops lesliei'), ...plant('p4', '2026-0004', 'ws', 'Haworthia truncata'),
  ...plant('p5', '2026-0005', 'ws', "Mum's lily"), ...plant('p6', '2026-0006', 'ws', 'Aloe', { cultivar: 'Christmas Carol', nameKind: 'cultivar' })
];
async function seed(page: Page, rows: Row[], writer: string, at = Date.now() - 9 * DAY) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, rows, at, writer);
}
const words = (s: string) => s.replace(/\s+/g, ' ').trim();
const rowsOf = async (page: Page) => (await page.locator('#space-table tr.plant').allInnerTexts()).map(words);

test('r378b 1: the space beside each plant\'s habitat @phone', async ({ page }) => {
  await serveSheets(page, SHEETS);
  const set = Date.now() - 9 * DAY;
  await seed(page, [...place('ws', { name: 'Kitchen windowsill', type: 'windowsill', floorC: 5 }), ...SILL], 'r378bbbbbbbbb001', set);
  await page.goto('/places/ws'); await ready(page);
  const t = page.locator('#space-table');
  await expect(t.locator('table')).toHaveAttribute('aria-busy', 'false', { timeout: 20_000 });
  const day = await page.evaluate((t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), set);
  await expect(t.locator('#space-table-mine')).toHaveText(new RegExp(`^\\s*Its coldest night: 5\\s°C \\(you set this on ${day}\\)\\s*$`));
  await expect(t).toContainText('Set beside the average coldest night of the year where each plant grows wild.');
  const r = await rowsOf(page);
  expect(r[0]).toMatch(/Golden pothos Epipremnum aureum 17\.3 °C 15\.2 to 19\.1 °C 12\.3 °C colder$/);
  expect(r[1]).toMatch(/Jade plant Crassula ovata 2\.1 °C 0\.4 to 6\.3 °C within what its typical places read$/);
  expect(r[2]).toMatch(/Lithops lesliei −4\.2 °C −6\.1 to −2\.8 °C part sea 9\.2 °C warmer$/);
  await expect(t.locator('tr.part')).toHaveText('Not compared (3)');
  expect(r.slice(3).join(' | ')).toMatch(/Aloe ‘Christmas Carol’ a cultivar: its species is not set \| .*Haworthia truncata no yearly lows on its page; its coldest month's nights average 7\.4 °C \| .*Mum's lily no species page under this name$/);
  await expect(t.locator('#space-table-sea')).toContainText('Part sea (1 row): the weather cell is less than 80% land');
  await expect(t).toContainText('A comparison of two climates, not a prediction for your plant.');
  await expect(t.locator('#space-table-source')).toHaveText('Habitat figures: NASA POWER · read 2 December 2026 · each species page says its own day.');
  expect(await t.innerText()).not.toMatch(/\b(risk|safe|danger|should|needs?|tolerates?)\b/i);
  await t.locator('#space-table-sort').click();
  expect((await rowsOf(page))[2]).toContain('Lithops lesliei');
  await expect(t.locator('#space-table-order')).toHaveText('Sorted by name.');
  await t.locator('tr.plant').first().locator('td.said').click(); // beside the name, not on its link
  await expect(page).toHaveURL(/\/plants\/2026-0001$/);
});

test('r378b 2: a table to a screen reader; three columns on a phone, the number first on a desktop', async ({ page }) => {
  await serveSheets(page, SHEETS);
  await seed(page, [...place('ws', { name: 'Kitchen windowsill', type: 'windowsill', floorC: 5 }), ...SILL], 'r378bbbbbbbbb002');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/places/ws'); await ready(page);
  const table = page.getByRole('table', { name: "Beside each plant's habitat" });
  await expect(table).toHaveAttribute('aria-busy', 'false', { timeout: 20_000 });
  await expect(table.getByRole('columnheader', { name: 'Plant' })).toBeVisible();
  await expect(table.getByRole('rowheader', { name: /Golden pothos/ })).toBeVisible();
  await expect(table.getByRole('link', { name: 'Golden pothos' })).toHaveAttribute('href', '/plants/2026-0001');
  await expect(table.locator('thead th.no')).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  // At 320 px with 200% text too.
  await page.setViewportSize({ width: 320, height: 700 });
  const big = await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  expect(await page.locator('#space-table').evaluate((e) => [...e.querySelectorAll('*')].filter((x) => x.getBoundingClientRect().right > innerWidth + 1).map((x) => x.tagName + '.' + x.className))).toEqual([]);
  await big.evaluate((e) => (e as Element).remove());
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(table.locator('thead th.no')).toBeVisible();
  const fig = table.locator('tr.plant').first().locator('td.fig');
  expect((await fig.locator('.s').boundingBox())!.x).toBeGreaterThan((await fig.boundingBox())!.x + 20); // beside its figure
});

test('r378b 3: no figure set: one line and its control @phone', async ({ page }) => {
  await seed(page, [...place('ws', { name: 'Kitchen windowsill', type: 'windowsill' }), ...SILL], 'r378bbbbbbbbb003');
  await page.goto('/places/ws'); await ready(page);
  await expect(page.locator('#space-table-ask')).toHaveText("Set this space's coldest night to see it beside each plant's habitat.");
  await expect(page.locator('#space-table table')).toHaveCount(0);
  await page.locator('#space-table-ask button').click();
  await expect(page.locator('#e-floor')).toBeFocused();
});

test('r378b 4: nothing under the table moves as the species pages answer @phone', async ({ page }) => {
  let go!: () => void;
  const gate = new Promise<void>((r) => (go = r));
  await seed(page, [...place('ws', { name: 'Kitchen windowsill', type: 'windowsill', floorC: 5 }), ...SILL], 'r378bbbbbbbbb004');
  await serveSheets(page, SHEETS, gate);
  await page.goto('/places/ws'); await ready(page);
  const t = page.locator('#space-table');
  await t.scrollIntoViewIfNeeded();
  await expect(t.locator('tr.plant')).toHaveCount(6);
  await expect(t).toContainText('Reading the species pages…');
  await page.evaluate(() => document.fonts.ready);
  const y = () => page.locator('.spacerows').evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY));
  const before = await y();
  go();
  await expect(t.locator('table')).toHaveAttribute('aria-busy', 'false', { timeout: 20_000 });
  await expect(t.locator('tr.plant')).toHaveCount(6);
  expect(Math.abs((await y()) - before), 'the rows under the plants').toBeLessThanOrEqual(2);
});

test('r378b 5: a light figure too: two chips, a day beside a day', async ({ page }) => {
  await serveSheets(page, SHEETS);
  await seed(page, [...place('ws', { name: 'Kitchen windowsill', type: 'windowsill', floorC: 5, ppfd: 200, lightHours: 12 }), ...SILL], 'r378bbbbbbbbb005');
  await page.goto('/places/ws'); await ready(page);
  const t = page.locator('#space-table'), chips = t.locator('.chipbtn');
  await expect(chips).toHaveText(['Coldest night', 'Light']);
  await chips.nth(1).click();
  await expect(chips.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(t.locator('table')).toHaveAttribute('aria-busy', 'false', { timeout: 20_000 });
  await expect(t.locator('#space-table-mine')).toContainText(/Its light: 8\.6\smol\/m²\/day, 200\sµmol\/m²\/s held for 12\sh/);
  expect((await rowsOf(page))[0]).toMatch(/20\.0 June 11\.4 less$/);
  await expect(t.locator('#space-table-source')).toContainText('CHELSA · read 1 December 2026');
});

test('r378b 6: a garden: month beside month, by the one-degree square alone', async ({ page }) => {
  // A square's tile, every cell the same: nights of 8 °C, and −3.4 °C in January.
  const cell = new Int16Array(36).fill(200); for (let m = 0; m < 12; m++) cell[12 + m] = m ? 80 : -34;
  const tile = new Int16Array(400 * 36); for (let i = 0; i < 400; i++) tile.set(cell, i * 36);
  const asked: string[] = [];
  await page.route('**/api/site-climate**', async (route) => { asked.push(new URL(route.request().url()).search); await route.fulfill({ status: 200, contentType: 'application/octet-stream', body: gzipSync(Buffer.from(tile.buffer)) }); });
  await serveSheets(page, SHEETS);
  await seed(page, [...place('gd', { name: 'Garden', type: 'garden', lat: 40.44, lon: -79.99 }), ...place('cf', { name: 'Frame', type: 'coldframe', parentId: 'gd' }), ...plant('p1', '2026-0001', 'gd', 'Crassula ovata'), ...plant('p2', '2026-0002', 'cf', 'Lithops lesliei')], 'r378bbbbbbbbb006');
  await page.goto('/places/gd'); await ready(page);
  const t = page.locator('#space-table');
  await expect(t.locator('table')).toHaveAttribute('aria-busy', 'false', { timeout: 20_000 });
  await expect(t.locator('#space-table-mine')).toHaveText(/^\s*Its coldest month, January: −3\.4\s°C average nightly low \(CHELSA V2\.1, 1981–2010\)\s*$/);
  expect((await rowsOf(page))[0]).toMatch(/Crassula ovata 6\.0 °C July 9\.4 °C colder$/);
  expect((await rowsOf(page))[1]).toMatch(/Lithops lesliei in Frame, which is not outdoors$/);
  expect(asked).toEqual(['?sq=40,-80']);
});

test('r378b 7: a species page not reached is said, and asked again', async ({ page }) => {
  let down = true;
  await seed(page, [...place('ws', { name: 'Kitchen windowsill', type: 'windowsill', floorC: 5 }), ...plant('p1', '2026-0001', 'ws', 'Copiapoa cinerea')], 'r378bbbbbbbbb007');
  await page.route('**/api/sheets**', (route) => (down ? route.abort() : route.continue()));
  await page.goto('/places/ws'); await ready(page);
  await expect(page.locator('#space-table-unread')).toContainText('1 not compared: the species pages did not answer', { timeout: 20_000 });
  expect((await rowsOf(page))[0]).toMatch(/its species page was not reached$/);
  down = false;
  await page.locator('#space-table-unread button').click();
  await expect(page.locator('#space-table tr.plant').first()).toContainText('1.2 °C colder', { timeout: 20_000 });
});
