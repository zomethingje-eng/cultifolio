/**
 * r309e, round 309 (V10's failure in this PC's whole runs of 17 December, GATE-FAILURES): when the front page's lead
 * photograph does not load, its credit is hidden, never removed, so nothing under it moves.
 *
 * The fixture's photographs are not on img.cultifolio.com (it answers 404). Where the 404 was heard before the first paint
 * (GitHub's runners), nothing moved; where it came after (this PC tonight, 0.2 to 0.3 s from the host), the lead's credit
 * line was removed (`.leadph figcaption.gone { display: none }`), 37 px and its margin, and the trail under it rose 43 px:
 * r67v V10's 0.0145 at 390 px. A reader on a slow line whose photograph fails saw the same. The tiles' own credits have held
 * their room since round 67 (`visibility: hidden`); the lead's now does too.
 *
 * Here the photograph's request is held until the page has gone quiet, the boxes under the figure are read, and then it is
 * refused; the boxes must not move. It reads positions, not layout-shift entries, so it runs in every engine, on the catalogue's address (a
 * returning visitor, as V10) and the front page, at 390 and 1280 px. The kept room says nothing to a screen reader either
 * (the reviewer's reply 27): each credit computed hidden, and none of their words in the accessibility tree. On 8740ea1b: FAILED (written, run below).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { goneQuiet } from './helpers/settled';
import { png240 } from './r62w-shapes';

/**
 * The page quiet while its photograph is held (goneQuiet's rule, without `document.fonts.ready`). WebKit settles
 * `document.fonts.ready` only once the document has loaded, and a held photograph keeps it loading, so goneQuiet waited
 * out the test's 60 s in WebKit (GitHub's gate on 9346ae5b, all four cases); Chromium and Firefox settle it at once.
 * The fonts are read from `document.fonts.status` instead. Then two tasks, not two frames: with the photographs held,
 * WebKit at 1280 px draws no frame (a probe of 18 December: no requestAnimationFrame callback in 2 s, the page visible,
 * timers running; at 390 px, and in Chromium at both, frames came), and the page's own work is done by then (Svelte's
 * effects run in microtasks). What this test reads is layout, which a read of a box brings up to date, not paint.
 */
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

