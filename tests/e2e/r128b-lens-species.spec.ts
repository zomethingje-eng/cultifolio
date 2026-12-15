/**
 * Round 128 (SPECIES 20, the lens's Another species; docs/REVIEW-ROUND-128.md), on Copiapoa cinerea's page:
 *
 * - "Another species" searches with the catalogue's own answers, reads the species picked from its page's JSON, draws
 *   its medians dashed and says the four lines, each with two figures, and links "The full comparison" to /compare.
 * - A species in the other hemisphere is moved six months, and the card says so.
 * - A species whose page holds no habitat climate is said as such, and nothing is compared.
 *
 * The test corpus holds one climate (Copiapoa's), so the other species' search answer and JSON are the page data of
 * Fenestraria rhopalophylla (tests/unit/fixtures/r128a-k2808089.json), served as the site serves them.
 *
 * On 9176178: FAILED, every test (no "Another species" in the row).
 */
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ready } from './helpers/smoke';
import { pickLens } from './helpers/lens';
import { allOpen } from './helpers/folds';

// Round 265: this file reads the long species page; on a phone every section starts open (helpers/folds.ts).
test.beforeEach(async ({ context }) => allOpen(context));

test.use({ serviceWorkers: 'block' });
const FE = JSON.parse(readFileSync('tests/unit/fixtures/r128a-k2808089.json', 'utf8'));
const FORBIDDEN = /\b(will|should|needs?|wants?|tolerates?|survive|die|safe)\b/i;

async function serveOther(page: Page, lat: number) {
  const hit = { key: 'k2808089', slug: 'fenestraria-rhopalophylla', name: 'Fenestraria rhopalophylla', photos: 0, open: 0, climate: '' };
  await page.route('**/api/search?**', (r) => (new URL(r.request().url()).searchParams.get('q')?.toLowerCase().startsWith('fen') ? r.fulfill({ json: [hit] }) : r.continue()));
  await page.route('**/api/dossier/k2808089*', (r) => r.fulfill({ json: { ...FE, climate: { ...FE.climate, at: { ...FE.climate.at, lat } } } }));
}
async function pick(page: Page, q: string, name: string) {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await pickLens(page, 'Another species'); // round 182: one select on a phone
  await page.fill('#lens-sp-q', q);
  await page.locator('#lens-sp-hits').getByRole('button', { name, exact: true }).click();
}

test('r128b 1: a species picked from the search: its four lines, two figures each, and the full comparison @phone', async ({ page }) => {
  await serveOther(page, FE.climate.at.lat);
  await pick(page, 'fenes', 'Fenestraria rhopalophylla');
  await expect(page.locator('#lens-sp-nights')).toContainText('for Fenestraria rhopalophylla;');
  await expect(page.locator('#lens-sp-nights')).toContainText('for Copiapoa cinerea.');
  await expect(page.locator('#lens-sp-rain')).toContainText('Rain a year: 56 mm for Fenestraria rhopalophylla;');
  await expect(page.locator('#lens-sp-days')).toContainText("The warmest month's average day:");
  await expect(page.locator('#lens-sp-shift')).toHaveCount(0); // both south of the equator: no month moved
  await expect(page.locator('#lens-sp-full')).toHaveAttribute('href', '/compare?s=copiapoa-cinerea,fenestraria-rhopalophylla');
  for (const t of await page.locator('#lens-card p[id^=lens-sp-]').allTextContents()) expect(t).not.toMatch(FORBIDDEN);
  expect(await page.locator('#year-panel svg path.sitew').count()).toBeGreaterThan(0); // its medians drawn dashed
});

test('r128b 2: a species in the other hemisphere is moved six months, and the card says so', async ({ page }) => {
  await serveOther(page, 28.5);
  await pick(page, 'fenes', 'Fenestraria rhopalophylla');
  await expect(page.locator('#lens-sp-shift')).toContainText('its months are moved six');
});

test('r128b 3: a species whose page holds no habitat climate is said so, and nothing is compared', async ({ page }) => {
  await pick(page, 'welwitschia', 'Welwitschia mirabilis');
  // Welwitschia's page is the test server's own, not routed: under a whole gate's three engines on one server its
  // /api/dossier read went unanswered past the default 5 s (merge4's gate, 5 December, Firefox: "Reading its page…",
  // passed on the retry), so the wait is a server read's, as elsewhere.
  await expect(page.locator('#lens-card')).toContainText('Its page has no habitat climate, so nothing is compared.', /* round 268's words */ { timeout: 15_000 });
  await expect(page.locator('#lens-sp-nights')).toHaveCount(0);
});

// Round 245 (the second review's WebKit and Firefox pass, 1): the pick writes the species' name into the box, and that
// name was searched again a moment later, so its matches came back over the comparison just drawn. The page's clock is
// run past the search's pause after the pick; the searches asked are kept by the route. On 3d019d84: FAILED (the name
// picked was searched again).
test('r245 4: a species picked: its name is not searched again and the matches stay closed', async ({ page }) => {
  await serveOther(page, FE.climate.at.lat);
  const asked: string[] = [];
  await page.route('**/api/search?**', (r) => { asked.push(new URL(r.request().url()).searchParams.get('q') ?? ''); return r.fallback(); });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await pickLens(page, 'Another species');
  await page.clock.install();
  await page.fill('#lens-sp-q', 'fenes');
  await page.clock.runFor(1000);
  await page.locator('#lens-sp-hits').getByRole('button', { name: 'Fenestraria rhopalophylla', exact: true }).click();
  await expect(page.locator('#lens-sp-nights')).toContainText('for Fenestraria rhopalophylla;');
  await page.clock.runFor(1000);
  await page.evaluate(() => fetch('/api/search?q=marker').then((r) => r.status)); // after any search the pause let go
  expect(asked).toContain('marker');
  expect(asked.filter((q) => q === 'Fenestraria rhopalophylla')).toEqual([]);
  await expect(page.locator('#lens-sp-hits')).toHaveCount(0);
});
