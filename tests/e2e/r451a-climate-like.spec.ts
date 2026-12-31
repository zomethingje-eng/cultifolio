/**
 * r451a (round 451; the reviewer's replies 146 to 148, Design's replies 37 and 38): "A climate like yours".
 *
 * 1. A town found by name: its square alone is asked, its three figures stand over the list, and the list is asked by the figures and the
 *    region, never by the town or its position. Both lists, the row's figures and marks, "Native to <region> only".
 * 2. A held location is used at once; "Another place" asks again.
 * 3. A place at sea, a climate not reached and a list not had are each said, and none is said as an empty list.
 * 5. On a phone the heads and the town's figures stay in sight as the list scrolls, and nothing moves when they do (Design's reply 38).
 * 4. On a phone nothing runs off the side, and every link in a row is 44 px high.
 *
 * On 2f23036b: FAILED, every test (no such page).
 */
import { test, expect, type Page } from '@playwright/test';
import { gzipSync } from 'node:zlib';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });
/** A square whose every cell has nights of 9.5 °C, days of 22.4 °C and 72 mm a year, the most of it in June (the test copy's habitat). */
function tile(sea = false): Buffer {
  const rain = [4, 3, 5, 5, 7, 13, 10, 5, 5, 5, 5, 5], b = Buffer.alloc(20 * 20 * 72);
  for (let c = 0; c < 400; c++) for (let m = 0; m < 12; m++) { b.writeInt16LE(sea ? -32768 : m === 0 ? 224 : 180, c * 72 + m * 2); b.writeInt16LE(sea ? -32768 : m === 6 ? 95 : 130, c * 72 + (12 + m) * 2); b.writeInt16LE(sea ? -32768 : rain[m], c * 72 + (24 + m) * 2); }
  return gzipSync(b);
}
const climate = (page: Page, sea = false) => page.route('**/api/site-climate?**', (r) => r.fulfill({ status: 200, contentType: 'application/gzip', body: tile(sea) }));
const PLACE = { places: [{ name: 'Taltal, Antofagasta Region, Chile', lat: -25.4, lon: -70.45 }] };
const hold = (page: Page, lat: number, lon: number, place: string) => page.addInitScript(([la, lo, p]) => localStorage.setItem('cultifolio.frost.site', JSON.stringify({ lat: la, lon: lo, name: String(p).split(',')[0], place: p })), [lat, lon, place] as const);

test('r451a 1: a town by name, its figures, the two lists and what is sent', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/api/')) asked.push(u.pathname + u.search); });
  await climate(page);
  await page.route('**/api/place?**', (r) => r.fulfill({ json: PLACE }));
  await page.goto('/climate-like-yours'); await ready(page);
  await expect(page.locator('#like-what')).toContainText('A comparison of climates, not a list of what will grow there.');
  await page.locator('#like-town-q').fill('Taltal');
  await page.locator('form.town button').click();
  await page.getByRole('button', { name: /Taltal/ }).first().click();
  await expect(page.locator('#like-a .yours')).toContainText('9.5 °C');
  await expect(page.locator('#like-a .yours')).toContainText('22.4 °C');
  await expect(page.locator('#like-a .yours')).toContainText('72 mm');
  const a = page.locator('#like-a');
  await expect(a.locator('tbody tr')).toHaveCount(2);
  await expect(a).toContainText('native to Chile North');
  await expect(page.locator('#like-spread')).toHaveText('A plant from a climate like yours can spread there. Rows say where GloNAF reports a plant as naturalised in Chile North. Its lists for Chile North do not say which plants are invasive.');
  await expect(page.locator('#like-marks')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(/\bmatch|\bbest\b|will grow here/i);
  const own = page.locator('#like-own');
  await expect(page.locator('.own')).toHaveText('Native to Chile North only');
  await own.check();
  await expect(a.locator('.note').first()).toContainText('2 species native to Chile North.');
  const like = asked.filter((x) => x.startsWith('/api/climate-like')), squares = asked.filter((x) => x.startsWith('/api/site-climate'));
  expect(squares).toEqual(['/api/site-climate?sq=-26,-71']); // the square's corner, nothing finer
  expect(like.length).toBeGreaterThan(1);
  for (const x of like) expect(x).not.toMatch(/Taltal|-25\.4|70\.4/);
  await page.locator('#like-near > summary').click();
  await expect(page.locator('#like-near')).toContainText('Nights of the coldest month within 2.0 °C');
  await expect(page.locator('#like-near')).toContainText('If they do not look like where you live, choose a place nearby.');
});

