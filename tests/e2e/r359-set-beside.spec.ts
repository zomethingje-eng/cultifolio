/**
 * Round 359 (docs/REVIEW-ROUND-359.md): "Set it beside where you grow" on the species page, on Copiapoa cinerea (average
 * coldest night of the year 6.2 °C, 39 yearly lows; coldest month's average nightly low 9.0 °C) and Copiapoa humilis (no
 * yearly lows). Proves:
 *
 * 1. Windowsill opens the "Where you grow" sheet at its kind; saved, the answer is in the box, the page where it was, and
 *    nothing under the box moved; the year section was not opened. A reload keeps the answer, and nothing moves from the
 *    first frame as the device's collection is read. Its month by month opens the year on it.
 * 2. "Use the room at night instead": the answer, the year, the panel, the space's page and a backup's record all say the
 *    room's, never the windowsill's.
 * 3. A light reading in lux with no hours is shown as the reading, with what the day's figure needs; with both figures one
 *    sentence shows and the other is a press away; the box is one height through all of it, with a long name too.
 * 4. A page with no yearly lows gives both figures and no difference, and says why.
 * 5. A lamp's hours alone; the reader's own plants of the species are linked; Undo takes the answer back.
 * 6. With scripts off the box is on the page, its choices links to Cultivation.
 *
 * On 56bb479e every test FAILED: the box was one row, "Compare with where you grow", and Save went to the year's charts.
 */
import { test, expect, type Page } from '@playwright/test';
import { NO_STATE } from './helpers/folds';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { positionsFromStart, startPositions, positionMoves } from './helpers/positions';
import { expectLens } from './helpers/lens';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });
const SLUG = '/species/copiapoa-cinerea';
const DAY = 86_400_000;
const FIRST = 'Each asks one or two figures. The answer appears here, and stays on this device unless you turn on sync.';
const CLOSING = 'A comparison of two climates, not a prediction for your plant.';
const BELOW = ['#set-beside', '#set-beside .close', '.sindex', '#s-summary', '.lead', '#hardiness'];
const space = (id: string, f: Record<string, unknown>): Row[] => Object.entries(f).map(([k, v]) => ['location', id, k, v] as Row);
const answer = (page: Page) => page.locator('#set-beside-answer');
const choice = (page: Page, k: string) => page.locator(`#set-beside [data-kind=${k}]`);
const sheet = (page: Page) => page.locator('dialog.sheet[aria-labelledby="where-h"]');
const height = (page: Page) => page.locator('#set-beside').evaluate((e) => Math.round(e.getBoundingClientRect().height * 10) / 10);
const collectionOpen = (page: Page) => page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
async function open(page: Page, slug = SLUG) {
  await page.goto(slug); await ready(page); await collectionOpen(page);
  await page.waitForFunction(() => document.fonts.status === 'loaded');
}
async function seed(page: Page, rows: Row[]) {
  await page.goto('/plants'); await ready(page); await collectionOpen(page);
  await inject(page, rows, Date.now() - 5 * DAY, 'r359bbbbbbbbb001');
}

