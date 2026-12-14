/**
 * Round 261 (docs/REVIEW-ROUND-261.md): Today, the UX hand-off's 96 (board 17) and the outside hand-off's 102 (board 20).
 *
 * 1. (96) With the example at 390 and 1280 px the tops run By space, Frost watch, the habitat card, Also today; at 390 px
 *    the first job's tick is inside the first screen, above the tab bar.
 * 2. (96) With a frost to say, Frost watch is first and the habitat card still follows By space.
 * 3. (102) One ticked, one unticked, one skipped: the rows say what Done will write; Done writes a watering and a left
 *    dry and nothing for the third, its words count only those, a line says one was skipped; the third stays under its
 *    space and in the pill; Undo takes back the two and leaves the skip; after a reload the same day it is still skipped,
 *    and the next day it is not. Skip and Undo are 44 px tall.
 * 4. (102) A space whose plants are all skipped writes nothing, and its button says so; ticking a skipped plant un-skips it.
 *
 * On 1bd09829: 1 and 2 FAILED (the card first, 592 px above By space at 390 px); 3 and 4 FAILED (no Skip; Done wrote a
 * left dry for every unticked plant).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { seedWait } from './helpers/pace';

test.use({ locale: 'en-GB', serviceWorkers: 'block' });
const DAY = 86_400_000;
const ago = (n: number) => { const d = new Date(Date.now() - n * DAY); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const plant = (id: string, no: string, loc: string, more: Record<string, unknown> = {}): Row[] =>
  Object.entries({ acc: no, taxonName: 'Refusia testii', status: 'growing', nameKind: 'species', locationId: loc, ...more }).map(([f, v]) => ['accession', id, f, v] as Row);
let ev = 0;
const water = (acc: string, d: string): Row[] => { const id = `ev${++ev}r261`; return [['event', id, 'acc', acc], ['event', id, 'd', d], ['event', id, 't', 'water']]; };
const space = (id: string, name: string): Row[] => [['location', id, 'name', name], ['location', id, 'type', 'bench'], ['location', id, 'sort', 1]];
/** The clock moved on by `__shift` in localStorage, read at each load (smoke-4's, for "the next day"). */
const shiftable = () => { const real = Date.now; const OD = Date; let shift = 0; try { shift = Number(localStorage.getItem('__shift') ?? 0); } catch { /* none */ } (globalThis as { __shift?: number }).__shift = shift; globalThis.Date = class extends OD { constructor(...args: unknown[]) { if (args.length === 0) super(real() + ((globalThis as { __shift?: number }).__shift ?? 0)); else super(...(args as [number])); } static now() { return real() + ((globalThis as { __shift?: number }).__shift ?? 0); } } as DateConstructor; };

async function open(page: Page, rows: Row[], writer: string) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, rows, Date.now() - 60 * DAY, writer);
  await page.goto('/today'); await ready(page);
}
const top = async (page: Page, sel: string) => (await page.locator(sel).boundingBox())!.y;

for (const [w, h] of [[390, 844], [1280, 900]] as const) {
  test(`r261a 1: the jobs first at ${w} px: By space, Frost watch, the habitat card, Also today`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/plants'); await ready(page);
    await page.click('#try-sample');
    await expect(page.locator('html[data-demo]')).toBeAttached({ timeout: 20_000 });
    await expect(page.locator('.rows > *')).toHaveCount(12, { timeout: seedWait() });
    await page.goto('/today'); await ready(page);
    await expect(page.locator('#habitat-months li').first()).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('#habitat-months h2')).toHaveText("This month at your plants' habitats");
    const bySpace = await top(page, '#water-h'), frost = await top(page, '#frost-h'), card = await top(page, '#habitat-months');
    expect(bySpace).toBeLessThan(frost);
    expect(frost).toBeLessThan(card);
    if (await page.locator('#rest-h').isVisible()) expect(card).toBeLessThan(await top(page, '#rest-h'));
    if (w === 390) {
      const tick = (await page.locator('#water .look .tickbox').first().boundingBox())!;
      const bar = (await page.locator('#tabbar').boundingBox())!;
      expect(tick.y).toBeGreaterThanOrEqual(0);
      expect(tick.y + tick.height).toBeLessThanOrEqual(bar.y);
    }
  });
}

