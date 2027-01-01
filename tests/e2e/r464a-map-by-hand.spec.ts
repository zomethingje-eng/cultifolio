/**
 * Round 464 (the owner, on an iPhone, 1 January 2027: "it can only zoom in via the plus and minus, not by using two fingers to
 * zoom in and move around the map"): the region map by hand.
 * 1. Two fingers parting zoom the map in, towards the spot between them, and tick nothing; then one finger moves it; then a
 *    tap ticks a region as before; two fingers closing bring the whole world back.
 * 2. The same with real touches, which a browser may take for its own scrolling or zooming (Chromium on a phone: the one
 *    engine whose touches a test can make), and the page under the map neither zooms nor scrolls.
 * 3. The mouse: a drag moves a zoomed map and ticks nothing, a press ticks; "+" zooms to what is in sight, not back to a
 *    region left behind; the whole world has nowhere to go.
 * On 97885db8: 1, 2 and 3 FAILED, the map's frame never moved.
 */
import { expect, test, type Page } from '@playwright/test';
import { chromiumOnly } from './helpers/engines';
import { ready } from './helpers/smoke';

const open = async (page: Page) => {
  await page.goto('/browse#map'); await ready(page);
  const map = page.getByRole('application'); await expect(map).toBeVisible();
  await expect(map.locator('.rg').first()).toBeAttached();
  return map;
};
const frame = (page: Page) => page.evaluate(() => document.querySelector('dialog .map')!.getAttribute('viewBox')!.split(' ').map(Number));
const at = (page: Page) => page.evaluate(() => { const r = document.querySelector('dialog .map')!.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; });
/** Fingers as pointer events, for every engine: each step is where each finger is. */
const hands = (page: Page, steps: Array<Array<[number, number]>>) => page.evaluate(async (S) => {
  const el = document.querySelector('dialog .map')!, n = S[0].length;
  const say = (type: string, i: number, [x, y]: number[]) => el.dispatchEvent(new PointerEvent(type, { pointerId: 50 + i, pointerType: 'touch', isPrimary: i === 0, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: y, bubbles: true, cancelable: true }));
  for (let i = 0; i < n; i++) say('pointerdown', i, S[0][i]);
  for (const s of S.slice(1)) { for (let i = 0; i < n; i++) say('pointermove', i, s[i]); await new Promise((r) => requestAnimationFrame(r)); }
  for (let i = 0; i < n; i++) say('pointerup', i, S[S.length - 1][i]);
}, steps);
const ticked = (page: Page) => page.locator('dialog .rg.on').count();

test('r464a 1: two fingers zoom and move the map, one moves it once zoomed @phone', async ({ page }) => {
  await open(page);
  const world = await frame(page), c = await at(page);
  expect(world[2]).toBe(360);
  await hands(page, [[[c.x - 20, c.y], [c.x + 20, c.y]], [[c.x - 50, c.y], [c.x + 50, c.y]], [[c.x - 80, c.y], [c.x + 80, c.y]]]);
  await expect.poll(async () => (await frame(page))[2]).toBeCloseTo(90, 0);
  const near = await frame(page);
  expect(near[0] + near[2] / 2).toBeCloseTo(world[0] + world[2] / 2, 0); // what was between the fingers still is
  expect(await ticked(page)).toBe(0);
  await hands(page, [[[c.x, c.y]], [[c.x - 30, c.y]], [[c.x - 60, c.y]]]);
  await expect.poll(async () => (await frame(page))[0]).toBeGreaterThan(near[0] + 5);
  expect((await frame(page))[2]).toBe(near[2]);
  await page.locator('dialog .rg').evaluateAll((gs) => { const b = document.querySelector('dialog .map')!.getBoundingClientRect(); const g = gs.find((x) => { const r = x.getBoundingClientRect(); return r.left > b.left && r.right < b.right && r.top > b.top && r.bottom < b.bottom; })!; g.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, bubbles: true, button: 0 })); g.dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, bubbles: true, button: 0 })); g.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 })); });
  await expect.poll(() => ticked(page)).toBe(1);
  await hands(page, [[[c.x - 90, c.y], [c.x + 90, c.y]], [[c.x - 40, c.y], [c.x + 40, c.y]], [[c.x - 10, c.y], [c.x + 10, c.y]]]);
  await expect.poll(() => frame(page)).toEqual(world);
});

test('r464a 2: with real touches the map zooms and the page does not @phone', chromiumOnly('only Chromium lets a test make real touches, which a browser may take for its own scrolling'), async ({ page, isMobile }) => {
  test.skip(!isMobile, 'a desktop has no touch screen');
  await open(page);
  await expect(page.locator('dialog .keys.touch')).toHaveText('Two fingers zoom and move the map. Zoomed in, one finger moves it.');
  await expect(page.locator('#mp-keys')).toBeHidden();
  const c = await at(page), cdp = await page.context().newCDPSession(page);
  const touch = (type: string, pts: number[][]) => cdp.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  await touch('touchStart', [[c.x - 20, c.y], [c.x + 20, c.y]]);
  for (const d of [30, 45, 60, 80]) await touch('touchMove', [[c.x - d, c.y], [c.x + d, c.y]]);
  await touch('touchEnd', []);
  await expect.poll(async () => (await frame(page))[2]).toBeLessThan(120);
  const near = await frame(page);
  await touch('touchStart', [[c.x, c.y]]);
  for (const d of [10, 25, 40, 60]) await touch('touchMove', [[c.x - d, c.y - d / 3]]);
  await touch('touchEnd', []);
  await expect.poll(async () => (await frame(page))[0]).toBeGreaterThan(near[0] + 5);
  expect(await ticked(page)).toBe(0);
  expect(await page.evaluate(() => [visualViewport!.scale, document.querySelector('dialog .body')!.scrollTop])).toEqual([1, 0]);
});

test('r464a 3: the mouse moves a zoomed map and ticks nothing by it', async ({ page }) => {
  await open(page);
  const c = await at(page), world = await frame(page);
  const drag = async (dx: number) => { await page.mouse.move(c.x, c.y); await page.mouse.down(); await page.mouse.move(c.x + dx / 2, c.y, { steps: 3 }); await page.mouse.move(c.x + dx, c.y, { steps: 3 }); await page.mouse.up(); };
  await drag(80);
  expect(await frame(page)).toEqual(world);
  await page.getByRole('button', { name: 'Zoom in' }).click(); await page.getByRole('button', { name: 'Zoom in' }).click();
  const near = await frame(page); expect(near[2]).toBe(90);
  const before = await ticked(page);
  await drag(-120);
  await expect.poll(async () => (await frame(page))[0]).toBeGreaterThan(near[0] + 5);
  expect(await ticked(page)).toBe(before);
  const moved = await frame(page);
  await page.getByRole('button', { name: 'Zoom in' }).click();
  const closer = await frame(page);
  expect(closer[2]).toBe(45);
  expect(closer[0]).toBeGreaterThanOrEqual(moved[0] - 0.01); expect(closer[0] + closer[2]).toBeLessThanOrEqual(moved[0] + moved[2] + 0.01);
});
