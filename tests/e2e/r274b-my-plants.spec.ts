/**
 * Round 274 (docs/REVIEW-ROUND-274.md; UX-5 6.1, board 29): My plants in the new order. Proves:
 *
 * 1. The first visit, nothing added, on a phone: the lead with the sync clause; one main action, "Add your first plant",
 *    with its time under it, and no second "Add a plant" in the head; the example's card directly under it, on the first
 *    screen (it stood 713 px down); then the other ways to start (a photo walk and an import, neither marked primary)
 *    and what you get.
 * 2. With plants, on a phone: the head counts growing plants and spaces; a line leads to Today with what Today counts
 *    and where, and Today says the same; each row has a camera tile and never the species photograph (with the
 *    reference's photographs switched on), its number, its name and one line "{space} · {watered}", the watered words
 *    first for a plant past its rhythm; sort, space and the views share one row, the filters a funnel at the end of the
 *    search's row (named "Filter" to a screen reader); "Select several" is at the
 *    list's foot and opens the selection with "Done selecting" focused.
 * 3. On a desktop: a left column lists the spaces (inner ones indented) and the states, in place of the chips and the
 *    space select; choosing a space there holds the list to it, in the address; the rows are columns, the space with its
 *    parent.
 * 4. With nothing to look at, there is no line to Today.
 *
 * On da54ee79: every test FAILED (no #first-add, no #look-today, the species photograph in the rows, Select on the
 * controls' row, no left column).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';

test.use({ locale: 'en-GB', serviceWorkers: 'block' });
const DAY = 86_400_000;
const ago = (n: number) => { const d = new Date(Date.now() - n * DAY); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const plant = (id: string, no: string, loc: string, more: Record<string, unknown> = {}): Row[] =>
  Object.entries({ acc: no, taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', locationId: loc, ...more }).map(([f, v]) => ['accession', id, f, v] as Row);
let ev = 0;
const water = (acc: string, d: string): Row[] => { const id = `ev${++ev}r274`; return [['event', id, 'acc', acc], ['event', id, 'd', d], ['event', id, 't', 'water']]; };
const place = (id: string, f: Record<string, unknown>): Row[] => Object.entries(f).map(([k, v]) => ['location', id, k, v] as Row);
/** A windowsill watered every 7 days, a greenhouse with a bench in it; one plant past its rhythm, one not. */
const ROWS = (dueDays: number): Row[] => [
  ...place('w1', { name: 'Kitchen windowsill', type: 'windowsill', indoor: true, waterDays: 7, sort: 2 }),
  ...place('g1', { name: 'Greenhouse', type: 'greenhouse', sort: 1 }),
  ...place('b1', { name: 'Bench 1', type: 'bench', parentId: 'g1', sort: 1 }),
  ...plant('p1', '2026-0001', 'w1', { taxonName: 'Crassula ovata' }), ...water('p1', ago(dueDays)),
  ...plant('p2', '2026-0002', 'b1'), ...water('p2', ago(2))
];
async function open(page: Page, rows: Row[], writer: string) {
  await page.addInitScript(() => { try { localStorage.setItem('cultifolio.prefs', JSON.stringify({ referencePhotos: true })); sessionStorage.setItem('cultifolio.backupNudgeHidden', '1'); } catch { /* fine */ } });
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, rows, Date.now() - 60 * DAY, writer);
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('a.accrow')).toHaveCount(2, { timeout: 20_000 });
}
const top = async (page: Page, sel: string) => (await page.locator(sel).first().boundingBox())!.y;

test('r274b 1: the first visit, one main action and the example under it @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('#first-ways')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.phead .secsub')).toHaveText('A record of your own: plants, spaces, seed batches and a log. Kept on this device unless you turn on sync. No account is needed.');
  await expect(page.locator('.phead a[href="/plants/new"]')).toHaveCount(0);
  await expect(page.locator('#first-add')).toHaveText('Add your first plant');
  await expect(page.locator('#first-add')).toHaveAttribute('href', '/plants/new');
  await expect(page.locator('.firstadd')).toContainText('Type its name. Half a minute.');
  await expect(page.locator('#example-card h2')).toHaveText('See it with plants in it');
  await expect(page.locator('#example-card')).toContainText('An example collection of 12 plants in 4 spaces. It is kept apart from your own, and leaving deletes it.');
  const ex = (await page.locator('#example-card #try-sample').boundingBox())!;
  expect(ex.y + ex.height, 'the example button on the first screen').toBeLessThanOrEqual(844);
  await expect(page.locator('#first-ways a.way .t')).toHaveText(['Photo walk', 'Import a list']);
  await expect(page.locator('#first-ways a.way.pri')).toHaveCount(0);
  const order = [await top(page, '#first-add'), await top(page, '#example-card'), await top(page, '#first-ways a.way'), await top(page, '#first-ways .gets')];
  expect(order, 'main action, example, other ways, what you get').toEqual([...order].sort((a, b) => a - b));
});

