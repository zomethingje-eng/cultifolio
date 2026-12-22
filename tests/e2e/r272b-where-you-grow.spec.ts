/**
 * Round 272 (docs/REVIEW-ROUND-272.md; UX-5 5.1 and amendment 8, board 28), on Copiapoa cinerea's page in the test corpus.
 * "Where you grow" is set on the plant's page, in a sheet. Proves:
 *
 * 1. On a phone with the sections closed: no script the page has fetched holds the sheet until "Add a windowsill ›" asks
 *    for it, and then one does; the link opens the sheet at that kind, without leaving the page; Save waits for the
 *    least; the foot names the space; Save closes the sheet, the year section opens with Windowsill under "Compare with"
 *    and the comparison drawn; a toast says what was saved, and Undo removes the space.
 * 2. Under lights with the hours alone: saved as a shelf named Lights, shown as Under lights, the day-length line drawn.
 * 3. A cold frame held by a heater, with the frost watch's line; the first view lists the reader's own spaces first, and
 *    picking one shows it with no form.
 * 4. Escape closes the sheet with nothing saved, and focus returns to the link that opened it.
 * 5. Outdoors: a place found by name is the location; the comparison is Outdoors; Undo takes the location back.
 * 6. "Set it beside where you grow" (round 359, in place of round 269's compare row, which opened the sheet at its first
 *    view) opens it at the kind chosen, rather than going to Cultivation.
 *
 * On da54ee79 (main 7a858a9c for test 6, whose row came with round 269): every test FAILED (the links went to /places, where a space is made with a name, a kind and a parent,
 * and nothing led back to the plant).
 */
import { test, expect, type Page } from '@playwright/test';
import { gzipSync } from 'node:zlib';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { expectLens } from './helpers/lens';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });
const SLUG = '/species/copiapoa-cinerea';
const DAY = 86_400_000;
const space = (id: string, f: Record<string, unknown>): Row[] => Object.entries(f).map(([k, v]) => ['location', id, k, v] as Row);
async function seed(page: Page, rows: Row[]) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, rows, Date.now() - 5 * DAY, 'r272bbbbbbbbb001');
}
/** r126b's tile: nights of 3 °C in November to March and 10 °C otherwise, days 12 °C, 50 mm of rain a month. */
function tile(): Buffer {
  const b = Buffer.alloc(20 * 20 * 36 * 2);
  for (let c = 0; c < 400; c++) for (let m = 0; m < 12; m++) {
    const at = c * 72;
    b.writeInt16LE(120, at + m * 2);
    b.writeInt16LE([0, 1, 2, 10, 11].includes(m) ? 30 : 100, at + (12 + m) * 2);
    b.writeInt16LE(50, at + (24 + m) * 2);
  }
  return gzipSync(b);
}
/**
 * The page's scripts as Playwright sees them requested (the page's own resource timings stop at 250 entries, which a
 * species page passes in Chromium), and which of them hold the sheet (its town search's id).
 */
function scriptLog(page: Page): string[] {
  const urls: string[] = [];
  page.on('request', (r) => { if (r.resourceType() === 'script' || /\.js(\?|$)/.test(r.url())) urls.push(r.url()); });
  return urls;
}
const holding = (page: Page, urls: string[]) => page.evaluate(async (us) => (await Promise.all(us.map(async (u) => ((await (await fetch(u)).text()).includes('where-town-q') ? u : null)))).filter(Boolean), urls);
const sheet = (page: Page) => page.locator('dialog.sheet[aria-labelledby="where-h"]');
/** Growing it's panel link, on a page whose sections may be closed: Cultivation opened first where it is. */
async function addLink(page: Page, id: string) {
  const fold = page.locator('details[data-fold="s-cultivation"]');
  if (!(await fold.evaluate((d) => (d as HTMLDetailsElement).open))) await fold.locator('> summary').click();
  const a = page.locator(`#${id}`);
  await expect(a).toHaveText(/^Add /); // the collection is open: the link names its kind
  return a;
}

test.describe('r272b 1, the phone with its sections closed', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('r272b 1: a windowsill set in the sheet, shown on the year, and undone @phone', async ({ page }) => {
    const log = scriptLog(page);
    await page.goto(SLUG); await ready(page);
    const a = await addLink(page, 'gp-add-ws');
    await expect(a).toHaveAttribute('href', '/places'); // the page without scripts keeps its link
    const before = [...log];
    expect(await holding(page, before), 'a script loaded before the ask holds the sheet').toEqual([]);
    await a.click();
    const s = sheet(page);
    await expect(s).toBeVisible();
    const after = log.filter((u) => !before.includes(u));
    expect(await holding(page, after), 'the ask loads the sheet').toHaveLength(1);
    await expect(page).toHaveURL(new RegExp(`${SLUG}$`));
    await expect(s.locator('h2')).toHaveText('A windowsill');
    await expect(page.locator('#where-save')).toBeDisabled();
    await expect(page.locator('#where-foot')).toHaveText('Saved as a space named “Windowsill”, on this device. Rename it under My plants › Spaces.');
    await expect(s).toContainText('A figure you leave empty is left out of the comparison. Nothing is assumed in its place.');
    await page.locator('#where-hours').fill('10');
    await expect(page.locator('#where-save')).toBeDisabled(); // the hours alone are not enough (a reading alone is, since round 359)
    await page.locator('#where-hours').fill('');
    await page.locator('#where-temp').fill('8');
    await page.locator('#where-save').click();
    await expect(s).toBeHidden();
    await expect(page.locator('details[data-fold="s-climate"]')).toHaveAttribute('open', '');
    await expectLens(page, 'Windowsill');
    await expect(page.locator('#lens-nights')).toContainText('8.0 °C');
    const toast = page.locator('.toast');
    await expect(toast).toContainText('Saved: Windowsill, coldest 8.0 °C.');
    await toast.getByRole('button', { name: 'Undo' }).click();
    await expect(page.locator('#lens-ask')).toBeVisible();
    await expect(page.locator('#growing-windowsill .pwho')).toHaveText('No windowsill yet');
  });
});

