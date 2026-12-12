/**
 * r256d: a tap on a plant's photograph opens it while a newer photograph takes the cover (round 256; r219b 10's second
 * sighting, round 256's gate f, WebKit; its first in round 247's gate a).
 *
 * Two photographs added at once: the first is drawn as the cover, then the second, newer, takes its place, and the
 * picture is drawn again ({#key cover.id}). An instrumented r219b 10, 2 in 100 in WebKit two at once, logged pointerdown on
 * the old picture and mouseup on the hero outside the button: no click. Two causes, both fixed in the plant page:
 *  - the press was on the picture, a node the swap removed, so the release was on another node and no click joined them;
 *    the picture now takes no pointer events, so the tap is the button's own, and the button is not drawn again;
 *  - until the new picture is read from the vault the button held PhotoImg's waiting placeholder, 40 px high, and the
 *    hero fell from 260 or 430 px to 40 and back on every photograph added; the placeholder now has the picture's height.
 *
 * The swap is too quick to meet on purpose, so each cause is read as it stands: what is under the tap point, and the
 * height a waiting placeholder takes in the hero. With the two rules taken out: FAILED in Chromium, the phone and WebKit,
 * the IMG under the point.
 */
import { test, expect } from '@playwright/test';
import { ready, addPlant } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });
const ADD = '/plants/new?species=Copiapoa%20cinerea&key=5384013';

test('r256d 1: the tap on the cover is the button\'s own, and a waiting picture keeps the cover\'s height @phone', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto(ADD); await ready(page);
  await addPlant(page);
  const jpeg = async (fill: string) => Buffer.from(await page.evaluate((f) => { const c = document.createElement('canvas'); c.width = 64; c.height = 48; const x = c.getContext('2d')!; x.fillStyle = f; x.fillRect(0, 0, 64, 48); return c.toDataURL('image/jpeg').split(',')[1]; }, fill), 'base64');
  await page.locator('input[type=file][multiple]').first().setInputFiles([{ name: 'a.jpg', mimeType: 'image/jpeg', buffer: await jpeg('#3a7') }]);
  const hero = page.locator('button.heroimg');
  await expect(hero.locator('img')).toBeVisible({ timeout: 15_000 });
  const r = await page.evaluate(() => {
    const b = document.querySelector<HTMLElement>('button.heroimg')!;
    const box = b.getBoundingClientRect();
    const under = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    // A waiting picture, as PhotoImg draws one while the vault is read (its own markup), measured in place.
    const wait = document.createElement('span');
    wait.className = 'ph-wait';
    b.appendChild(wait);
    const waitH = Math.round(wait.getBoundingClientRect().height);
    wait.remove();
    return { under: under === b ? 'the button' : `${under?.tagName}.${under?.className}`, waitH, imgH: Math.round(b.querySelector('img')!.getBoundingClientRect().height) };
  });
  expect(r.under, 'what a tap at the cover\'s centre lands on').toBe('the button');
  expect(r.waitH, 'a waiting picture in the cover').toBe(r.imgH);
});
