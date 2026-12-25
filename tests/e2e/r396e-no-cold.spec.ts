/**
 * Round 396 (the reviewer's reply 101): Today sets the forecast's low beside each species' coldest night on record. A plant
 * whose species has no such figure was left out of the list without a word whenever another plant was on it. Proves: with a
 * plant of each kind (Copiapoa cinerea, a record low of 4.0 °C; Hesperocyparis lusitanica, whose climate is not read), the first is
 * listed, and the second is named as one with no cold figure, its reason one press away.
 *
 * On 9ff1c4a6: FAILED (no #frost-nocold; the second plant named nowhere under the forecast).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
import { inject, type Row } from './helpers/inject';

test.use({ serviceWorkers: 'block' });
const DAY = 86_400_000;

test('r396e: a species with no cold figure is said on Today, with why one press away @phone', async ({ page }) => {
  const now = Date.now();
  const days = [1, 2].map((d) => { const date = new Date(now + d * DAY).toISOString().slice(0, 10); return { date, tmin: d === 1 ? -1.5 : 4, tmax: 9, precipMm: 0, steps: 24, tminAt: `${date}T05:00:00Z` }; });
  const body = { lat: 40.38, lon: -80.05, forecast: { source: 'met.no', fetched: new Date(now).toISOString(), days, hoursCovered: 48, offsetH: -5, firstFrost: days[0].date }, alerts: [], alertsStatus: 'none', risk: { level: 'frost', text: `Frost forecast: −1.5 °C (${days[0].date}, MET Norway).` }, attribution: ['Forecast data from MET Norway (CC BY 4.0)'] };
  await page.route(/\/api\/forecast/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }));
  await page.goto('/plants'); await ready(page);
  const plant = (id: string, acc: string, taxonName: string): Row[] => Object.entries({ acc, taxonName, status: 'growing', nameKind: 'species' }).map(([f, v]) => ['accession', id, f, v] as Row);
  await inject(page, [...plant('c396a', '2026-0396', 'Copiapoa cinerea'), ...plant('c396b', '2026-0397', 'Hesperocyparis lusitanica')], now - 60 * DAY, 'r396eaaaaaaaaaa1');
  await page.evaluate(() => localStorage.setItem('cultifolio.frost.site', JSON.stringify({ lat: 40.38, lon: -80.05, name: 'Home' })));
  await page.goto('/today'); await ready(page);
  await expect(page.locator('#frost-plants > ul li')).toHaveCount(1, { timeout: 20_000 });
  const none = page.locator('#frost-nocold');
  await expect(none.locator('summary')).toHaveText('No cold figure for this species: Hesperocyparis lusitanica');
  await expect(none.locator('li')).toBeHidden();
  await none.locator('summary').click();
  await expect(none.locator('li')).toHaveText('Hesperocyparis lusitanica: Its habitat climate is not read yet: not checked, not none.');
  await expect(none).toContainText('That says nothing of whether the night is safe.');
});