test('r451a 2: a held location is used at once, and another can be asked for; GloNAF\'s word on a row', async ({ page }) => {
  await climate(page);
  await hold(page, 36.6, -121.9, 'Monterey, California, United States');
  await page.goto('/climate-like-yours'); await ready(page);
  await expect(page.locator('#town-h')).toHaveText('Monterey, California, United States');
  await expect(page.locator('#like-a')).toContainText('reported as invasive in California · GloNAF 2.02'); // the test copy's made-up entry
  await expect(page.locator('#like-a')).not.toContainText('native to California ·');
  await page.locator('#like-marks > summary').click();
  await expect(page.locator('#like-spread')).toContainText('Rows say where GloNAF reports a plant as naturalised or invasive in California. A row that says neither can still spread.');
  await page.locator('#like-change').click();
  await expect(page.locator('#like-held')).toHaveText('Use Monterey, California, United States');
});

test('r451a 3: the sea, a climate not reached and a list not had are said', async ({ page }) => {
  await hold(page, 36.6, -121.9, 'Monterey, California, United States');
  await climate(page, true);
  await page.goto('/climate-like-yours'); await ready(page);
  await expect(page.locator('#like-msg')).toContainText('it counts as sea');
  await expect(page.locator('#like-a')).toHaveCount(0);
  await page.unroute('**/api/site-climate?**');
  await page.route('**/api/site-climate?**', (r) => r.fulfill({ status: 503, body: '' }));
  await page.reload(); await ready(page);
  await expect(page.locator('#like-msg')).toContainText('was not reached just now');
  await page.unroute('**/api/site-climate?**'); await climate(page);
  await page.route('**/api/climate-like?**', (r) => r.fulfill({ status: 503, json: { error: 'The table of climates is not read just now' } }));
  await page.reload(); await ready(page);
  await expect(page.locator('#like-msg')).toContainText('The table of climates is not read just now');
  await expect(page.locator('#like-a')).toHaveCount(0);
});

test('r451a 4: on a phone the rows stay inside the page @phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await climate(page);
  await hold(page, -25.4, -70.45, 'Taltal, Antofagasta Region, Chile');
  await page.goto('/climate-like-yours'); await ready(page);
  await expect(page.locator('#like-a tbody tr')).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  for (const h of await page.locator('#like-a tbody th a, #like-near > summary, #like-change, .own').evaluateAll((l) => l.map((x) => x.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(43.9);
});

test('r451a 5: on a phone the heads and the town\'s figures stay in sight as the list scrolls, and nothing moves when they do @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await climate(page);
  await hold(page, -25.4, -70.45, 'Taltal, Antofagasta Region, Chile');
  await page.goto('/climate-like-yours'); await ready(page);
  const band = page.locator('#like-a thead'), first = page.locator('#like-a tbody tr').first();
  await expect(first).toBeVisible();
  await expect(band).toContainText('Taltal');
  await expect(first.locator('.low')).toBeHidden();
  // Enough rows to scroll by: the test copy has two.
  await page.locator('#like-a tbody').evaluate((b) => { for (let i = 0; i < 4; i++) for (const r of [...b.querySelectorAll('tr')].slice(0, 2)) b.appendChild(r.cloneNode(true)); });
  const at = async () => ({ band: (await band.boundingBox())!, row: await first.evaluate((e) => e.getBoundingClientRect().top + scrollY) });
  const before = await at();
  await page.evaluate((y) => scrollTo(0, y), before.band.y + 200);
  const bar = await page.locator('#topbar').evaluate((e) => e.getBoundingClientRect().bottom);
  await expect.poll(async () => Math.abs((await at()).band.y - bar)).toBeLessThan(1.5);
  const after = await at();
  expect(Math.abs(after.band.height - before.band.height)).toBeLessThan(0.6);
  expect(Math.abs(after.row - before.row)).toBeLessThan(1.5);
});