for (const [path, width, height] of [['/?by=genus', 390, 664], ['/?by=genus', 1280, 900], ['/', 390, 664], ['/', 1280, 900]] as const) {
  test(`r309e: the lead photograph failing late moves nothing on ${path} at ${width} px`, async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, viewport: { width, height }, ...(width < 500 ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', serviceWorkers: 'block' });
    await ctx.addInitScript(() => localStorage.setItem('cultifolio.welcomed', '1'));
    // Every photograph from the photograph host is held until the test lets it go, then refused as the host refuses the fixture's.
    let release!: () => void;
    const go = new Promise<void>((f) => (release = f));
    await ctx.route((u) => u.hostname.startsWith('img.'), async (r) => { await go; await r.fulfill({ status: 404, body: '' }); });
    const page = await ctx.newPage();
    await page.goto(path, { waitUntil: 'domcontentloaded' }); await ready(page); // "load" waits for the held photograph
    await heldQuiet(page, 500); // every other late part drawn: what moves below is the failure's alone
    const fig = page.locator('figure.leadph').first();
    // Where everything after the figure stands, in the page's own order: the trail, the line under it and the next sections.
    const below = () => fig.evaluate((f) => {
      const top = f.getBoundingClientRect().bottom;
      return [...document.querySelectorAll('main table, main section, main p')].map((e) => [e, e.getBoundingClientRect()] as const).filter(([, r]) => r.height > 0 && r.top >= top - 1).slice(0, 8).map(([e, r]) => `${e.tagName.toLowerCase()}.${[...e.classList].filter((c) => c !== 'gone').join('.')} ${Math.round(r.top)}`);
    });
    const before = await below();
    expect(before.length, 'something stands under the photograph').toBeGreaterThan(0);
    release();
    await expect(fig.locator('.phfail')).toHaveCount(1, { timeout: 10_000 }); // the photograph did not load, and says so
    if (await fig.locator('.leadcap').count()) await expect(fig.locator('.leadcap')).toBeHidden(); // no credit stands under a photograph that did not load
    await goneQuiet(page, 500);
    expect(await below(), 'what stands under the photograph, after its failure').toEqual(before);
    // The room is kept and empty to a screen reader too (the reviewer's reply 27): the credit of the photograph that did not
    // load (the lead's, or the hero's line under its section) is computed hidden, and what is heard of its figure and that line
    // holds none of its words. A figure is named by its figcaption even when the caption is hidden, as a label is (Chromium's
    // tree and Playwright's alike), so a failed lead's credit is a plain block, not a figcaption, and aria-hidden. The pair's
    // photographs are below the screen, asked only when scrolled to, so they have not failed here: their own test is below.
    const credits = page.locator('figure.leadph .leadcap, section.fronthero + p.herocredit');
    expect(await credits.count(), 'the failed photograph has a credit to hide').toBeGreaterThan(0);
    for (const c of await credits.all()) expect(await c.evaluate((e) => getComputedStyle(e).visibility)).toBe('hidden');
    const hero = page.locator('section.fronthero + p.herocredit');
    const heard = (await fig.ariaSnapshot()) + ((await hero.count()) ? await hero.ariaSnapshot() : '');
    for (const w of ['credit read', 'Photograph:', 'via iNaturalist']) expect(heard, `the tree says "${w}"`).not.toContain(w);
    expect(await fig.evaluate((f) => [...f.querySelectorAll('figcaption')].some((c) => getComputedStyle(c).visibility !== 'hidden' && !c.classList.contains('heroname') && !(c.textContent ?? '').trim())), 'an empty caption shown').toBe(false);
    await ctx.close();
  });
}

test('r309e: with one of the pair\'s two photographs failed, the credit that remains reads whole and true (rule 4)', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, viewport: { width: 1280, height: 900 }, locale: 'en-GB', serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const png = png240();
  let refuse = '';
  await page.route((u) => u.hostname.startsWith('img.') || /inaturalist|wikimedia/.test(u.hostname), (r) => (r.request().url() === refuse ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ status: 200, contentType: 'image/png', body: png })));
  await page.goto('/'); await ready(page);
  const pair = page.locator('#front-ref .pairhead');
  await pair.scrollIntoViewIfNeeded();
  const srcs = await pair.locator('img').evaluateAll((is) => is.map((i) => (i as HTMLImageElement).currentSrc || (i as HTMLImageElement).src));
  expect(srcs.length, 'both of the pair have a photograph in the fixture').toBe(2);
  const credit = page.locator('#front-ref p.herocredit');
  const whole = (await credit.innerText()).replace(/\s+/g, ' ').trim();
  refuse = srcs[0];
  await page.goto('/'); await ready(page);
  await pair.scrollIntoViewIfNeeded();
  await expect(pair.locator('.pairnoph')).toHaveCount(1);
  const heard = await credit.ariaSnapshot();
  const seen = (await credit.innerText()).replace(/\s+/g, ' ').trim();
  test.info().annotations.push({ type: 'pair credit', description: `both: "${whole}" | one failed, seen: "${seen}" | heard: ${heard.replace(/\s+/g, ' ')}` });
  console.log(`pair credit, both: "${whole}"\none failed, seen: "${seen}"\none failed, heard: ${heard}`);
  // What is seen and heard is "Photographs:" and the one shown photograph's credit, whole: who, licence, via, a full stop.
  expect(seen).toMatch(/^Photographs: .+, via .+\.$/);
  expect(seen.split(', via ').length, 'one credit, not two').toBe(2);
  expect(whole, 'the remaining credit is the one drawn with both photographs').toContain(seen.replace(/^Photographs: /, ''));
  expect(heard).not.toMatch(/;|\.\s*\./);
  await ctx.close();
});