test('r272b 2: under lights with the hours alone is a lamp @phone', async ({ page }) => {
  await page.goto(SLUG); await ready(page);
  await (await addLink(page, 'gp-add-lt')).click();
  await expect(sheet(page).locator('h2')).toHaveText('Under lights');
  await page.locator('#where-hours').fill('14');
  await expect(page.locator('#where-foot')).toContainText('named “Lights”');
  await page.locator('#where-save').click();
  await expect(sheet(page)).toBeHidden();
  await expectLens(page, 'Under lights');
  await expect(page.locator('#lens-day')).toContainText('Its day length runs');
  await expect(page.locator('.toast')).toContainText('Saved: Lights, lamp on 14 h.');
  await expect(page.locator('#growing-lights .pwho')).toContainText('Lights');
});

test('r272b 3: a cold frame held by a heater; the first view lists your own spaces first', async ({ page }) => {
  await seed(page, space('ws', { name: 'Kitchen sill', type: 'windowsill', floorC: 12 }));
  await page.goto(SLUG); await ready(page);
  await (await addLink(page, 'gp-add-gh')).click();
  const s = sheet(page);
  await expect(s.locator('#where-frost')).toContainText('frost watch');
  await s.getByLabel('Cold frame').check();
  await s.getByLabel('Held there by a heater').check();
  await page.locator('#where-temp').fill('5');
  await expect(page.locator('#where-foot')).toContainText('named “Cold frame”');
  await page.locator('#where-save').click();
  await expect(s).toBeHidden();
  await expectLens(page, 'Greenhouse');
  await expect(page.locator('.toast')).toContainText('Saved: Cold frame, held at 5.0 °C by a heater.');
  // Again, from a kind back to the first view: the reader's spaces first, then the four kinds.
  await (await addLink(page, 'gp-add-lt')).click();
  await s.getByRole('button', { name: '‹ Where you grow' }).click();
  await expect(s.locator('#where-yours .row b')).toHaveText(['Cold frame', 'Kitchen sill']); // in My plants' order
  await expect(s.locator('#where-kinds .row b')).toHaveText(['Outdoors', 'A greenhouse or cold frame', 'A windowsill', 'Under lights']);
  await s.locator('#where-yours .row', { hasText: 'Kitchen sill' }).click();
  await expect(s).toBeHidden();
  await expectLens(page, 'Windowsill');
  await expect(page.locator('#lens-nights')).toContainText('12.0 °C');
});

test('r272b 4: Escape closes it, nothing saved, focus back on the link', async ({ page }) => {
  await page.goto(SLUG); await ready(page);
  const a = await addLink(page, 'gp-add-ws');
  await a.focus();
  await page.keyboard.press('Enter');
  await expect(sheet(page)).toBeVisible();
  await page.locator('#where-temp').fill('8');
  await page.keyboard.press('Escape');
  await expect(sheet(page)).toBeHidden();
  await expect(a).toBeFocused();
  await expect(page.locator('#growing-windowsill .pwho')).toHaveText('No windowsill yet');
});

test('r272b 5: Outdoors, a place found by name; Undo takes the location back', async ({ page }) => {
  await page.route('**/api/site-climate?**', (r) => r.fulfill({ status: 200, contentType: 'application/gzip', body: tile() }));
  await page.route('**/api/place?**', (r) => r.fulfill({ json: { q: 'Kew', places: [{ name: 'Kew, London Borough of Richmond upon Thames, England, United Kingdom', lat: 51.479, lon: -0.296 }], credit: 'Places from OpenStreetMap (© OpenStreetMap contributors, ODbL), through Nominatim' } }));
  await page.goto(SLUG); await ready(page);
  await (await addLink(page, 'gp-add-ws')).click();
  const s = sheet(page);
  await s.getByRole('button', { name: '‹ Where you grow' }).click();
  await s.locator('#where-kinds .row[data-kind=outdoors]').click();
  await expect(s).toContainText('For this comparison, only the one-degree square around it is asked of this site.');
  await page.locator('#where-town-q').fill('Kew');
  await s.getByRole('button', { name: 'Find' }).click();
  await s.locator('#where-town-list button').first().click();
  await expect(s).toBeHidden();
  await expectLens(page, 'Outdoors');
  await expect(page.locator('#lens-nights')).toContainText("Your coldest month's average night, 3.0 °C");
  const toast = page.locator('.toast');
  await expect(toast).toContainText(/^Saved: your location, Kew/);
  await toast.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('#lens-card')).toContainText('Set your location');
  await expect(page.locator('#growing-outdoors .pwho')).toHaveText('No location set on this device');
});

test('r272b 6: a choice of "Set it beside where you grow" opens the sheet at its kind, and the page stays where it is', async ({ page }) => {
  await page.goto(SLUG); await ready(page);
  await addLink(page, 'gp-add-ws'); // Growing it is drawn, so the sheet's host is mounted
  await page.locator('#set-beside [data-kind=windowsill]').click();
  const s = sheet(page);
  await expect(s).toBeVisible();
  await expect(s.locator('h2')).toHaveText('A windowsill');
  expect(new URL(page.url()).hash).toBe(''); // not sent to #s-cultivation
  await page.keyboard.press('Escape');
  await expect(s).toBeHidden();
});
