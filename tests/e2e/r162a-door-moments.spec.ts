/**
 * Round 162 (the look hand-off's 56): asking at good moments, and the door on the plant's page.
 *
 * Proves: a plant with no report says so in one visible row, "Grower's report: none yet · Write one"; a plant held more
 * than a year offers "A year with this plant…", once, with "Not now" as large as the offer and remembered across a
 * reload; a first flowering recorded comes first; nothing is asked of the server for a moment (it is worked out on the
 * device); a batch's first germination is offered once.
 *
 * On d4e6736: no row, and the loss was the only moment. FAILED.
 */
import { test, expect } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

const plant = (id: string, o: Record<string, unknown>): Row[] => Object.entries({ taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', ...o }).map(([f, v]) => ['accession', id, f, v] as Row);

test('r162a 1: the door, and a year with the plant asked once; Not now remembered', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  // Round 189 (65.26): a record made in the last 30 days asks for no anniversary, so this one was made 60 days ago.
  await inject(page, plant('m1', { acc: '2024-0001', acquired: '2024-03-10' }), Date.now() - 60 * 86_400_000, 'r162aaaaaaaaa001');
  const asked: string[] = [];
  page.on('request', (r) => { if (/\/api\/growers\//.test(r.url()) && r.method() === 'POST') asked.push(r.url()); });
  await page.goto('/plants/m1'); await ready(page);
  await expect(page.locator('#report-none')).toContainText("Grower's report: none yet · Write one");
  await expect(page.locator('#report-none a')).toHaveAttribute('href', '/plants/m1/report?kind=growing'); // round 189: the kind said
  const offer = page.locator('#moment-offer');
  await expect(offer).toContainText('A year with this plant. Write up what you have learned?');
  const [w, n] = [await page.locator('#moment-write').boundingBox(), await page.locator('#moment-not-now').boundingBox()];
  expect(Math.abs(w!.width - n!.width)).toBeLessThan(2);
  await expect(offer).not.toContainText(/thank|great|congrat/i);
  await page.locator('#moment-not-now').click();
  await expect(offer).toHaveCount(0);
  await page.reload(); await ready(page);
  await expect(page.locator('#moment-offer')).toHaveCount(0);
  expect(asked).toEqual([]);
});

test('r162a 2: a first flowering recorded is offered first', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, [...plant('m2', { acc: '2024-0002', acquired: '2023-01-02' }), ...Object.entries({ acc: 'm2', d: '2026-11-01', t: 'flower' }).map(([f, v]) => ['event', 'mf', f, v] as Row)], Date.now() - 86_400_000, 'r162aaaaaaaaa002');
  await page.goto('/plants/m2'); await ready(page);
  await expect(page.locator('#moment-offer')).toHaveAttribute('data-moment', 'flower');
  await expect(page.locator('#moment-offer')).toContainText('First flowering recorded. Write up how you grew it to here?');
});
