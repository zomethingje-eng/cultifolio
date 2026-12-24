/**
 * Round 269 (UX-5 4.2; the retry-pass of r67v V1, reports\2026-12-15-retry-passes.md section 3): on a phone the species
 * page's trail is one line whatever lands in it, so nothing under it moves when the collection opens.
 *
 * Inside the example (which grows Copiapoa cinerea) at 390 px, the browser's database is held 1.5 s past its opening, as
 * r220 holds it, so the page is drawn with the collection not yet open and the "You grow" chip lands in the trail after.
 * Every frame from the first records where the trail, the head's "Add another" and the compare row are: none may move
 * within the article (a move of the whole article, from the bars above it, is read apart), and the trail stays one line high.
 *
 * r269b 3 (round 269c; the gate's r269b 1 of 17 December, ".spcrumb 492 -> 440" on GitHub's WebKit): the example's bar
 * is drawn by the server before the own-collection note is read, and the note, read on mount, took "Add your first plant"
 * away (a note of '?', the collection not settled as the example opened) or put "Your own collection is kept apart" in
 * (a note of '1'), so the bar changed height under the drawn page and the article moved with it: 52 px where the two
 * buttons took two rows (390 px in Linux's fallback face; 320 px here). With each note, at 320 px, the article does not
 * move from the first frame. On af48425b this FAILED for '?' and '1'.
 *
 * r269b 2 (UX-5 4.1, points 1 and 4): the identity line under the names and the trust line under the six are in the HTML
 * sent without script, and the same once the page has started.
 *
 * On da54ee79 (before round 269): the chip wrapped the trail to two lines and moved "Add another" and everything under it
 * 34 px down, about 0.6 s after the page; this FAILED (`.top .acts .btn.pri` moved). Neither
 * line existed; r269b 2 FAILED.
 *
 * Round 359: the compare row these positions watched is now "Set it beside where you grow" (`#set-beside`), in its place.
 */
import { test, expect, type Page } from '@playwright/test';
import { positionsFromStart, positionMoves } from './helpers/positions';
import { allowWrites, seedWait, SEED_REQUESTS, WEBKIT_MS_PER_REQUEST } from './helpers/pace';

test.use({ serviceWorkers: 'block', viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });

/** The photographs load (a 4 × 3 PNG): offline, the lead photograph failed and its credit moved into the box, 24 px up, a late
 *  source of its own this test does not measure (D15: every late source held). */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAIAAAA7ljmRAAAAEElEQVR4nGNoWJAARww4OQBgthIBDttNdgAAAABJRU5ErkJggg==', 'base64');
