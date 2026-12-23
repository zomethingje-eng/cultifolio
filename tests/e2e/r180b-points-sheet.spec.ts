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
  // Round 375: the marker and the climate's place, in the JSON and in the page as sent. The fixture is itself to a tenth, so
  // that the copy served is the rounded one is read from its mark; a stored page of finer positions is r180a's (round 375).
  for (const x of [d.centroid.lat, d.centroid.lon, d.climate.at.lat, d.climate.at.lon]) expect(onTenth(x)).toBe(true);
  expect(d.occurrences.pointsRounded).toEqual({ deg: 0.1, appendix: 'II' });
  expect(d.climate.cell).toBe(`${d.climate.at.lat},${d.climate.at.lon}`);
  expect(await (await request.get('/species/copiapoa-cinerea/__data.json')).text()).toContain('pointsRounded');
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