test('r261a 2: with a frost to say, Frost watch is first and the habitat card still follows By space', async ({ page }) => {
  const now = Date.now();
  const days = [1, 2].map((d) => { const date = new Date(now + d * DAY).toISOString().slice(0, 10); return { date, tmin: d === 1 ? -1.5 : 4, tmax: 9, precipMm: 0, steps: 24, tminAt: `${date}T05:00:00Z` }; });
  const body = { lat: 40.38, lon: -80.05, forecast: { source: 'met.no', fetched: new Date(now).toISOString(), days, hoursCovered: 48, offsetH: -5, firstFrost: days[0].date }, alerts: [], alertsStatus: 'none', risk: { level: 'frost', text: `Frost forecast: −1.5 °C (${days[0].date}, MET Norway).` }, attribution: ['Forecast data from MET Norway (CC BY 4.0)'] };
  await page.route(/\/api\/forecast/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/plants'); await ready(page);
  await page.evaluate(() => localStorage.setItem('cultifolio.frost.site', JSON.stringify({ lat: 40.38, lon: -80.05, name: 'Home' })));
  await open(page, [...space('s1', 'Bench 1'), ...plant('c1', '2026-0001', 's1', { taxonName: 'Copiapoa cinerea', taxonKey: 5384013, waterDays: 14 }), ...water('c1', ago(20))], 'r261aaaaaaaaaa02');
  await expect(page.locator('#frost.first .risk.card')).toContainText('Frost forecast');
  await expect(page.locator('#habitat-months li').first()).toBeVisible({ timeout: 20_000 });
  const frost = await top(page, '#frost-h'), bySpace = await top(page, '#water-h'), card = await top(page, '#habitat-months');
  expect(frost).toBeLessThan(bySpace);
  expect(bySpace).toBeLessThan(card);
});

test('r261a 3: a plant not got to is skipped: Done writes nothing for it, it stays on Today for the day, Undo leaves the skip', async ({ page }) => {
  await page.context().addInitScript(shiftable);
  await open(page, [...space('s1', 'Bench 1'), ...['p1', 'p2', 'p3'].flatMap((id, i) => [...plant(id, `2026-000${i + 1}`, 's1', { waterDays: 14 }), ...water(id, ago(20))])], 'r261aaaaaaaaaa03');
  const s = page.locator('#stop-s1');
  for (const id of ['p1', 'p2', 'p3']) await expect(s.locator(`#w-${id}`)).toBeChecked();
  await expect(s.locator('.lookrec')).toHaveCount(0); // a ticked row says nothing more
  await s.locator('#w-p2').uncheck();
  await expect(s.locator('#rec-p2')).toHaveText('Will be recorded: looked at, left dry · Skip');
  await s.locator('#w-p3').uncheck();
  const skip = s.locator('#rec-p3').getByRole('button', { name: /^Skip 2026-0003/ });
  expect((await skip.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await skip.click();
  await expect(s.locator('#rec-p3')).toHaveText('Skipped: nothing is recorded, it stays on Today · Undo');
  await expect(s.locator('.look.skipped')).toHaveCount(1);
  expect((await s.locator('#rec-p3').getByRole('button', { name: /^Undo the skip/ }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  const done = s.locator('button.doneall');
  await expect(done).toHaveText('Done · 1 watered, 1 left dry');
  await expect(s.locator('#skips-s1')).toHaveText('1 skipped: nothing is recorded for it, and it stays on Today.');
  await done.click();
  await expect(s.locator('.row.done')).toContainText('Done · 1 watered, 1 left dry');
  // the skipped plant is still under its space, and counted
  await expect(s.locator('.spacestate')).toHaveText('1 to look at');
  if ((await s.locator('.spacehead').getAttribute('aria-expanded')) === 'false') await s.locator('.spacehead').click();
  await expect(s.locator('.look')).toHaveCount(1);
  await expect(s.locator('#rec-p3')).toContainText('Skipped: nothing is recorded');
  // Undo takes back the two lines and leaves the skip
  await s.locator('.row.done').getByRole('button', { name: 'Undo' }).click();
  await expect(s.locator('.row.done')).toHaveCount(0);
  await expect(s.locator('.look')).toHaveCount(3);
  await expect(s.locator('#rec-p3')).toContainText('Skipped');
  await s.locator('#w-p2').uncheck();
  await s.locator('button.doneall').click();
  await expect(s.locator('.row.done')).toContainText('Done · 1 watered, 1 left dry');
  // the logs: a watering, a left dry, and nothing new for the third
  await page.goto('/plants/2026-0002'); await ready(page);
  await expect(page.locator('.tl')).toContainText('Looked at, left dry');
  await page.goto('/plants/2026-0003'); await ready(page);
  await expect(page.locator('.tl')).not.toContainText('Looked at, left dry');
  await expect(page.locator('.cards .card', { hasText: 'Since watered' }).locator('.val')).toHaveText(/^20/);
  // a reload the same day: still listed, still skipped
  await page.goto('/today'); await ready(page);
  await expect(s.locator('.spacestate')).toHaveText('1 to look at');
  await expect(s.locator('.look')).toHaveCount(1);
  await expect(s.locator('#rec-p3')).toContainText('Skipped');
  // the next day: not skipped
  await page.evaluate(() => localStorage.setItem('__shift', String(86_400_000)));
  await page.goto('/today'); await ready(page);
  await expect(s.locator('#w-p3')).toBeChecked();
  await expect(s.locator('.look.skipped')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('cultifolio.todaySkips'))).toBe(null);
});

test('r261a 4: a space whose plants are all skipped writes nothing; ticking a skipped plant un-skips it', async ({ page }) => {
  await open(page, [...space('s1', 'Bench 1'), ...plant('q1', '2026-0001', 's1', { waterDays: 14 }), ...water('q1', ago(20))], 'r261aaaaaaaaaa04');
  const s = page.locator('#stop-s1');
  await s.locator('#w-q1').uncheck();
  await s.locator('#rec-q1').getByRole('button', { name: /^Skip/ }).click();
  const done = s.locator('button.doneall');
  await expect(done).toHaveText('Nothing to record: every plant here is skipped');
  await expect(done).toHaveAttribute('aria-disabled', 'true');
  await done.click({ force: true }); // aria-disabled: pressed, it does nothing
  await expect(s.locator('.row.done')).toHaveCount(0);
  await s.locator('#w-q1').check();
  await expect(s.locator('.look.skipped')).toHaveCount(0);
  await expect(done).toHaveText('Done · 1 watered');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('cultifolio.todaySkips'))).toBe(null);
});
