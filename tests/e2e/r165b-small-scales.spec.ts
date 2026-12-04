/**
 * Rounds 165 and 166 (the charts hand-off's 59 and 60; docs/REVIEW-ROUND-165.md and 166) in the browser, on the test
 * corpus's page with a climate, Copiapoa cinerea (its humidity 78% in every month, and no dryness, wind or cloud cover):
 *
 * - every point of a line and a spread inside its chart, at its own figure's height (round 165);
 * - the humidity chart on its minimum span, centred on 78%, with no mark; with "Compare with" another species
 *   (Fenestraria rhopalophylla, 55 to 63%, served as round 128's test serves it), the chart widens to hold the other's
 *   figures and says "wider scale", read with its name (round 166);
 * - no chart for a measure the page does not hold (rule 2).
 *
 * The pages the hand-off measured (Ceropegia sahyadrica, Drosera stenopetala, Welwitschia mirabilis) are drawn from their
 * own figures in tests/unit/r165c-small-charts-drawn.test.ts.
 * Round 186 (the review hand-off's 71.12): "wider scale" is gone and each chart prints its scale's two ends; test 2 reads
 * them as the figures the widened scale is drawn on.
 *
 * On 1fe2aa8: FAILED, every test (no data-lo on a small chart, and no "wider scale").
 */
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });
const FE = JSON.parse(readFileSync('tests/unit/fixtures/r128a-k2808089.json', 'utf8'));
const H = 48, TOP = 6, BOT = 6;

type Chart = { k: string; lo: number; hi: number; name: string; wider: boolean; line: number[]; band: number[]; site: number[] };
async function charts(page: Page): Promise<Chart[]> {
  return page.locator('#year-panel .small1').evaluateAll((els) => els.map((el) => {
    const ys = (sel: string) => [...el.querySelectorAll(sel)].flatMap((p) => [...(p.getAttribute('d') ?? '').matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)].map((m) => Number(m[2])));
    const e = el as HTMLElement;
    return { k: e.dataset.k!, lo: Number(e.dataset.lo), hi: Number(e.dataset.hi), name: el.querySelector('.chartname')!.textContent!, wider: e.dataset.wider === 'true', line: ys('path.linec'), band: ys('path.bandc'), site: ys('path.sitec') };
  }));
}
const figure = (c: Chart, y: number) => c.hi - ((y - TOP) / (H - TOP - BOT)) * (c.hi - c.lo);
const inside = (c: Chart, ys: number[]) => { for (const y of ys) { expect(y, c.k).toBeGreaterThanOrEqual(TOP - 0.06); expect(y, c.k).toBeLessThanOrEqual(H - BOT + 0.06); } };

test('r165b 1: each small chart on its own scale, every point inside it; humidity on its minimum span, no mark @phone', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const cs = await charts(page);
  expect(cs.map((c) => c.k)).toEqual(['day', 'rh']); // no chart for a measure the page does not hold
  for (const c of cs) inside(c, [...c.line, ...c.band]);
  const rh = cs[1];
  expect([rh.lo, rh.hi, rh.wider]).toEqual([68, 88, false]);
  for (const y of rh.line) expect(figure(rh, y)).toBeCloseTo(78, 1);
  await expect(page.locator('#year-panel .small1[data-k="rh"] .chartname')).toHaveText('Humidity, %');
});

test('r165b 2: compared with another species, the chart widens to hold its figures and prints its new ends', async ({ page }) => {
  const hit = { key: 'k2808089', slug: 'fenestraria-rhopalophylla', name: 'Fenestraria rhopalophylla', photos: 0, open: 0, climate: '' };
  await page.route('**/api/search?**', (r) => (new URL(r.request().url()).searchParams.get('q')?.toLowerCase().startsWith('fen') ? r.fulfill({ json: [hit] }) : r.continue()));
  await page.route('**/api/dossier/k2808089*', (r) => r.fulfill({ json: FE }));
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await page.locator('#lens-row').getByRole('button', { name: 'Another species' }).click();
  await page.fill('#lens-sp-q', 'fenes');
  await page.locator('#lens-sp-hits').getByRole('button', { name: 'Fenestraria rhopalophylla', exact: true }).click();
  await expect(page.locator('#year-panel .small1[data-k="rh"] path.sitec')).toHaveCount(1);
  await expect(page.locator('#year-panel .small1[data-k="rh"] .chartname')).toHaveText('Humidity, %');
  const rh = (await charts(page)).find((c) => c.k === 'rh')!;
  expect(rh.wider).toBe(true);
  await expect(page.locator('#year-panel .small1[data-k="rh"] .send.hi')).toHaveText(rh.hi.toFixed(0));
  await expect(page.locator('#year-panel .small1[data-k="rh"] .send.lo')).toHaveText(rh.lo.toFixed(0));
  inside(rh, [...rh.line, ...rh.band, ...rh.site]);
  const theirs = FE.climate.months.map((m: { rh: number }) => m.rh) as number[];
  expect(figure(rh, Math.max(...rh.site))).toBeCloseTo(Math.min(...theirs), 0);
  expect(rh.hi - rh.lo).toBeCloseTo((78 - Math.min(...theirs)) * 1.06, 6);
  for (const y of rh.line) expect(figure(rh, y)).toBeCloseTo(78, 1);
});
