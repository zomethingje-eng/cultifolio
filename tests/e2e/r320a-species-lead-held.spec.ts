/**
 * r320a, round 320 (the reviewer's reply 34; r305c's 52 px): when a species page's lead photograph fails after the page
 * is drawn, nothing under it moves.
 *
 * The loaded hero is the photograph's box and its credit's lines under it; the failed one was the box alone, so a failure
 * heard after the first paint took the credit's lines and margin out from under the reader (52 px at 390 px in r305c's
 * mount). Round 309's rule, as on the front page: the failed hero keeps the loaded one's structure, the credit drawn with
 * its words, hidden with its room kept, and out of the accessibility tree; "The photograph's own page" stays over the
 * placeholder, where it was.
 *
 * Here every photograph from the photograph host is held until the page is quiet, the boxes under the hero are read, and
 * then refused (404); they must not move. At 390 and 1280 px (the two-column top from 900 px), in every engine.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { goneQuiet } from './helpers/settled';

/** Quiet with the photograph held: goneQuiet's request rule, the fonts by `document.fonts.status`, then two tasks (r309e:
 * WebKit draws no frame at 1280 px while the photographs are held, and `document.fonts.ready` waits on the load). */
async function heldQuiet(page: Page, ms = 500, timeout = 20_000): Promise<void> {
  const out = new Set<unknown>();
  let last = Date.now();
  const began = (r: unknown) => { out.add(r); last = Date.now(); };
  const ended = (r: unknown) => { out.delete(r); last = Date.now(); };
  page.on('request', began); page.on('requestfinished', ended); page.on('requestfailed', ended);
  try {
    const t0 = Date.now();
    while (out.size || Date.now() - last < ms) {
      if (Date.now() - t0 > timeout) throw new Error(`the page did not go quiet in ${timeout} ms: ${out.size} request(s) still out`);
      await new Promise((r) => setTimeout(r, Math.min(50, ms)));
    }
  } finally { page.off('request', began); page.off('requestfinished', ended); page.off('requestfailed', ended); }
  await page.waitForFunction(() => document.fonts.status === 'loaded', undefined, { timeout });
  await page.evaluate(() => new Promise<void>((r) => setTimeout(() => setTimeout(r, 0), 0)));
}

for (const [width, height] of [[390, 664], [1280, 900]] as const) {
  test(`r320a: the species page's lead photograph failing late moves nothing at ${width} px`, async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, viewport: { width, height }, ...(width < 500 ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', serviceWorkers: 'block' });
    let release!: () => void;
    const go = new Promise<void>((f) => (release = f));
    await ctx.route((u) => u.hostname.startsWith('img.'), async (r) => { await go; await r.fulfill({ status: 404, body: '' }); });
    const page = await ctx.newPage();
    await page.goto('/species/copiapoa-cinerea', { waitUntil: 'domcontentloaded' }); await ready(page); // "load" waits for the held photograph
    const hero = page.locator('.top .hero.photo').first();
    await expect(hero).toBeVisible();
    await expect(page.locator('.hero.photo.failed')).toHaveCount(0); // held, not yet failed: the loaded hero is drawn
    await heldQuiet(page, 500);
    // What stands under the hero, in the page's order: in the top's column, then the sections.
    const below = () => hero.evaluate((h) => {
      const bottom = h.getBoundingClientRect().bottom;
      const left = h.getBoundingClientRect().left, right = h.getBoundingClientRect().right;
      return [...document.querySelectorAll('main h1, main p, main section, main nav, main table, main .sixw, main dl')]
        .map((e) => [e, e.getBoundingClientRect()] as const)
        .filter(([, r]) => r.height > 0 && r.top >= bottom - 1 && r.left < right && r.right > left)
        .slice(0, 8)
        .map(([e, r]) => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}.${[...e.classList].join('.')} ${Math.round(r.top + scrollY)}`);
    });
    const before = await below();
    expect(before.length, 'something stands under the photograph').toBeGreaterThan(0);
    release();
    const failed = page.locator('.top .hero.photo.failed');
    await expect(failed).toHaveCount(1, { timeout: 10_000 });
    await expect(failed.locator('.ph')).toContainText('photograph did not load');
    await goneQuiet(page, 500);
    expect(await below(), 'what stands under the photograph, after its failure').toEqual(before);
    // The credit's room is kept, unseen and unheard; the photograph's own page is still a link over the placeholder.
    for (const c of await failed.locator('.credkept').all()) await expect(c).toBeHidden();
    const heard = await failed.ariaSnapshot();
    expect(heard, heard).not.toMatch(/observed|CC BY|CC0|iNaturalist/);
    await expect(failed.getByRole('link', { name: "The photograph's own page" })).toBeVisible();
    await ctx.close();
  });
}
