// Round 337: on a phone, opening the top bar's search sheet keeps the reader's place, read on every frame for a second
// after the tap and not only at once (r273b 2 read it once, and passed or failed by timing). WebKit moved the page 48 px
// at 300 px down (docs/REVIEW-ROUND-335.md): on the magnifier's press, before its click, and to the focused field after
// round 273's preventScroll. A scroll the reader did not make while the sheet is open is put back; the reader's own
// touch ends that, so their scroll moves the page. A failure says what happened when: the press, the click, the focus,
// the sheet and each scroll.
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';

const tapMag = async (page: Page) => {
  // Where the magnifier is drawn: click() would first scroll its target into view (r273b 2's note).
  const b = (await page.locator('#topbar .iconbtn.searchicon').boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
};

test('r337a 1: the search sheet keeps the page where it was while it is open, until the reader scrolls @phone-only', async ({ page }) => {
  await page.goto('/browse'); await ready(page);
  // Round 341: tapped before the collection opens, WebKit sent the release to a page link under the sticky bar while
  // /browse drew the collection's late parts, and the magnifier took no click (an engine fault; docs/REVIEW-ROUND-341.md).
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await page.evaluate(() => window.scrollTo(0, 300));
  const y = await page.evaluate(() => window.scrollY);
  expect(y).toBe(300);
  // The place the page is drawn at, read on every frame from the tap on, until a second after the focus: a scroll put
  // back before the frame is drawn is never seen by the reader, so frames are read, not scroll events.
  await page.evaluate(() => {
    const w = window as unknown as { placesSeen: number[]; tapAt: number; order: string[] };
    w.placesSeen = [];
    w.tapAt = performance.now();
    // What happened when, for the failure's message: the tap, the click, the focus and each scroll.
    w.order = [];
    const at = (s: string) => w.order.push(`${Math.round(performance.now() - w.tapAt)} ms ${s} at ${Math.round(window.scrollY)}`);
    const name = (n: EventTarget | null) => (n instanceof Element ? `${n.tagName.toLowerCase()}.${[...n.classList].join('.')}` : String(n));
    for (const t of ['pointerdown', 'mousedown', 'click', 'focusin', 'focusout', 'scroll']) addEventListener(t, (e) => at(`${t}${t === 'scroll' ? '' : ' ' + name(e.target)}`), { capture: true, passive: true });
    const box = document.querySelector('#topbar .site-search');
    if (box) new MutationObserver(() => at(`sheet ${box.classList.contains('open') ? 'open' : 'closed'}`)).observe(box, { attributes: true, attributeFilter: ['class'] });
    const frame = () => { w.placesSeen.push(Math.round(window.scrollY)); requestAnimationFrame(frame); };
    requestAnimationFrame(frame);
  });
  await tapMag(page);
  const sheet = page.locator('#topbar .site-search.open');
  const opened = await sheet.waitFor({ timeout: 10_000 }).then(() => true, () => false);
  const said = opened ? '' : await page.evaluate(() => `${location.href}; ${(window as unknown as { order: string[] }).order.join('; ')}`).catch(() => 'the page was gone');
  expect(opened, `the tap opened no sheet: ${said}`).toBe(true);
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('input')).toBeFocused();
  // A second of the page's own clock from the tap (WebKit's own scroll came 25 to 225 ms after the focus), and its frames.
  await page.waitForFunction(() => performance.now() - (window as unknown as { tapAt: number }).tapAt > 1000);
  const seen = await page.evaluate(() => (window as unknown as { placesSeen: number[] }).placesSeen);
  expect(seen.length).toBeGreaterThan(10);
  const order = await page.evaluate(() => (window as unknown as { order: string[] }).order.join('; '));
  expect(seen.filter((v) => v !== y), `frames drawn away from ${y} px, of ${seen.length}; ${order}`).toEqual([]);
  // A scroll the reader did not make, while the sheet is open, is put back.
  await page.evaluate(() => window.scrollTo(0, 400));
  await page.waitForFunction((v) => window.scrollY === v, y);
  // The reader's own touch ends the hold: their scroll stays.
  await page.evaluate(() => { dispatchEvent(new Event('touchstart')); window.scrollTo(0, 500); });
  const n = await page.evaluate(() => (window as unknown as { placesSeen: number[] }).placesSeen.length);
  await page.waitForFunction((k) => (window as unknown as { placesSeen: number[] }).placesSeen.length >= k + 10, n);
  expect(await page.evaluate(() => window.scrollY)).toBe(500);
  await expect(sheet).toBeVisible();
});