test('r274b 2: with plants on a phone, the head, the line to Today and the rows @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, ROWS(9), 'r274bbbbbbbbb002');
  await expect(page.locator('.phead .fullcount')).toHaveText('2 growing · 3 spaces');
  const line = page.locator('#look-today');
  await expect(line).toHaveText(/^1 to look at today · Kitchen windowsill/);
  await expect(line).toHaveAttribute('href', '/today');
  const r1 = page.locator('li.accline', { hasText: '2026-0001' });
  await expect(r1.locator('.me .wdue')).toHaveText('watered 9 d ago');
  await expect(r1.locator('.me')).toContainText('watered 9 d ago · Kitchen windowsill');
  await expect(page.locator('li.accline', { hasText: '2026-0002' }).locator('.me')).toContainText('Bench 1 · watered 2 d ago');
  await expect(page.locator('.rows .im svg.cam')).toHaveCount(2);
  await expect(page.locator('.rows img')).toHaveCount(0); // the species photograph is not used here
  const row = await Promise.all(['#plants-sort', '#plants-space', '.listbar .viewsw'].map((s) => top(page, s)));
  expect(Math.max(...row) - Math.min(...row), 'one row of controls').toBeLessThan(12);
  const q = (await page.locator('#plants-q').boundingBox())!, f = (await page.locator('#plant-filters > summary').boundingBox())!;
  expect(Math.abs(q.y + q.height / 2 - (f.y + f.height / 2)), 'the filters at the end of the search row').toBeLessThan(6);
  await expect(page.locator('#plant-filters > summary')).toHaveAccessibleName('Filter');
  await expect(page.locator('.listbar #select-toggle')).toHaveCount(0);
  const sel = page.locator('.listfoot #select-toggle');
  await expect(sel).toHaveText('Select several');
  await sel.click();
  await expect(page.locator('#select-toggle')).toHaveText('Done selecting');
  await expect(page.locator('#select-toggle')).toBeFocused();
  await page.locator('#select-toggle').click();
  await line.click();
  await expect(page).toHaveURL(/\/today$/);
  await expect(page.locator('#today-count')).toContainText('1 plant to look at in 1 space');
});

test('r274b 3: on a desktop, the left column and the columns', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, ROWS(9), 'r274bbbbbbbbb003');
  const side = page.locator('#plants-side');
  await expect(side).toBeVisible();
  await expect(page.locator('.plantstools .showrow')).toBeHidden();
  await expect(page.locator('#plants-space')).toBeHidden();
  const names = side.locator('ul').first().locator('button');
  await expect(names).toHaveText(['All spaces2', 'Greenhouse1', 'Bench 11', 'Kitchen windowsill1']);
  const pad = await side.locator('li', { hasText: 'Bench 1' }).evaluate((e) => parseFloat(getComputedStyle(e).paddingLeft));
  expect(pad, 'an inner space indented').toBeGreaterThan(0);
  await expect(side.getByRole('button', { name: /^Growing/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.rowhead')).toBeVisible();
  await expect(page.locator('li.accline', { hasText: '2026-0002' }).locator('.csp')).toHaveText(/Greenhouse › Bench 1$/);
  await side.getByRole('button', { name: /^Kitchen windowsill/ }).click();
  await expect(page.locator('a.accrow')).toHaveCount(1);
  await expect(page).toHaveURL(/[?&]place=w1\b/);
});

test('r274b 4: nothing to look at, no line to Today @phone', async ({ page }) => {
  await open(page, ROWS(3), 'r274bbbbbbbbb004');
  await expect(page.locator('.phead .fullcount')).toHaveText('2 growing · 3 spaces');
  await expect(page.locator('#look-today')).toHaveCount(0);
});
