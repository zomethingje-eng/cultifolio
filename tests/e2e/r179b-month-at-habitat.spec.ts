/**
 * r179b: Today has something to say each month (round 179; the review hand-off's 74, decision 7, mock 7).
 *
 * 1. "This month at your plants' habitats" sits below "By space" (round 261, UX 96: the jobs first), a row for each species grown with where it is kept and
 *    the habitat's month; with twelve species, five rows and "Show all 12 species"; a species with no page is listed with why.
 * 2. No request names a species while the card is drawn (the sheets are read by hash bucket).
 * 3. A plant's page gives the same month for its species, linked to the species page's year.
 * 4. The installed app's start opens Today with a collection, and the front page without.
 * 5. The feed of /changes is served, one entry a round, and /changes links it.
 * 6. With no site set and a space with a position, Today offers that space's position as the site.
 *
 * On ac7a199: no card, no month line, no feed, the installed app opened on the front page, and Today offered no space's
 * position: each FAILED.
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });
const plant = (id: string, no: string, name: string, more: Record<string, unknown> = {}): Row[] => Object.entries({ acc: no, taxonName: name, status: 'growing', nameKind: 'species', locationId: 'b1', ...more }).map(([f, v]) => ['accession', id, f, v] as Row);
async function open(page: Page, rows: Row[], extra: Row[] = []) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, [['location', 'b1', 'name', 'Bench 2'], ...extra, ...rows], Date.now() - 86_400_000, 'r179bbbbbbbbbb01');
}
const NAMES = ['Refusia alpha', 'Refusia beta', 'Refusia gamma', 'Refusia delta', 'Refusia epsilon', 'Refusia zeta', 'Refusia eta', 'Refusia theta', 'Refusia iota', 'Refusia kappa', 'Refusia lambda'];

test('r179b 1 and 2: the card below By space; twelve species, five rows and Show all; no request names a species', async ({ page }) => {
  await open(page, [...plant('h0', '2026-0001', 'Copiapoa cinerea', { taxonKey: 5384013, acquired: '2019-05-01' }), ...NAMES.flatMap((n, i) => plant(`h${i + 1}`, `2026-${String(i + 2).padStart(4, '0')}`, n))]);
  const urls: string[] = [];
  page.on('request', (r) => urls.push(r.url()));
  await page.goto('/today'); await ready(page);
  const card = page.locator('#habitat-months');
  await expect(card).toBeVisible();
  await expect(card.locator('h2')).toHaveText('This month where they grow wild');
  const box = await card.boundingBox(), by = await page.locator('#water-h').boundingBox();
  expect(box!.y).toBeGreaterThan(by!.y);
  await expect(card.locator('li')).toHaveCount(5);
  await expect(card.locator('#habitat-months-more')).toHaveText('Show all 12 species');
  // the one with a habitat climate first (round 365: then the last added); its month and figures
  const first = card.locator('li').first();
  await expect(first).toContainText('Copiapoa cinerea');
  await expect(first).toContainText('Bench 2');
  await expect(first).toContainText(/(January|February|March|April|May|June|July|August|September|October|November|December) there( \((southern|northern) hemisphere\))?: days .+, nights .+, rain /);
  await expect(card.locator('li', { hasText: 'Refusia' }).first()).toContainText('no species page under this name');
  await expect(card.locator('#habitat-months-src')).toContainText('It says what the habitat is doing, not what to do.');
  await card.locator('#habitat-months-more').click();
  await expect(card.locator('li')).toHaveCount(12);
  for (const u of urls) expect(u.toLowerCase(), u).not.toMatch(/copiapoa|refusia/);
});

test('r179b 3: a plant\'s page gives this month at its habitat, linked to the species page\'s year', async ({ page }) => {
  await open(page, plant('h0', '2026-0001', 'Copiapoa cinerea', { taxonKey: 5384013 }));
  await page.goto('/plants/2026-0001'); await ready(page);
  const line = page.locator('#habitat-month');
  // Round 274b (UX-5 6.2): a card, the month there and three tiles (Days, Nights, Rain), the same figures.
  await expect(line.locator('h2')).toHaveText('This month at the habitat');
  await expect(line.locator('.mline')).toContainText(/^\w+ (there|for you · \w+ at the habitat)\./);
  await expect(line.locator('.mt span')).toHaveText(['Days', 'Nights', 'Rain']);
  await expect(line.locator('a')).toHaveAttribute('href', /\/species\/copiapoa-cinerea#year-readout$/);
});

test.describe('r179b 4: the installed app', () => {
  test.beforeEach(async ({ context }) => {
    // On the context, so the launch's new window has it too: the display mode of an installed app, which Playwright does not emulate.
    await context.addInitScript(() => {
      const real = window.matchMedia.bind(window);
      window.matchMedia = (q: string) => (q.includes('display-mode: standalone') ? ({ matches: true, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false } as unknown as MediaQueryList) : real(q));
    });
  });
  test('opens Today with a collection, and the front page without', async ({ page, context }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/$/); // no collection: the front page
    await open(page, plant('h0', '2026-0001', 'Copiapoa cinerea', { taxonKey: 5384013 }));
    await page.goto('/plants'); await ready(page); // the layout reads the collection as it opens and keeps its hint
    await expect.poll(() => page.evaluate(() => localStorage.getItem('cultifolio.hasMine'))).toBe('1');
    const launch = await context.newPage(); // a launch: a new window, no history, no referrer
    // A new Playwright page holds about:blank before the address, so its history is two long; a launch's is one.
    await launch.addInitScript(() => Object.defineProperty(History.prototype, 'length', { get: () => 1, configurable: true }));
    await launch.goto('/');
    await expect(launch).toHaveURL(/\/today$/);
    await launch.close();
  });
});

test('r179b 5: the feed of /changes, linked from /changes', async ({ page, request }) => {
  const r = await request.get('/changes.atom');
  expect(r.status()).toBe(200);
  expect(r.headers()['content-type']).toContain('application/atom+xml');
  const x = await r.text();
  expect(x).toContain('<feed xmlns="http://www.w3.org/2005/Atom">');
  expect((x.match(/<entry>/g) ?? []).length).toBeGreaterThan(10);
  await page.goto('/changes');
  await expect(page.locator('link[rel=alternate][type="application/atom+xml"]')).toHaveAttribute('href', '/changes.atom');
  await expect(page.locator('#changes-feed a')).toHaveAttribute('href', '/changes.atom');
});

test('r179b 6: no site set, a space with a position: Today offers it as the site', async ({ page }) => {
  await open(page, plant('h0', '2026-0001', 'Copiapoa cinerea', { taxonKey: 5384013 }), [['location', 'b1', 'lat', 53.8], ['location', 'b1', 'lon', -1.55]]);
  await page.goto('/today'); await ready(page);
  const offer = page.locator('#frost-use-space');
  await expect(offer).toContainText("Use Bench 2's position as my location"); // 'as my site' until round 221 (84.16)
  await page.route(/\/api\/forecast/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ lat: 53.8, lon: -1.55, forecast: { source: 'met.no', fetched: new Date().toISOString(), days: [{ date: new Date().toISOString().slice(0, 10), tmin: 4, tmax: 9, precipMm: 0, steps: 24 }], hoursCovered: 48, offsetH: 0 }, alerts: [], alertsStatus: 'none', risk: { level: 'none', text: 'No frost in the forecast.' }, attribution: ['Forecast data from MET Norway (CC BY 4.0)'] }) }));
  await offer.getByRole('button').click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('cultifolio.frost.site'))).toContain('53.8');
});
