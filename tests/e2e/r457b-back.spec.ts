/**
 * Round 457 (an outside review), Back and what a page keeps, in the browser. Proves:
 *
 * 1. "A climate like yours": Back from a plant is the town, its lists, its tick and the place in the list as left, with no town or list
 *    asked again and nothing in the address; a held location does not take the town's part.
 * 2. The first filter ticked on a genus's page is a step of its own: Back is that page. On a phone the filter sheet stays up, on the box
 *    that was ticked; on a wide page the box keeps the focus and its height on the screen.
 * 3. My plants: Back from a plant is the place in the list it was opened from.
 * 4. The results page's box says the address's words after Back, and keeps words typed on while a search is on its way.
 * 5. On a phone, Back closes the search panel and stays; its Search button keeps the search among the recent; a row chosen goes there, and
 *    one Back is the page it was chosen on.
 * 6. "‹" and the trail, on the one species of its genus, lead to the family.
 * 7. A chosen filter's "×" is no step for Back and moves no page, and the focus goes to what is left; List is remembered on the device.
 *
 * On 8e20cde1: 1 to 7 FAILED (an empty page; Back left the genus's page and the sheet was shut; the head of the list; the second words; Back
 * left the page; the genus's address, which sends back; a step more and the head of the page, and Tiles again).
 */
import { test, expect, type Page } from '@playwright/test';
import { gzipSync } from 'node:zlib';
import { ready } from './helpers/smoke';
import { inject, type Row } from './helpers/inject';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });
const y = (page: Page) => page.evaluate(() => Math.round(scrollY));
const steps = (page: Page) => page.evaluate(() => history.length);
const back = (page: Page) => page.evaluate(() => history.back());
const PHONE = { width: 390, height: 844 }, WIDE = { width: 1280, height: 800 };

test('r457b 1: a climate like yours is as it was left', async ({ page }) => {
  const b = Buffer.alloc(20 * 20 * 72);
  for (let c = 0; c < 400; c++) for (let m = 0; m < 12; m++) { b.writeInt16LE(m === 0 ? 224 : 180, c * 72 + m * 2); b.writeInt16LE(m === 6 ? 95 : 130, c * 72 + (12 + m) * 2); b.writeInt16LE([4, 3, 5, 5, 7, 13, 10, 5, 5, 5, 5, 5][m], c * 72 + (24 + m) * 2); }
  await page.addInitScript(() => localStorage.setItem('cultifolio.frost.site', JSON.stringify({ lat: 36.6, lon: -121.9, name: 'Monterey', place: 'Monterey, California, United States' })));
  await page.route('**/api/site-climate?**', (r) => r.fulfill({ status: 200, contentType: 'application/gzip', body: gzipSync(b) }));
  await page.route('**/api/place?**', (r) => r.fulfill({ json: { places: [{ name: 'Taltal, Antofagasta Region, Chile', lat: -25.4, lon: -70.45 }] } }));
  await page.setViewportSize({ width: 390, height: 500 });
  await page.goto('/climate-like-yours'); await ready(page);
  await page.locator('#like-change').click();
  await page.locator('#like-town-q').fill('Taltal');
  await page.locator('form.town button').click();
  await page.getByRole('button', { name: /Taltal/ }).first().click();
  await expect(page.locator('#town-h')).toContainText('Taltal');
  await expect(page.locator('#like-a')).toContainText('native to Chile North');
  await page.locator('#like-own').check();
  const row = page.locator('#like-a tbody a[href^="/species/"]').first();
  await expect(page.locator('#like-a .note').first()).toContainText('native to Chile North');
  await row.scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollTo(0, Math.max(200, scrollY)));
  await expect.poll(() => y(page)).toBeGreaterThan(150);
  const was = await y(page);
  await row.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/species\//);
  const asked: string[] = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (/^\/api\/(place|climate-like)/.test(u.pathname)) asked.push(u.pathname); });
  await back(page);
  await expect(page).toHaveURL(/\/climate-like-yours$/);
  await expect(page.locator('#town-h')).toContainText('Taltal');
  await expect(page.locator('#like-own')).toBeChecked();
  await expect(row).toBeVisible();
  await expect.poll(async () => Math.abs((await y(page)) - was)).toBeLessThan(120);
  expect(asked).toEqual([]);
});

