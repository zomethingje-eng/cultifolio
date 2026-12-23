/**
 * Round 180 (docs/REVIEW-ROUND-180.md; the review hand-off's round 82), on the fixture corpus:
 * 1. Copiapoa cinerea, CITES Appendix II by CACTACEAE spp.: the page says beside the map that its points are rounded to
 *    0.1 degree, and /api/dossier serves every point on a tenth, its figures unchanged (82.1);
 * 2. the genus sheet: headed "in habitat", says a habitat's record low is not what a potted plant survives, lists every
 *    species with no figure and why, names its sources; the genus page links it (82.2).
 *
 * On ac7a199: 1 FAILED (no line; /api/dossier/k2735933 served points to three decimals, -25.261); 2 FAILED (/genus/copiapoa/sheet
 * was a 404).
 */
import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';

async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

test('r180b 1: a CITES Appendix II page says its points are rounded, and serves them so', async ({ page, request }) => {
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  await expect(page.locator('#points-rounded')).toContainText('The points and the marker are shown rounded to 0.1° (about 10 km)');
  await expect(page.locator('#points-rounded')).toContainText('Appendix II');
  const r = await request.get('/api/dossier/k2735933');
  expect(r.status()).toBe(200);
  const d = await r.json();
  const onTenth = (x: number) => Math.abs(x * 10 - Math.round(x * 10)) < 1e-9;
  expect(d.occurrences.open.length).toBeGreaterThan(0);
  for (const p of d.occurrences.open) expect(onTenth(p[0]) && onTenth(p[1]), JSON.stringify(p)).toBe(true);
  expect(d.climate.records).toBe(352);
  // Round 375: the JSON and the page as sent. Counted, never printed.
  const s = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8')), exact = [s.centroid.lat, s.centroid.lon, s.climate.at.lat, s.climate.at.lon].filter((x: number) => !onTenth(x));
  expect(exact.length).toBeGreaterThan(0);
  for (const x of [d.centroid.lat, d.centroid.lon, d.climate.at.lat, d.climate.at.lon]) expect(onTenth(x)).toBe(true);
  const html = await (await request.get('/species/copiapoa-cinerea')).text(), data = await (await request.get('/species/copiapoa-cinerea/__data.json')).text();
  expect(exact.filter((x: number) => html.includes(String(Math.abs(x))) || data.includes(String(Math.abs(x)))).length).toBe(0);
});

test('r180b 2: the genus sheet, in habitat, every species named, its sources', async ({ page }) => {
  await page.goto('/genus/copiapoa');
  await ready(page);
  await page.locator('#sheet-link a').click();
  await expect(page).toHaveURL(/\/genus\/copiapoa\/sheet$/);
  await expect(page.locator('#sheet-h')).toHaveText("Copiapoa: the coldest night on record at one typical spot in each species' habitat");
  await expect(page.locator('#sheet-not')).toContainText('It is not what a plant in a pot survives');
  await expect(page.locator('#sheet-count')).toContainText('of 2 species have a record low');
  const named = await page.locator('#genus-sheet a[href^="/species/"]').allTextContents();
  expect(named).toEqual(expect.arrayContaining(['Copiapoa cinerea', 'Copiapoa humilis']));
  await expect(page.locator('#sheet-sources')).toContainText('NASA POWER');
  await expect(page.locator('#sheet-sources')).toContainText('CHELSA V2.1');
});
