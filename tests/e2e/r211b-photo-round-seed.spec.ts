/**
 * r211b: the photo round, "Seed I can offer" and the lot on a label (round 211; the review hand-off's 85.5, 85.7).
 *
 * 1. A space's page offers the photo round; it steps through the space's plants with no recent photograph in number
 *    order: Photograph saves the picture to that plant and an audit line, Not here an audit line "not seen", Skip
 *    nothing; the end says each count.
 * 2. Batches offers "Seed I can offer": the plants with a "Set seed" line in the year, with the parent's provenance and
 *    field number, and where it was collected only when ticked.
 * 3. A label's source line carries the lot number.
 *
 * On 8ad255b + d13bcc2: 1 FAILED (no photo round), 2 FAILED (no such page), 3 FAILED (the lot was not printed).
 */
import { test, expect, type Page } from '@playwright/test';
import { injectChanges } from './helpers/inject';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });
test.afterEach(async ({ page }) => { await page.unrouteAll({ behavior: 'ignoreErrors' }); });

const W = 'abcdefabcdef0211';
const stamp = (wall: number, count = 0) => `${String(wall).padStart(13, '0')}-${count.toString(16).padStart(4, '0')}-${W}`;
const rec = (kind: string, id: string, wall: number, fields: Record<string, unknown>) => Object.entries(fields).map(([field, value], i) => ({ t: stamp(wall, i), kind, id, field, value }));
async function seed(page: Page) {
  await page.goto('/plants'); await ready(page);
  let wall = Date.now() - 3_600_000;
  const plant = (id: string, acc: string, taxonName: string, more: Record<string, unknown> = {}) => rec('accession', id, (wall += 1000), { acc, taxonName, status: 'growing', provenance: 'unknown', acquired: '2024-01-01', locationId: 'L211', ...more });
  await injectChanges(page, [
    ...rec('location', 'L211', (wall += 1000), { name: 'Bench R', type: 'bench' }),
    ...plant('p1', '2026-0101', 'Copiapoa cinerea', { provenance: 'wild', fieldNumber: 'KK 1462', locality: 'Taltal', sourceFrom: 'Uhlig', sourceRef: 'L-77' }),
    ...plant('p2', '2026-0102', 'Copiapoa humilis'),
    ...plant('p3', '2026-0103', 'Welwitschia mirabilis'),
    ...rec('event', 'e211', (wall += 1000), { acc: 'p1', d: '2026-06-01', t: 'seed' })
  ]);
}
async function jpeg(p: Page): Promise<Buffer> {
  const b64 = await p.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 640; c.height = 480;
    const g = c.getContext('2d')!; g.fillStyle = '#2a6'; g.fillRect(0, 0, 640, 480);
    return c.toDataURL('image/jpeg', 0.85).split(',')[1];
  });
  return Buffer.from(b64, 'base64');
}

test('r211b 1: the photo round, photograph, not here and skip', async ({ page }) => {
  await seed(page);
  await page.goto('/places/L211'); await ready(page);
  await page.locator('#space-photo-round').click();
  await expect(page).toHaveURL(/\/plants\/round\?space=L211$/);
  await expect(page.locator('#round-start')).toContainText('3 growing plants here, 3 with no photograph in the last twelve months.');
  await page.locator('#round-due').click();
  await expect(page.locator('#round-card')).toContainText('1 of 3');
  await expect(page.locator('#round-card .big')).toHaveText('2026-0101');
  await page.locator('#round-photo').setInputFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: await jpeg(page) });
  await expect(page.locator('#round-card')).toContainText('2 of 3', { timeout: 20_000 });
  await expect(page.locator('#round-card .big')).toHaveText('2026-0102');
  await page.locator('#round-nothere').click();
  await expect(page.locator('#round-card .big')).toHaveText('2026-0103');
  await page.locator('#round-skip').click();
  await expect(page.locator('#round-done')).toContainText('Round done. 1 photographed, 1 not here, 1 skipped.');
  await page.goto('/plants/2026-0101'); await ready(page);
  await expect(page.locator('.tl')).toContainText('Seen at a stock check'); // 'Seen at audit' until round 221 (84.18)
  await expect(page.locator('img[alt]').first()).toBeVisible();
  await page.goto('/plants/2026-0102'); await ready(page);
  await expect(page.locator('.tl')).toContainText('Not seen at a stock check');
  await page.goto('/plants/2026-0103'); await ready(page);
  await expect(page.locator('main')).not.toContainText(/seen at a stock check/i);
});

test('r211b 2: seed I can offer, the locality only when asked', async ({ page }) => {
  await seed(page);
  await page.goto('/propagation'); await ready(page);
  await page.locator('#offer-link').click();
  await expect(page.locator('#offer-year')).toHaveValue('2026');
  const list = page.locator('#offer-list');
  await expect(list.locator('li')).toHaveCount(1);
  await expect(list).toContainText('Copiapoa cinerea, KK 1462, garden seed; parent wild-collected, seed of 2026, my number 2026-0101');
  await expect(list).not.toContainText('Taltal');
  await page.locator('#offer-locality').check();
  await expect(list).toContainText('collected at Taltal');
});

test('r211b 3: the lot number on a label', async ({ page }) => {
  await seed(page);
  await page.goto('/labels?acc=p1'); await ready(page);
  await page.getByLabel('Source and date').check();
  await expect(page.locator('.label .src').first()).toContainText('Uhlig · lot L-77');
});