const photosLoad = (page: Page) => page.route(/^https:\/\/(img\.cultifolio\.com|inaturalist-open-data\.s3\.amazonaws\.com|static\.inaturalist\.org|upload\.wikimedia\.org)\//, (r) => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
const quiet = () => { try { sessionStorage.setItem('cultifolio.backupNudgeHidden', '1'); } catch { /* fine */ } };
async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached', timeout: 60_000 }); }

test('r269b 1: the trail holds one line and nothing under it moves when the collection opens (390 px, the example)', async ({ page, context }) => {
  test.setTimeout(120_000);
  allowWrites(2 * SEED_REQUESTS * WEBKIT_MS_PER_REQUEST);
  await context.addInitScript(quiet);
  await photosLoad(page);
  // Into the example from the empty My plants page, its twelve plants set out (as r67v's intoExample).
  await page.goto('/plants'); await ready(page);
  await page.click('#try-sample');
  await expect(page.locator('html[data-demo]')).toBeAttached({ timeout: 20_000 });
  await expect(page.locator('.rows > *')).toHaveCount(12, { timeout: seedWait() });
  // From here on, every page's database opening is answered 1.5 s late (r220's hold), and positions are read every frame.
  await context.addInitScript(() => {
    const open = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (this: IDBFactory, ...a: [string, number?]) {
      const req = open.apply(this, a);
      let held = true;
      req.addEventListener('success', (e) => {
        if (!held) return;
        e.stopImmediatePropagation();
        setTimeout(() => { held = false; req.dispatchEvent(new Event('success')); }, 1500);
      });
      return req;
    };
  });
  // Round 379: on a phone the Add drawn is the one under the six; the recorder reads the one a reader can see.
  const SELS = ['article.species', '.spcrumb', ':is(#top-add, .lead .acts) .btn.pri', '#set-beside', '#s-summary'];
  await positionsFromStart(page, SELS);
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const trailH = await page.locator('.spcrumb').evaluate((e) => Math.round(e.getBoundingClientRect().height));
  // The chip lands once the collection opens: the hold is over, and the button's words say the reader grows it.
  await expect(page.locator('#you-grow')).toBeVisible({ timeout: seedWait() });
  await expect(page.locator('#top-add .btn.pri, .lead .acts .btn.pri').filter({ visible: true })).toHaveText(/Add another/);
  const { moves, frames } = await positionMoves(page);
  expect(frames, 'frames recorded').toBeGreaterThan(5);
  // Each move is read against the article's own in the same frame: what stands above the article (the site's bar, the
  // example's bar) is not the trail's. On f0f27277 GitHub's WebKit (Linux) moved the whole article 52 px up in the first
  // frames, twice, the trail with it (".spcrumb 492 -> 440"); not seen on the PC. A found issue of its own (the record).
  const art = moves.filter((m) => m.sel === 'article.species');
  if (art.length) test.info().annotations.push({ type: 'article moved', description: art.map((m) => `${m.from.top} -> ${m.to.top} at ${m.at} ms`).join('; ') });
  const own = moves.filter((m) => m.sel !== 'article.species' && !art.some((a) => a.at === m.at && a.to.top - a.from.top === m.to.top - m.from.top && a.to.left - a.from.left === m.to.left - m.from.left));
  expect(own.map((m) => `${m.sel} ${m.from.top} -> ${m.to.top}`)).toEqual([]);
  // One line, before and after the chip.
  expect(await page.locator('.spcrumb').evaluate((e) => Math.round(e.getBoundingClientRect().height))).toBe(trailH);
  expect(await page.locator('.spcrumb').evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
});

// 320 px wide by the project's own means, not page.setViewportSize: in Firefox, in this file's context (isMobile and
// hasTouch asked above), that call never answered (the test's whole 120 s, on the PC and on GitHub's runner alike, every
// note; the train's gate of 17 December on 4914671a). A describe's own `use` makes the context at that size.
test.describe('r269b 3', () => {
test.use({ viewport: { width: 320, height: 664 } });
for (const note of ['?', '1', '0'] as const) {
  test(`r269b 3: the example's bar holds its height from the first frame, the own-collection note '${note}' (320 px)`, async ({ page, context }) => {
    test.setTimeout(120_000);
    allowWrites(2 * SEED_REQUESTS * WEBKIT_MS_PER_REQUEST);
    await context.addInitScript(quiet);
    await photosLoad(page);
    await page.goto('/plants'); await ready(page);
    await page.click('#try-sample');
    await expect(page.locator('html[data-demo]')).toBeAttached({ timeout: 20_000 });
    await expect(page.locator('.rows > *')).toHaveCount(12, { timeout: seedWait() });
    // The note as opening the example left it: '?' when the collection had not settled, '1' a grower's own, '0' none.
    await context.addInitScript((n) => { try { sessionStorage.setItem('cultifolio.demo.own', n); } catch { /* fine */ } }, note);
    await positionsFromStart(page, ['article.species', '#demobar']);
    await page.goto('/species/copiapoa-cinerea'); await ready(page);
    // Past the bar's mount: it then drops what the note does not keep (the button for '?' and '1', the sentence for '0').
    await expect(page.locator('#demo-add')).toHaveCount(note === '0' ? 1 : 0);
    await expect(page.locator('#demobar .demoown')).toHaveCount(note === '1' ? 1 : 0);
    const words = (await page.locator('#demobar').innerText()).replace(/\s+/g, ' ');
    expect(words.includes('Your own collection is kept apart')).toBe(note === '1');
    const { moves, frames } = await positionMoves(page);
    expect(frames, 'frames recorded').toBeGreaterThan(5);
    expect(moves.map((m) => `${m.sel} ${m.from.top} -> ${m.to.top} at ${m.at} ms`)).toEqual([]);
  });
}
});

test('r269b 2: the identity and trust lines are in the HTML without script, and the same once the page has started', async ({ page }) => {
  const ID = 'A “succulent subshrub”, in Kew’s words · native to Chile North';
  // Round 358: the records and the years are said over the figures; under them, what is not measured.
  const TRUST = /^Fog, dew and shade are not measured\./, KNOW = /How we know\. 352 wild records, inside Kew's native range\. Cold from 39 years of nights at one place\./;
  const html = await (await page.request.get('/species/copiapoa-cinerea')).text();
  expect(html).toContain('<p class="ident" id="identity-line">A “succulent subshrub”, in Kew’s words<span class="isep"> · </span>native to Chile North</p>');
  expect(html).toContain('352 wild records, inside Kew');
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await expect(page.locator('#identity-line')).toHaveText(ID);
  await expect(page.locator('section.hline .hrec')).toHaveText(TRUST);
  await expect(page.locator('#how-we-know')).toContainText(KNOW);
});