test('r359 1: a windowsill saved is answered in the box, a reload keeps it, and nothing moves @phone', async ({ page, context }) => {
  await open(page);
  await expect(answer(page)).toHaveText(FIRST);
  await expect(page.locator('#set-beside .close')).toHaveText(CLOSING);
  await choice(page, 'windowsill').scrollIntoViewIfNeeded();
  await startPositions(page, BELOW);
  await choice(page, 'windowsill').click();
  const s = sheet(page);
  await expect(s.locator('h2')).toHaveText('A windowsill');
  await expect(s).toContainText('One or two figures. Then this plant’s habitat is shown beside them.');
  await expect(s).toContainText('The lowest a thermometer by the pot has read.');
  await expect(page.locator('#where-foot')).toHaveText('Saved as a space named “Windowsill”, on this device. Rename it under My plants › Spaces.');
  await page.locator('#where-temp').fill('8');
  await page.locator('#where-save').click();
  await expect(s).toBeHidden();
  const said = "Your windowsill's coldest night, 8 °C, is 1.8 °C warmer than the average coldest night of the year where it grows wild (6.2 °C).";
  await expect(answer(page)).toHaveText(said);
  await expect(choice(page, 'windowsill')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.toast')).toContainText('Saved: Windowsill, coldest 8.0 °C.');
  await expect(page.locator('#set-beside')).toContainText(CLOSING);
  expect(new URL(page.url()).hash).toBe('');
  let m = await positionMoves(page);
  expect(m.frames, 'frames recorded').toBeGreaterThan(5);
  // Round 358: the first answer makes its own room (the reader's own press, and once a device); the box stays where it is.
  expect(m.moves.filter((x) => x.sel === '#set-beside').map((x) => `${x.sel} ${x.from.top} -> ${x.to.top}`)).toEqual([]);
  // The device's own figure, read after the page is drawn, from the first frame on.
  await positionsFromStart(context, BELOW);
  await page.reload(); await ready(page);
  await expect(answer(page)).toHaveText(said);
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  m = await positionMoves(page);
  expect(m.frames, 'frames recorded').toBeGreaterThan(5);
  // Every watched box's place under the choices is the answer's room; a move of the whole page with the box is not the box's.
  const own = m.moves.filter((x) => x.sel !== '#set-beside' && !m.moves.some((b) => b.sel === '#set-beside' && b.at === x.at && b.to.top - b.from.top === x.to.top - x.from.top));
  expect(own.map((x) => `${x.sel} ${x.from.top} -> ${x.to.top}`)).toEqual([]);
  await page.locator('#set-beside').getByRole('link', { name: 'All three cold figures' }).click();
  await expect(page.locator('#hardiness')).toBeInViewport();
  await page.locator('#set-beside').getByRole('button', { name: 'See it month by month' }).click();
  await expectLens(page, 'Windowsill');
});

test('r359 2: the room at night is said as the room\'s wherever its figure stands @phone', async ({ page }) => {
  await open(page);
  await choice(page, 'windowsill').click();
  const s = sheet(page);
  await s.getByLabel('No thermometer there. Use the room at night instead, and label it so.').check();
  await expect(s).toContainText('Your room at night');
  await page.locator('#where-temp').fill('13');
  await page.locator('#where-save').click();
  await expect(answer(page)).toHaveText("Your room at night, 13 °C, is 4.0 °C warmer than the average nightly low in its habitat's coldest month (9.0 °C).");
  await expect(page.locator('.toast')).toContainText('Saved: Windowsill, room at night 13.0 °C.');
  await page.reload(); await ready(page);
  await expect(answer(page)).toContainText('Your room at night, 13 °C,');
  await expect(page.locator('#growing-windowsill p[data-k=nights]')).toHaveText(/^Your room at night, 13\.0\s°C:/);
  await page.locator('#set-beside').getByRole('button', { name: 'See it month by month' }).click();
  await expect(page.locator('#lens-nights')).toHaveText(/^Your room at night, 13\.0\s°C:/);
  await expect(page.locator('#yours-key')).toContainText('your room at night, for Windowsill');
  // The space's own form holds the mark, and an edit of something else keeps it.
  await page.locator('#set-beside').getByRole('link', { name: 'Change its figures' }).click();
  await expect(page.locator('#e-floorkind')).toHaveValue('room');
  await page.locator('#e-hours').fill('10');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${SLUG}#set-beside$`));
  await ready(page);
  await expect(answer(page)).toContainText('Your room at night, 13 °C,');
});

test('r359 3: light alone, then both, in one height @phone', async ({ page }) => {
  await open(page);
  const first = await height(page);
  await choice(page, 'windowsill').click();
  await expect(page.locator('#where-unit')).toHaveValue('lux');
  await page.locator('#where-ppfd').fill('16000');
  await expect(page.locator('#where-lux')).toContainText('lux × 0.0185, Apogee Instruments’ factor for sunlight');
  await page.locator('#where-save').click();
  await expect(answer(page)).toHaveText("Light at your windowsill: 296 µmol/m²/s when it was read. The habitat's figure is for a whole day, so setting the two side by side needs the hours of light a day.");
  const h = await height(page); // the room from the first answer on
  expect(first, 'before one, no blank room').toBeLessThan(h);
  // Two spaces with both figures, one of a long name (24 characters, the longest the box prints) and one longer.
  await seed(page, [
    ...space('a1', { name: 'Upstairs bathroom window', type: 'windowsill', floorC: -12.4, ppfd: 296, lightHours: 8 }),
    ...space('a2', { name: 'Greenhouse behind the garage, north end', type: 'greenhouse', floorC: -10.5 })
  ]);
  await open(page);
  await choice(page, 'greenhouse').click();
  await expect(answer(page)).toHaveText(/^Your greenhouse's coldest night, −10\.5\s°C, is 16\.7\s°C cooler than/);
  expect(await height(page)).toBe(h);
  await choice(page, 'greenhouse').click(); // shown already: the sheet's list, to pick another
  await sheet(page).locator('#where-yours .row', { hasText: 'Upstairs bathroom window' }).click();
  await expect(answer(page)).toHaveText(/^Your Upstairs bathroom window's coldest night, −12\.4\s°C, is 18\.6\s°C cooler than/);
  expect(await height(page)).toBe(h);
  await page.locator('#set-beside').getByRole('button', { name: 'Show its light' }).click();
  await expect(answer(page)).toHaveText(/^Light at your Upstairs bathroom window, 8\.5\smol\/m²\/day \(296\sµmol\/m²\/s held for 8\sh\), is [\d.]+\smol\/m²\/day less than the open sky gives in its habitat's darkest month \([\d.]+\smol\/m²\/day\)\.$/);
  expect(await height(page)).toBe(h);
});

test('r359 4: with no yearly lows, both figures and why there is no difference', async ({ page }) => {
  await seed(page, space('ws', { name: 'Windowsill', type: 'windowsill', floorC: 8 }));
  await open(page, '/species/copiapoa-humilis');
  await expect(answer(page)).toHaveText("Your windowsill's coldest night is 8 °C. The average nightly low in its habitat's coldest month is 10.5 °C. This page has no yearly lows, so the nearest figure is an average, not a coldest night.");
  await expect(page.locator('#set-beside').getByRole('link', { name: 'How cold it gets' })).toBeVisible();
});

test('r359 5: a lamp\'s hours alone; the reader\'s own plants; Undo', async ({ page }) => {
  await seed(page, Object.entries({ acc: '2026-0359', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species' }).map(([k, v]) => ['accession', 'p1', k, v] as Row));
  await open(page);
  await expect(page.locator('#set-beside .mine')).toHaveText('You grow one of these ›');
  await choice(page, 'lights').click();
  await page.locator('#where-hours').fill('14');
  await page.locator('#where-save').click();
  await expect(answer(page)).toHaveText(/^Your lamp is on 14\sh a day\. Where this plant grows wild, the day is [\d.]+ to [\d.]+\sh long through the year\.$/);
  await page.locator('.toast').getByRole('button', { name: 'Undo' }).click();
  await expect(answer(page)).toHaveText(FIRST);
});

test.describe('r359 6: scripts off', () => {
  test.use({ javaScriptEnabled: false, storageState: NO_STATE }); // Firefox writes a kept state with a script, so it waits for ever here
  test('the box is on the page, its choices links to Cultivation @phone', async ({ page }) => {
    await page.goto(SLUG);
    await expect(page.locator('#set-beside h2')).toHaveText('Set it beside where you grow');
    await expect(answer(page)).toHaveText(FIRST);
    for (const k of ['outdoors', 'greenhouse', 'windowsill', 'lights']) await expect(choice(page, k)).toHaveAttribute('href', '#s-cultivation');
    await expect(choice(page, 'windowsill')).not.toHaveAttribute('role', 'button');
    await expect(page.locator('#s-cultivation')).toHaveCount(1);
  });
});
