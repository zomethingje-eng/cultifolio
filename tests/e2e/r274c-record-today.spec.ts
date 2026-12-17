/**
 * Round 274b (UX-5 6.2 and 6.3, board 29): a plant's record and Today in the new order. What it proves:
 *
 * 1. A plant's record on a phone: the number on its own line above the name, still in the h1; the actions in one row,
 *    Water then Record… then the species page; "This month at the habitat" a card of three tiles, Days, Nights and Rain,
 *    each edged in its measure's colour; the Log and the Photographs closed, each with its line (the Log's count and
 *    latest entry, "none of your own yet"); the rows in the board's order (Log, Photographs, Medium and pot, Notes, Where
 *    it came from); Water opens the Log on the line it wrote.
 * 2. Today with no location set: the frost watch is a card, what it gives, "Use my location" as its main button, and "Or
 *    find a town", which opens the town search with its field focused.
 * 3. Today: a due plant's days are in the heat colour, the colour the species page draws days in.
 *
 * On round-274 (2fe0cb43) every test FAILED: the number and the name on one line, the species link in the card's corner,
 * the month one sentence (#habitat-month a <p>), the Log and Photographs open sections, no #frost-none, the days in the
 * warm ink.
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';

test.use({ locale: 'en-GB', serviceWorkers: 'block' });
const DAY = 86_400_000;
const ago = (n: number) => { const d = new Date(Date.now() - n * DAY); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const plant = (id: string, no: string, more: Record<string, unknown> = {}): Row[] =>
  Object.entries({ acc: no, taxonName: 'Copiapoa cinerea', taxonKey: 5384013, status: 'growing', nameKind: 'species', locationId: 'w1', ...more }).map(([f, v]) => ['accession', id, f, v] as Row);
const place = (id: string, f: Record<string, unknown>): Row[] => Object.entries(f).map(([k, v]) => ['location', id, k, v] as Row);
const water = (id: string, acc: string, d: string): Row[] => [['event', id, 'acc', acc], ['event', id, 'd', d], ['event', id, 't', 'water']];

async function open(page: Page, rows: Row[], writer: string) {
  await page.addInitScript(() => { try { sessionStorage.setItem('cultifolio.backupNudgeHidden', '1'); } catch { /* fine */ } });
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, rows, Date.now() - 60 * DAY, writer);
}
/** An element's top, read in one step (no gap between a check and a read for a redraw to fall into), once it is drawn. */
const top = async (page: Page, sel: string) => { const l = page.locator(sel).first(); await expect(l).toBeVisible({ timeout: 20_000 }); return l.evaluate((e) => e.getBoundingClientRect().top); };
/**
 * The record as loaded: until the collection opens the page draws its skeleton, a card that already holds `h1.sci .accno`
 * (the number from the address), and the loaded card replaces it. GitHub's gate on af48425b measured the skeleton's number
 * and found it gone a moment later (a null box, first try only, chromium 2/4); the gate on 648f8cd9 met the same swap.
 */
async function loaded(page: Page) {
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await expect(page.locator('.skel')).toHaveCount(0);
}
/** A colour token as the page computes it, through an element's color. */
const token = (page: Page, name: string) => page.evaluate((n) => { const p = document.createElement('p'); p.style.color = `var(${n})`; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c; }, name);

test('r274c 1: a plant\'s record on a phone, in the board\'s order, its sections one line each @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, [...place('w1', { name: 'Kitchen windowsill', type: 'windowsill', indoor: true }), ...plant('p1', '2026-0001'), ...water('e1r274c', 'p1', ago(3))], 'r274cccccccccc01');
  await page.goto('/plants/2026-0001'); await ready(page); await loaded(page);
  const h1 = page.locator('h1.sci');
  await expect(h1).toContainText('2026-0001');
  expect(await top(page, 'h1.sci .accno')).toBeLessThan(await top(page, 'h1.sci .sciname'));
  // The actions in one row, the species page last.
  await expect(page.locator('#species-link')).toBeVisible({ timeout: 20_000 });
  const acts = await page.locator('.quickbar > .btn').allTextContents();
  expect(acts[0]).toBe('Water');
  expect(acts.indexOf('Record…')).toBeGreaterThan(0);
  expect(acts[acts.length - 1]).toBe('Species page');
  await expect(page.locator('.idcard #species-link')).toHaveCount(0);
  // This month at the habitat: a card of three tiles, each in its measure's colour.
  const month = page.locator('#habitat-month');
  await expect(month.locator('h2')).toHaveText('This month at the habitat');
  await expect(month.locator('.mt span')).toHaveText(['Days', 'Nights', 'Rain']);
  const edges = await month.locator('.mt').evaluateAll((els) => els.map((e) => getComputedStyle(e).borderTopColor));
  expect(edges).toEqual([await token(page, '--m-heat'), await token(page, '--m-cold'), await token(page, '--m-rain')]);
  // The Log and the Photographs closed, each with its line.
  const log = page.locator('details#log');
  await expect(log).not.toHaveAttribute('open', '');
  await expect(log.locator('summary .n')).toHaveText('1 entry');
  await expect(log.locator('#log-latest')).toHaveText(` · watered ${ago(3)}`);
  await expect(page.locator('details#photos')).not.toHaveAttribute('open', '');
  await expect(page.locator('details#photos summary .n')).toHaveText('none of your own yet');
  // The rows in the board's order.
  const ys = [];
  for (const s of ['#log', '#photos', '#medium', '#plant-notes', '#provenance']) ys.push(await top(page, s));
  expect([...ys].sort((x, y) => x - y)).toEqual(ys);
  // Water writes a line, and the Log opens on it.
  await page.locator('#water-now').click();
  await expect(log).toHaveAttribute('open', '');
  await expect(log.locator('.tlrow', { hasText: 'Watered' })).toHaveCount(2);
});

test('r274c 2: Today with no location set, the frost watch is a card with one main button and "Or find a town" @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, [...place('w1', { name: 'Kitchen windowsill', type: 'windowsill', indoor: true }), ...plant('p1', '2026-0001')], 'r274cccccccccc02');
  await page.goto('/today'); await ready(page);
  const card = page.locator('#frost-none');
  await expect(card.locator('.fnlead')).toHaveText('The nights ahead at your location: the coldest forecast, and any weather alert in force.');
  const use = card.getByRole('button', { name: 'Use my location', exact: true });
  await expect(use).toHaveClass(/\bpri\b/);
  await expect(page.locator('#frost-town-q')).toHaveCount(0);
  await card.getByRole('button', { name: 'Or find a town' }).click();
  await expect(page.locator('#frost-town-q')).toBeFocused();
  await expect(card.locator('#frost-why')).toContainText('rounded to about a kilometre'); // the site's own sentence, not the board's
});

test('r274c 3: on Today a due plant\'s days are in the heat colour', async ({ page }) => {
  await open(page, [...place('w1', { name: 'Kitchen windowsill', type: 'windowsill', indoor: true, waterDays: 7 }), ...plant('p1', '2026-0001'), ...water('e1r274c3', 'p1', ago(10))], 'r274cccccccccc03');
  await page.goto('/today'); await ready(page);
  const days = page.locator('.ldays.due').first();
  await expect(days).toBeVisible({ timeout: 20_000 });
  expect(await days.evaluate((e) => getComputedStyle(e).color)).toBe(await token(page, '--m-heat'));
});