test('r457b 2: the first filter on a genus\'s page is a step, and the sheet and the place go on', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/genus/copiapoa'); await ready(page);
  await page.locator('.phonebar .filters').click();
  const box = page.locator('dialog[open] #bv-rail input[type=checkbox]').first();
  await expect(box).toBeVisible();
  const [name, value] = [await box.getAttribute('name'), await box.getAttribute('value')];
  await box.click();
  await expect(page).toHaveURL(/\/browse\?/);
  await expect(page.locator('dialog.sheet[open]')).toBeVisible();
  const same = page.locator(`dialog[open] #bv-rail input[name="${name}"][value="${value}"]`);
  await expect(same).toBeChecked();
  await expect(same).toBeFocused();
  await expect(same).toBeInViewport();
  await expect.poll(() => page.locator('body').getAttribute('data-sveltekit-replacestate')).not.toBeNull(); // the sheet's step is in the history
  await back(page);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page).toHaveURL(/\/browse\?/);
  await back(page);
  await expect(page).toHaveURL(/\/genus\/copiapoa$/);

  await page.setViewportSize(WIDE);
  await page.goto('/genus/copiapoa'); await ready(page);
  const wide = page.locator('#bv-rail input[type=checkbox]:visible').first();
  await wide.focus();
  const at = (await wide.boundingBox())!.y;
  const key = await wide.evaluate((e) => [(e as HTMLInputElement).name, (e as HTMLInputElement).value]);
  await page.keyboard.press('Space');
  await expect(page).toHaveURL(/\/browse\?/);
  const now = page.locator(`#bv-rail input[name="${key[0]}"][value="${key[1]}"]`);
  await expect(now).toBeFocused();
  // As high as the page lets it stand: at the head of the page there is no scroll to take.
  await expect.poll(async () => { const d = (await now.boundingBox())!.y - at; return Math.abs(d) < 4 || (await y(page)) === 0; }).toBe(true);
  await back(page);
  await expect(page).toHaveURL(/\/genus\/copiapoa$/);
});

test('r457b 3: My plants comes back to the place in the list', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  const rows: Row[] = Array.from({ length: 60 }, (_, i) => Object.entries({ acc: `2026-${String(i + 1).padStart(4, '0')}`, taxonName: `Copiapoa plantnumber${i}`, status: 'growing', nameKind: 'species' }).map(([f, v]) => ['accession', `p${i}`, f, v] as Row)).flat();
  await inject(page, rows, Date.now() - 86_400_000, 'r457baaaaaaaa003');
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('.rows > *')).toHaveCount(60);
  await page.locator('.rows > *').nth(40).scrollIntoViewIfNeeded();
  await expect.poll(() => y(page)).toBeGreaterThan(800);
  const was = await y(page);
  await page.locator('.rows > * a[href^="/plants/"]:visible').nth(40).evaluate((a) => { (a as HTMLElement).focus({ preventScroll: true }); (a as HTMLElement).click(); });
  await expect(page).toHaveURL(/\/plants\/\d{4}-/);
  await expect(page.locator('h1')).toContainText('Copiapoa');
  await back(page);
  await expect(page).toHaveURL(/\/plants$/);
  await expect(page.locator('.rows > *')).toHaveCount(60);
  await expect.poll(async () => Math.abs((await y(page)) - was)).toBeLessThan(80);
  // Loaded afresh, the collection opens after the router has put the page back.
  await page.evaluate(() => location.reload()); await ready(page);
  await expect(page.locator('.rows > *')).toHaveCount(60);
  await expect.poll(async () => Math.abs((await y(page)) - was)).toBeLessThan(80);
});

test('r457b 4: the results page\'s box says what its results are of', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await page.goto('/search?q=copiapoa'); await ready(page);
  const box = page.locator('#search-again');
  await box.fill('welwitschia');
  await expect(page.locator('#search-again-all')).toContainText('welwitschia');
  await page.locator('#search-again-all').click();
  await expect(page).toHaveURL(/q=welwitschia/);
  await expect(box).toHaveValue('welwitschia');
  await back(page);
  await expect(page).toHaveURL(/q=copiapoa/);
  await expect(box).toHaveValue('copiapoa');
  await expect(page.locator('h1')).toContainText('copiapoa');
  let let_ = () => {};
  const held = new Promise<void>((k) => { let_ = k; });
  await page.route('**/search/__data.json**', async (r) => { await held; await r.continue(); });
  await box.fill('refusia');
  await expect(page.locator('#search-again-all')).toContainText('refusia');
  await page.locator('#search-again-all').click();
  await box.fill('refusia te');
  let_();
  await expect(page).toHaveURL(/q=refusia$/);
  await expect(page.locator('h1')).toContainText('refusia');
  await expect(box).toHaveValue('refusia te'); // typed on while the search was on its way
});

