/**
 * Round 381 (Design's reply 14, 4): a species page's photograph opens in place, larger, in the sheet the six figures use;
 * a tap left the site for the source's page.
 *
 * 1. The lead and a gallery photograph open in the sheet, the address unchanged but for the history's own entry; the
 *    credit, the licence and the link to the source are on the screen with the photograph; nothing of its place is said.
 * 2. Next, Previous, the arrow keys go through every photograph of the page and round; the buttons stay where they are.
 * 3. Escape, the × and Back close it and stay on the page, the focus on the photograph pressed.
 * 4. A middle press or a held key is left to the browser, and with no script the photograph is a link to its source.
 * 5. Its code is asked for on the first press alone, and the photograph only from the site's own host.
 *
 * On f5dfdb10 (reasoned from the code there, not run): 1, 2, 3 and 5 FAILED (no sheet; the press opened the source's page); 4 held.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { servePhotos } from './r62w-shapes';

test.use({ serviceWorkers: 'block' });
const PAGE = '/species/welwitschia-mirabilis';
const sheet = (p: Page) => p.locator('dialog[open]:has(#photo-sheet-h)');
async function open(page: Page) { await servePhotos(page); await page.goto(PAGE); await ready(page); }

test('r381c 1: a photograph opens in the sheet with its credit, licence and source on the screen @phone', async ({ page }) => {
  await open(page);
  for (const at of [page.locator('.hero a.phlink'), page.locator('#s-photos a.ph, [data-fold="s-photos"] a.ph').first()]) {
    const href = await at.getAttribute('href');
    await at.click();
    const s = sheet(page);
    await expect(s).toBeVisible();
    expect(new URL(page.url()).pathname).toBe(PAGE);
    await expect(s.locator('a.src')).toHaveAttribute('href', href!);
    await expect(s.locator('a.src')).toHaveText('See it at iNaturalist');
    await expect(s.locator('#photo-sheet-credit')).toContainText(/grower\d.* · CC/);
    await expect(s.locator('#photo-sheet-credit a')).toHaveAttribute('href', /^https:\/\/creativecommons\.org\//);
    const img = s.locator('.pic img');
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0);
    // All of it on the screen at once: the photograph, the credit and the link.
    for (const x of [img, s.locator('#photo-sheet-credit'), s.locator('a.src')]) await expect(x).toBeInViewport({ ratio: 0.99 }); // a part of a pixel at the edge: phone WebKit reads 0.9989
    await page.keyboard.press('Escape');
    await expect(s).toHaveCount(0);
  }
});

test('r381c 2: Next, Previous and the arrow keys go through the page\'s photographs, the buttons where they were @phone', async ({ page }) => {
  await open(page);
  await page.locator('.hero a.phlink').click();
  const s = sheet(page), at = s.locator('[role=status]');
  await expect(at).toHaveText('Photograph 1 of 12');
  await s.locator('.panel').evaluate((e) => Promise.all(e.getAnimations().map((a) => a.finished))); // the sheet has slid in
  const next = s.getByRole('button', { name: 'Next' }), top = (await next.boundingBox())!.y;
  const seen = new Set<string>();
  for (let i = 1; i <= 12; i++) {
    await expect(at).toHaveText(`Photograph ${i} of 12`);
    seen.add((await s.locator('a.src').getAttribute('href'))!);
    expect(Math.abs((await next.boundingBox())!.y - top)).toBeLessThan(1);
    await next.click();
  }
  expect(seen.size).toBe(12);
  await expect(at).toHaveText('Photograph 1 of 12');
  await page.keyboard.press('ArrowLeft');
  await expect(at).toHaveText('Photograph 12 of 12');
  await page.keyboard.press('ArrowRight');
  await s.getByRole('button', { name: 'Next' }).click();
  await s.getByRole('button', { name: 'Previous' }).click();
  await expect(at).toHaveText('Photograph 1 of 12');
});

test('r381c 3: Escape, the close button and Back close it, and the focus returns @phone', async ({ page }) => {
  await open(page);
  const link = page.locator('.hero a.phlink');
  for (const close of [() => page.keyboard.press('Escape'), () => sheet(page).getByRole('button', { name: 'Close' }).click(), () => page.evaluate(() => history.back())]) {
    await link.click();
    await expect(sheet(page)).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.body.hasAttribute('data-sveltekit-replacestate'))).toBe(true); // the sheet's own entry in the history
    await close();
    await expect(sheet(page)).toHaveCount(0);
    await expect(link).toBeFocused();
    expect(new URL(page.url()).pathname).toBe(PAGE);
    await expect.poll(() => page.evaluate(() => document.body.hasAttribute('data-sveltekit-replacestate'))).toBe(false);
  }
});

test('r381c 4: a middle press or one with a key held is the link\'s own', async ({ page }) => {
  await open(page);
  const left = await page.locator('.hero a.phlink').evaluate((a) => [{ button: 0, ctrlKey: true }, { button: 0, metaKey: true }, { button: 0, shiftKey: true }, { button: 1 }].map((o) => {
    let prevented = false;
    const seen = (e: Event) => { prevented = e.defaultPrevented; e.preventDefault(); };
    document.addEventListener('click', seen, { once: true });
    a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...o }));
    return prevented;
  }));
  expect(left).toEqual([false, false, false, false]);
  await expect(sheet(page)).toHaveCount(0);
  // With no script the link is the server's: read from its HTML, since a second context beside the page hangs in Firefox.
  const html = await (await page.request.get(PAGE)).text(), tag = /<a [^>]*class="[^"]*phlink[^>]*>/.exec(html)?.[0] ?? '';
  expect(tag).toContain('href="https://www.inaturalist.org/observations/' + (await page.locator('.hero a.phlink').getAttribute('href'))!.split('/').pop() + '"');
});

test('r381c 5: its code comes with the first press, its photographs from the site\'s own host', async ({ page }) => {
  await open(page);
  await page.waitForLoadState('networkidle');
  const asked: string[] = [];
  page.on('request', (r) => asked.push(r.url()));
  await page.locator('.hero a.phlink').click();
  await expect(sheet(page)).toBeVisible();
  expect(asked.some((u) => /\/_app\/immutable\/.*\.js$/.test(u))).toBe(true);
  for (let i = 0; i < 4; i++) await sheet(page).getByRole('button', { name: 'Next' }).click();
  const hosts = new Set(asked.map((u) => new URL(u)).filter((u) => u.protocol.startsWith('http') && u.origin !== new URL(page.url()).origin).map((u) => u.host));
  expect([...hosts].filter((h) => h !== 'img.cultifolio.com')).toEqual([]);
});
