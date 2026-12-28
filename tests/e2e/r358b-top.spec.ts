/**
 * Round 358 (stage 1 of the first-visit rework; docs/REVIEW-ROUND-358.md), on Copiapoa cinerea's page:
 *
 * 1. What the site is, on a first visit: "Got it" puts it away, on the next page from the first paint, with nothing moving.
 * 2. Full, chosen, is every section open from the first paint of the next page; a section closed by hand while it is on is
 *    not remembered; Brief gives back the sections this reader had opened.
 * 3. On a phone the sections' row stays under the top bar, and a section it opens has its heading under the row.
 * 4. The sheet's counts are the record's own.
 * 5. The order of the page, at a phone's width and at a desktop's.
 * 6. The growers' card says there is no report only where there is none.
 *
 * On 56bb479e: every test FAILED (none of these was there).
 */
import { test, expect, type Page } from '@playwright/test';
import { openSix, closeSix } from './helpers/six';
import { positionsFromStart, positionMoves } from './helpers/positions';

test.use({ locale: 'en-GB', serviceWorkers: 'block' });
const PAGE = '/species/copiapoa-cinerea';
async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }
const key = (p: Page, k: string) => p.evaluate((x) => localStorage.getItem(x), k);
const opened = (p: Page) => p.locator('details.sfold').evaluateAll((ds) => ds.map((d) => [(d as HTMLElement).dataset.fold!, (d as HTMLDetailsElement).open] as const));

test('r358b 1: what the site is, once; "Got it" puts it away for the next page, which does not move @phone', async ({ page }) => {
  await page.goto(PAGE); await ready(page);
  const stance = page.locator('#stance');
  await expect(stance).toBeVisible();
  await expect(stance).toHaveText(/^Cultifolio shows where a plant grows wild and what the weather does there, with a source for every figure, so you can decide how to grow it\. It gives no care advice of its own\. What growers did belongs in their own reports, each signed\.\s*Got it$/);
  await stance.getByRole('button', { name: 'Got it' }).click();
  await expect(stance).toHaveCount(0);
  expect(await key(page, 'cultifolio.stanceSeen')).toBe('1');
  await positionsFromStart(page, ['h1.sci', '#how-we-know', 'dl.six', '#set-beside']);
  await page.goto('/species/copiapoa-humilis'); await ready(page);
  await expect(page.locator('#stance')).toHaveCount(0);
  await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  const { moves, frames } = await positionMoves(page);
  expect(frames, 'frames recorded').toBeGreaterThan(2);
  expect(moves.map((m) => `${m.sel} ${m.from.top} -> ${m.to.top}`)).toEqual([]);
});

test('r358b 2: Full opens every section, here and on the next page; Brief gives back what this reader had open @phone', async ({ page }) => {
  await page.goto(PAGE); await ready(page);
  await page.evaluate(() => localStorage.setItem('cultifolio.openSections', '["s-photos"]'));
  await page.reload(); await ready(page);
  const before = await opened(page);
  expect(before.some(([, o]) => !o)).toBe(true);
  await page.getByRole('button', { name: 'Full', exact: true }).click();
  expect((await opened(page)).filter(([, o]) => !o)).toEqual([]);
  expect(await key(page, 'cultifolio.openSections')).toBe('["s-photos"]'); // the switch is not a choice of sections
  await page.goto('/species/copiapoa-humilis'); await ready(page);
  expect((await opened(page)).filter(([, o]) => !o)).toEqual([]);
  // Closed by hand while Full is on: this page only.
  await page.locator('details[data-fold="s-registers"] > summary').click();
  await expect(page.locator('details[data-fold="s-registers"]')).not.toHaveAttribute('open', /.*/);
  expect(await key(page, 'cultifolio.openSections')).toBe('["s-photos"]');
  await page.goto(PAGE); await ready(page);
  expect((await opened(page)).filter(([, o]) => !o)).toEqual([]);
  await page.getByRole('button', { name: 'Brief', exact: true }).click();
  expect(await opened(page)).toEqual(before);
  expect(await key(page, 'cultifolio.view')).toBeNull();
});