test('r457b 5: Back closes the phone\'s search panel', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/about'); await ready(page);
  await page.goto('/genus/copiapoa'); await ready(page);
  const open = page.locator('#topbar a.searchicon'), input = page.locator('#topbar .site-search input[role=combobox]');
  await open.click();
  await expect(input).toBeFocused();
  await expect.poll(() => page.locator('body').getAttribute('data-sveltekit-replacestate')).not.toBeNull();
  await back(page);
  await expect(input).toBeHidden();
  await expect(page).toHaveURL(/\/genus\/copiapoa$/);
  // Its Search button: the results page, and the words among the recent searches.
  await open.click();
  await input.fill('welwitschia');
  await page.locator('#topbar').getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page).toHaveURL(/\/search\?q=welwitschia/);
  expect(await page.evaluate(() => localStorage.getItem('cultifolio.recentSearches'))).toContain('welwitschia');
  await back(page);
  await expect(page).toHaveURL(/\/genus\/copiapoa$/);
  await expect(input).toBeHidden();
  await expect(page.locator('h1')).toContainText('Copiapoa'); // the page itself, not its address alone: a page that arrives closes the panel
  // A row: there, and one Back here.
  await open.click();
  await input.fill('welwitschia mirabilis');
  await page.locator('#topbar a[role=option][href="/species/welwitschia-mirabilis"]').click();
  await expect(page).toHaveURL(/\/species\/welwitschia-mirabilis$/);
  await back(page);
  await expect(page).toHaveURL(/\/genus\/copiapoa$/);
});

test('r457b 6: the one species of its genus leads up to the family', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/species/welwitschia-mirabilis'); await ready(page);
  await expect(page.locator('#topbar a[aria-label="Back"]')).toHaveAttribute('href', '/family/welwitschiaceae');
  await expect(page.locator('#topbar a[href^="/genus/"]')).toHaveCount(0);
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await expect(page.locator('#topbar a[aria-label="Back"]')).toHaveAttribute('href', '/genus/copiapoa');
});

test('r457b 7: a filter\'s × is no step and moves no page; List is remembered', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 420 });
  await page.goto('/about'); await ready(page);
  await page.goto('/browse?g=copiapoa&group=arid'); await ready(page);
  const pills = page.locator('.bv .pills li:not(.clear) a');
  const n = await pills.count();
  expect(n).toBe(2);
  await page.evaluate(() => scrollTo(0, 60));
  await expect.poll(() => y(page)).toBe(60);
  const len = await steps(page), href = await pills.first().getAttribute('href');
  await pills.first().evaluate((a) => (a as HTMLElement).focus({ preventScroll: true }));
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => location.pathname + location.search)).toBe(href);
  await expect(pills).toHaveCount(n - 1);
  expect(await steps(page)).toBe(len);
  expect(await y(page)).toBe(60);
  await expect(pills.first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(pills).toHaveCount(0);
  await expect(page.locator('.bv .count')).toBeFocused();
  expect(await steps(page)).toBe(len);
  await back(page);
  await expect(page).toHaveURL(/\/about$/);

  await page.goto('/browse'); await ready(page);
  await expect(page.locator('table.list')).toHaveCount(0);
  await page.locator('.bv').getByRole('link', { name: 'List', exact: true }).filter({ visible: true }).first().click();
  await expect(page.locator('table.list')).toBeVisible();
  await page.goto('/genus/copiapoa'); await ready(page);
  await expect(page.locator('table.list')).toBeVisible();
  await expect(page.locator('.bv').getByRole('link', { name: 'List', exact: true }).filter({ visible: true }).first()).toHaveAttribute('aria-current', 'page');
  await page.locator('.bv').getByRole('link', { name: 'Tiles', exact: true }).filter({ visible: true }).first().click();
  await expect(page.locator('table.list')).toHaveCount(0);
  await page.reload(); await ready(page);
  await expect(page.locator('table.list')).toHaveCount(0);
});
