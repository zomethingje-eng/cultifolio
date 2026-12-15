/**
 * Round 276 (UX-4's round 111; docs/REVIEW-ROUND-276.md): the IUCN Red List on the species page, on the fixture corpus's
 * made-up entries (fixtures/redlist.json, not IUCN's assessments):
 * 1. a page with an assessment (Refusia testii, by its id) has the mark beside CITES's, "Red List Endangered", linked to
 *    the record's line; the line under "Habitat in brief" is not there without a brief; the record's line gives the
 *    category, the year of the assessment, the link and IUCN's citation with the version and the day read;
 * 2. a page matched through another of its names (Copiapoa humilis) says "assessed as" that name, and its brief's line
 *    says where the rest is; Elsewhere is left as it was where the page holds no IUCN link of its own;
 * 3. a page with no assessment (Hesperocyparis lusitanica) says so, with the version and the day, and never "not
 *    threatened"; no mark;
 * 4. a page whose answer was not taken (Copiapoa cinerea) keeps its line as it was, and Elsewhere keeps IUCN's link;
 *    a page that joined after the read (Welwitschia mirabilis) says it was not asked;
 * 5. the category is in no download: the species file (/api/dossier), the CSV, the feed and the page's JSON-LD; no
 *    request goes to IUCN from the page; at 390 px the marks wrap without a sideways scroll.
 *
 * On 251c5694: 1 to 4 FAILED (no Red List on the page); 5's downloads passed (and must keep passing), its scroll check
 * had no mark to wrap.
 */
import { test, expect, type Page } from '@playwright/test';

async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

test('r276c 1: an assessment by id: the mark and the record line', async ({ page }) => {
  await page.goto('/species/refusia-testii');
  await ready(page);
  const chip = page.locator('.chip-redlist');
  await expect(chip).toHaveText(/Red List\s+Endangered/);
  await expect(chip.locator('a')).toHaveAttribute('href', '#risk-iucn');
  const line = page.locator('#risk-iucn');
  await expect(line).toContainText('IUCN Red List: Endangered, assessed 2013.');
  // Drawn by the server (round 276 on 268): the word of art links its glossary entry, as Term draws it before the page starts.
  await expect(line.locator('a.tw')).toHaveAttribute('href', '/glossary#term-iucn-red-list');
  await expect(line.getByRole('link', { name: 'Read the assessment' })).toHaveAttribute('href', 'https://www.iucnredlist.org/species/999001/999002');
  await expect(line).toContainText("IUCN 2026. The IUCN Red List of Threatened Species. Version 2026-2; read 2026-12-15. Shown with IUCN's permission.");
  await expect(line).not.toContainText('assessed as');
});

test('r276c 2: assessed under another name; the line under the brief', async ({ page }) => {
  await page.goto('/species/copiapoa-humilis');
  await ready(page);
  await expect(page.locator('.chip-redlist')).toHaveText(/Red List\s+Least Concern/);
  await expect(page.locator('#risk-iucn')).toContainText('IUCN Red List: Least Concern, assessed 2009 as Echinocactus humilis.');
  await expect(page.locator('#risk-iucn i')).toHaveText('Echinocactus humilis');
  const brief = page.locator('#redlist-brief');
  await expect(brief).toHaveText(/^IUCN Red List: Least Concern, assessed 2009\. More in The record/);
  await expect(brief.getByRole('link', { name: 'The record' })).toHaveAttribute('href', '#conservation');
});

test('r276c 3: no assessment: said so, never "not threatened", no mark', async ({ page }) => {
  await page.goto('/species/hesperocyparis-lusitanica');
  await ready(page);
  await expect(page.locator('#risk-iucn')).toHaveText('IUCN Red List: no assessment on the IUCN Red List (version 2026-2; asked 2026-12-15).');
  await expect(page.locator('.chip-redlist')).toHaveCount(0);
  await expect(page.locator('#redlist-brief')).toHaveCount(0);
  expect(await page.locator('main').innerText()).not.toMatch(/not threatened/i);
});

test('r276c 4: not taken keeps the old line; not asked says so', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  await expect(page.locator('#risk-iucn')).toContainText('Assessed by the IUCN Red List:');
  await expect(page.locator('.chip-redlist')).toHaveCount(0);
  await expect(page.locator('#elsewhere')).toContainText('IUCN Red List');
  await expect(page.locator('#risk-not-asked')).toHaveCount(0);
  await page.goto('/species/welwitschia-mirabilis');
  await ready(page);
  await expect(page.locator('#risk-not-asked')).toHaveText('IUCN Red List: not asked: the page joined the index after version 2026-2 was read (15 December 2026).');
  await expect(page.locator('.chip-redlist')).toHaveCount(0);
});

test('r276c 5: in no download, no request to IUCN, no sideways scroll at 390 px', async ({ page, request }) => {
  const iucn: string[] = [];
  page.on('request', (r) => { if (/iucnredlist\.org|api\.iucn/.test(r.url())) iucn.push(r.url()); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/species/refusia-testii');
  await ready(page);
  await expect(page.locator('.chip-redlist')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
  expect(ld).not.toMatch(/Endangered|Red List|iucnredlist/);
  expect(iucn).toEqual([]);
  for (const url of ['/api/dossier/g999', '/browse/csv', '/changes.atom']) {
    const r = await request.get(url);
    const body = await r.text();
    expect(body, url).not.toMatch(/Endangered|999001/);
  }
});
