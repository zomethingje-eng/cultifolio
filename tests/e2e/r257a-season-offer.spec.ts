/**
 * r257a: a plant's season is offered as months, not named (round 257; OUTSIDE 103, board 21; rule 3).
 *
 * 1. Where the species page's rain rule reads wet summers, the plant's row says "Not set.", where the habitat's rain falls
 *    ("wet summers"), that it is the habitat's rain and not the plant, and offers "Rest it <months>" and "Set my own";
 *    it says nothing of a grower or a suggestion. Pressing the offer stores the months outside the rain with seasonFrom
 *    'rain', and the row then says "Resting <months>, as you set it from its habitat's rain".
 * 2. Today says a season set from the habitat's rain as what the grower did; one confirmed before round 257 from the
 *    temperature rule still rests in its months and says "its habitat's cooler six months".
 *
 * The fixtures hold no species with wet summers (both Copiapoas are under 120 mm), so 1 serves Copiapoa cinerea's sheet
 * with the months of a summer-rain habitat at 25.5° N. Not run on 0606252e, whose words these are not: there the row
 * read "Suggested: a summer-grower" and Today "A winter-grower resting …, as you confirmed from its habitat's rain".
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready, openFold } from './helpers/smoke';
import { growsIn } from './helpers/hemisphere';

test.use({ serviceWorkers: 'block' });
const DAY = 86_400_000;
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const thisMonth = () => new Date().getMonth() + 1;
const plant = (id: string, no: string, name: string, more: Record<string, unknown> = {}): Row[] => Object.entries({ acc: no, taxonName: name, status: 'growing', nameKind: 'species', locationId: 'b1', ...more }).map(([f, v]) => ['accession', id, f, v] as Row);
async function open(page: Page, rows: Row[], writer: string) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, [['location', 'b1', 'name', 'Bench'], ['location', 'b1', 'waterDays', 21], ...rows], Date.now() - 40 * DAY, writer);
}
// A summer-rain year in the north: 76% of the rain in June to September, those months the warmest.
const RAIN = [8, 6, 5, 8, 20, 50, 80, 85, 70, 20, 8, 8];
const MEAN = [12, 14, 18, 22, 26, 28, 28, 27, 25, 21, 16, 12];
type Sheetish = { habitatLat?: number; climate?: { status?: string; months?: Array<Record<string, number>>; at?: { lat: number; lon: number }; p10?: unknown; p90?: unknown } };
function summer(x: unknown): void {
  if (!x || typeof x !== 'object') return;
  const s = x as Sheetish;
  if (s.climate?.status === 'ok' && Array.isArray(s.climate.months) && s.climate.months.length === 12) {
    s.climate.months = s.climate.months.map((m, i) => ({ ...m, precipMm: RAIN[i], tmean: MEAN[i], tmin: MEAN[i] - 7, tmax: MEAN[i] + 7 }));
    if (s.climate.at) s.climate.at = { ...s.climate.at, lat: 25.5 };
    s.habitatLat = 25.5; // the habitat the plant page reads its hemisphere from
    return;
  }
  for (const v of Object.values(x)) summer(v);
}

test('r257a 1: wet summers are offered as rest months, said as the habitat\'s rain, and set as the grower\'s @phone', async ({ page, context }) => {
  await growsIn(context, 'n'); // said since round 380 (the reviewer's reply 91): with nothing said the row asks first (r380b 7)
  await page.route('**/api/sheets**', async (route) => {
    const r = await route.fetch();
    const j = await r.json();
    summer(j);
    await route.fulfill({ response: r, json: j });
  });
  await open(page, plant('s1', '2026-0001', 'Copiapoa cinerea'), 'r257aaaaaaaaa001');
  await page.goto('/plants/2026-0001'); await ready(page);
  const box = page.locator('#growing-season');
  const offer = box.locator('#season-suggested');
  await expect(offer).toContainText('Not set.', { timeout: 20_000 });
  await expect(offer).toContainText('wet summers, by the rain rule of its page');
  await expect(offer).toContainText("At its habitat 77% of the twelve typical months' rain falls in June to September");
  await expect(box).toContainText("That is the habitat's rain, not this plant.");
  await expect(box.locator('#season-state')).toHaveText('not set');
  for (const w of ['grower', 'Suggested', 'growing season']) await expect(box).not.toContainText(w); // the heading's "Growing season" is the grower's setting
  await openFold(page, 'growing-season');
  const take = box.locator('#season-confirm');
  await expect(take).toHaveText('Rest it October to May');
  await expect(box.locator('#season-other')).toHaveText('Set my own');
  await take.click();
  await expect(box.locator('#season-set')).toContainText("Resting October to May, as you set it from its habitat's rain");
  await expect(box.locator('#season-state')).toHaveText('resting October to May');
  await expect(box).not.toContainText('grower');
});

test('r257a 2: Today says a season set from the habitat as what the grower did, and one set from the cooler half still rests @phone', async ({ page }) => {
  const m = thisMonth();
  await open(page, [...plant('r1', '2026-0001', 'Refusia testii', { season: 'summer', restMonths: [m], seasonFrom: 'rain' }), ...plant('r2', '2026-0002', 'Refusia otheri', { season: 'winter', restMonths: [m], seasonFrom: 'cool' })], 'r257aaaaaaaaa002');
  await page.goto('/today'); await ready(page);
  const rest = page.locator('#water .stop', { hasText: 'Bench' }).locator('.row.ownrest');
  await expect(rest).toHaveCount(2);
  await expect(rest.filter({ hasText: '2026-0001' })).toContainText(`Resting ${MON[m - 1]}, as you set it from its habitat's rain`);
  await expect(rest.filter({ hasText: '2026-0002' })).toContainText(`Resting ${MON[m - 1]}, as you set it from its habitat's cooler six months`);
  await expect(page.locator('#water')).not.toContainText('-grower');
});