test('r358b 3: on a phone the sections\' row stays under the top bar, and an opened section\'s heading stands under it @phone-only', async ({ page }) => {
  await page.goto(PAGE); await ready(page);
  const row = page.locator('nav.tabs[aria-label="Sections"]');
  await row.locator('a[href="#s-habitat"]').click();
  const at = () => page.evaluate(() => { const t = (s: string) => document.querySelector(s)!.getBoundingClientRect(); return { bar: Math.round(t('#topbar').bottom), row: Math.round(t('nav.tabs').top), rowEnd: Math.round(t('nav.tabs').bottom), head: Math.round(t('details[data-fold="s-habitat"] > summary').top) }; });
  await expect.poll(async () => { const a = await at(); return Math.abs(a.row - a.bar) <= 1 && a.head >= a.rowEnd - 1 && a.head <= a.rowEnd + 24; }, { timeout: 10_000 }).toBe(true);
  await expect(page.locator('details[data-fold="s-habitat"]')).toHaveAttribute('open', '');
  await expect(row.locator('a.on')).toHaveText('Where it grows');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('r358b 4: the sheet\'s counts are the record\'s own, and it says what the record does not hold @phone', async ({ page }) => {
  await page.goto(PAGE); await ready(page);
  const href = await page.locator('a[href^="/api/dossier/"]').first().getAttribute('href');
  const d = await (await page.request.get(href!)).json() as { occurrences: { georeferencedUsed: number; funnel?: unknown }; climate: { records: number; cells: number } };
  const n = (x: number) => x.toLocaleString('en-GB');
  await expect(page.locator('#how-we-know')).toContainText(`${n(d.climate.records)} wild spots`);
  const rain = await openSix(page, 'rain');
  await expect(rain.locator('ol.steps')).toContainText(`${n(d.climate.records)} kept`);
  await expect(rain.locator('ol.steps')).toContainText(`${n(d.climate.cells)} grid cells of about 5 km`);
  if (!d.occurrences.funnel) await expect(rain).toContainText('The full count of what was left out, and why, was not kept when this page was built. The record has the counts that were.');
  await closeSix(page, 'rain');
});

for (const [w, h] of [[390, 844], [1280, 900]] as const) {
  test(`r358b 5: the order of the page at ${w} px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(PAGE); await ready(page);
    // Round 379 (Design's reply 14): on a phone the quoted sentence under the name, and Add after the six.
    const top = async (s: string) => (await page.locator(s).first().boundingBox())!;
    const flow = w < 700 ? ['.top > .hero', 'h1.sci', '#first-quote', '#how-we-know', 'dl.six', '#top-add', '#top-add .acts2', '#stance', '#set-beside', '#growers-card', 'section.brief', 'nav.tabs'] : ['h1.sci', '#stance', '#set-beside', '#growers-card', '.lead .acts', 'section.brief', '#s-summary'];
    const ys: number[] = [];
    for (const s of flow) ys.push((await top(s)).y);
    expect(ys, flow.join(' > ')).toEqual([...ys].sort((a, b) => a - b));
    if (w >= 900) for (const s of ['.top > .hero', '#how-we-know', 'dl.six']) expect((await top(s)).x + (await top(s)).width, s).toBeLessThan((await top('h1.sci')).x);
  });
}

test('r358b 6: the growers\' card says what the section holds', async ({ page }) => {
  await page.goto('/species/welwitschia-mirabilis'); await ready(page);
  const card = page.locator('#growers-card');
  await expect(card).toBeVisible();
  // Other tests publish reports on this plant while this one runs: the card is held to what it says itself.
  if (/\d+ reports? on this plant/.test((await card.textContent()) ?? '')) await expect(card.getByRole('link', { name: /^Read (them|it)$/ })).toHaveAttribute('href', '#s-growers'); // each report's line is a link of its own (round 431)
  else { await expect(card).toContainText('Reports are just opening. None for this plant yet.'); await expect(card.getByRole('link', { name: 'Write the first' })).toHaveAttribute('href', '/growers/write?species=welwitschia-mirabilis'); }
});
