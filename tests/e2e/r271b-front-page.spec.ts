/**
 * Round 271 (UX-5 part 3; board 26): the front page rebuilt. Proves, on the test corpus (its lead Copiapoa cinerea, since
 * Welwitschia's record there holds no climate; Astrophytum asterias's real page as a layout fixture):
 *
 * 1. On a desktop the hero card stands at the right of the pitch, the search and the index; the index's three rows link
 *    the three parts, which stand side by side from 1,100 px; "How it is made" beside Browse.
 * 2. On a phone the search box sits at about 330 px and the hero card's photograph begins on the first screen; no index. The eyebrow keeps two lines' room, so the headline does not move with the face.
 * 3. The hero card: the name and "Native to …" over the photograph, the year chart in the habitat's months with its
 *    caption saying so in the species page's words and naming the wild records, the six, the source line with the day
 *    read, "The whole page →", the credit. The months follow the reader's hemisphere as the species page's do.
 *    Its photograph is a wild one where the species has one (the owner's decision of 17 December).
 * 4. The reference: both counts, the range rule, "wild records" as the glossary's button; the pair's five rows, each
 *    species a link; "Compare these two →" opens Compare with both. A figure a page lacks (Astrophytum asterias's layout
 *    fixture holds no daily light) is said "not in its page's figures", never a number or a dash (rule 2), and its row
 *    keeps both cells side by side inside the card, at 390 and 1,280 px.
 * 5. My plants on a device with none: the example's own figures (12 plants, 4 spaces, the batch S2026-001, 40 sown and 23
 *    up), "See the example collection" and "Add your first plant".
 * 6. Every kind of page (the front page, a species page, a catalogue address, an about page, My plants, Growers,
 *    Compare, the glossary) ends with the licence line: "Open source under the GNU AGPL 3.0 · Source code", the licence's
 *    name linking its text and "Source code" the repository (the reviewer's reply 10, choice 2 and its addition: the AGPL
 *    asks that a site's users be offered its source).
 *
 * 7. A photograph that does not load (its host refused, as for a reader offline) is the placeholder that says so, with no
 *    credit under it, as on a species page: the hero card's, each of the pair's, and the catalogue address's lead (which
 *    had no fallback before this round either: the browser's broken-image icon).
 * 8. A photograph whose copy is missing (the host answers 404) is the placeholder too: the front page's wild picks ask
 *    their plain copies, and one not made must never leave an empty box.
 * 9. Under 370 px the line under the headline keeps three lines' room, so a face that sets it in two moves nothing: on the
 *    gate of 88d5f2d8, Chromium on Linux at 320 px set the fixture's line in three in its fallback face and in two in the
 *    web face (its third line is one word), and the page rose 26 px as the web face came. Here the line is set about 2%
 *    narrower, as that face set it. Before the hold the line took two lines, 51 px: measured in a probe on the PC (the
 *    first heading 647 -> 621, as on GitHub); this test was not run on the code before the hold.
 *
 * On 458bcff8 (round 270): every test FAILED (no index, hero card, parts, pair or preview; no page named the licence in
 * its footer).
 */
import { test, expect, type Page } from '@playwright/test';
import { servePhotos } from './r62w-shapes';

test.use({ locale: 'en-GB', serviceWorkers: 'block' });
// The photographs answered, as a reader's would be (the runner refuses outside hosts); r271b 7 refuses them itself, its
// route registered later and so heard first.
test.beforeEach(async ({ page }) => { await servePhotos(page); });
async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }
const box = async (p: Page, sel: string) => (await p.locator(sel).first().boundingBox())!;

test('r271b 1: on a desktop the hero card beside the pitch, the index\'s three rows, the parts side by side', async ({ page }) => {
  test.skip(page.viewportSize()!.width < 900, 'a desktop layout');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/'); await ready(page);
  const pitch = await box(page, 'section.frontpitch');
  const search = await box(page, '.stickyhead.frontidle .toolrow'); // the sticky head is display: contents; its row is the box
  const hero = await box(page, 'section.fronthero');
  expect(hero.x).toBeGreaterThanOrEqual(pitch.x + pitch.width);
  expect(hero.x).toBeGreaterThanOrEqual(search.x + search.width);
  expect(hero.y).toBeLessThan(search.y);
  const ix = page.locator('nav.frontindex a');
  await expect(ix).toHaveCount(3);
  expect(await ix.evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(['#front-ref', '#front-growers', '#front-plants']);
  await expect(ix.locator('.ixh')).toHaveText(['The reference', 'From growers', 'My plants']);
  const index = await box(page, 'nav.frontindex');
  expect(index.x + index.width).toBeLessThanOrEqual(hero.x);
  const tops = await Promise.all(['#front-ref', '#front-growers', '#front-plants'].map(async (s) => Math.round((await box(page, s)).y)));
  expect(new Set(tops).size).toBe(1);
  const how = await box(page, '#front-how');
  const browse = await box(page, 'section.browselate.front');
  expect(Math.round(how.y)).toBe(Math.round(browse.y));
  expect(browse.x).toBeGreaterThan(how.x + how.width);
  // Nothing of the page runs sideways.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('r271b 2: on a phone the search box at about 330 px and the hero\'s photograph on the first screen; no index @phone', async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 900, 'a phone layout');
  await page.goto('/'); await ready(page);
  await page.evaluate(() => document.fonts.ready);
  const field = await box(page, '.frontsearch');
  expect(field.y).toBeGreaterThan(250);
  expect(field.y).toBeLessThan(400);
  const ph = await box(page, '.fronthero .heroph img');
  expect(ph.y).toBeLessThan(page.viewportSize()!.height);
  await expect(page.locator('nav.frontindex')).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  // The eyebrow holds two lines' room whether it wraps or not, so the headline under it stays put in any face (in Linux's
  // fallback it wrapped and the headline moved 18.6 px as the web face arrived: r67h engines 4, r69p P4 in WebKit).
  const kick = await page.locator('.frontkick').evaluate((e) => ({ h: e.getBoundingClientRect().height, lh: parseFloat(getComputedStyle(e).lineHeight) }));
  expect(kick.h).toBeGreaterThanOrEqual(2 * kick.lh - 0.5);
});

test('r271b 3: the hero card, its chart in the habitat\'s months, and in the reader\'s once their hemisphere is the other', async ({ page }) => {
  await page.goto('/'); await ready(page);
  const hero = page.locator('section.fronthero');
  const slug = (await hero.locator('.herosrc a').getAttribute('href'))!;
  expect(slug).toMatch(/^\/species\/[a-z0-9-]+$/);
  await expect(hero.locator('.herosrc a')).toHaveText('The whole page →');
  await expect(hero.locator('.heroname h2')).not.toBeEmpty();
  await expect(hero.locator('.heroname p')).toHaveText(/^Native to \S/);
  // White over the photograph's dark foot, both lines (on round 271's first build the page's own h2 and p colours won).
  for (const sel of ['.heroname h2', '.heroname p']) await expect(hero.locator(sel), sel).toHaveCSS('color', 'rgb(255, 255, 255)');
  // The owner's decision of 17 December: the front page's photograph is a wild one where the species has one (the
  // fixture's lead has 14 wild of 20; its page and the catalogue address lead with a cultivated one, "In cultivation").
  const mark = page.locator('p.herocredit #lead-photo-mark');
  await expect(mark).toHaveCount(1);
  await expect(mark).not.toHaveText(/cultivation/i);
  // Copiapoa cinerea's months may shift (a habitat 10° and more from the equator, with a season): "your months", as its page says.
  await expect(hero.locator('.heroyear .sechead')).toHaveText('The year in your months');
  await expect(hero.locator('.heroyear .ywords')).toHaveText(/^Days and nights by month, with rain below, in your months\. From [\d,]+ wild records? in [\d,]+ grid cells?\.$/);
  await expect(hero.locator('#front-six dl.six .card')).toHaveCount(6);
  // Three sources by name, then the day read (on the test corpus the record names its fixtures' sources; live, "NASA
  // POWER · CHELSA · ETOPO 2022").
  await expect(hero.locator('.herosrc span')).toHaveText(/^[^·]+ · [^·]+ · [^·]+ · read \d{1,2} [A-Z][a-z]+ \d{4}$/);
  await expect(page.locator('section.fronthero + p.herocredit')).toHaveText(/^Photograph: /);
  // The lead here is Copiapoa cinerea, of the southern hemisphere. A reader not known is read as northern, as on its page,
  // so its months are shifted; a reader who has chosen the southern hemisphere (kept on the device, as the settings keep
  // it) reads the habitat's months unshifted, and the northern one shifted again.
  const nights = () => hero.locator('.heroyear path.nights').getAttribute('d');
  const north = await nights();
  for (const [h, same] of [['s', false], ['n', true]] as const) {
    await page.evaluate((v) => localStorage.setItem('cultifolio.hemisphere', v), h);
    await page.goto('/'); await ready(page);
    if (same) await expect.poll(nights, h).toBe(north);
    else await expect.poll(nights, h).not.toBe(north);
  }
});

test('r271b 4: the reference, its pair of five rows, and Compare with the pair loaded', async ({ page }) => {
  await page.goto('/'); await ready(page);
  const ref = page.locator('#front-ref');
  await expect(ref.locator('h2')).toHaveText('Where each plant grows wild');
  await expect(ref.locator('.partn')).toHaveText('1 · The reference');
  await expect(ref.locator('.partwhat')).toContainText("Only records inside a species' native range are used. Set two side by side.");
  await expect(ref.locator('.partwhat .term')).toHaveCount(1); // the glossary's "Wild record" (amendment 5)
  await expect(ref.locator('.partwhat .term')).toContainText('wild records');
  const sp = ref.locator('.pairhead a.pairsp');
  await expect(sp).toHaveCount(2);
  expect(await sp.evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(['/species/astrophytum-asterias', '/species/copiapoa-cinerea']);
  await expect(sp.locator('.pn')).toHaveText(['Astrophytum asterias', 'Copiapoa cinerea']);
  await expect(ref.locator('.pairt tbody th')).toHaveText(['Coldest night of a typical year', 'Coldest on record', 'Warmest month, daily high', 'Rain in a year', 'Light, low to high month']);
  // Four rows with both figures; the light row says what Astrophytum asterias's page lacks, in the six's own words.
  const rows = ref.locator('.pairt tbody tr');
  for (let i = 0; i < 4; i++) for (const td of await rows.nth(i).locator('td').all()) await expect(td).toHaveText(/^−?-?\d|^\d/);
  await expect(rows.nth(4).locator('td')).toHaveText(["not in its page's figures", /^\d+–\d+ DLI$/]);
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const card = (await ref.locator('.pairt').boundingBox())!;
    const [a, b] = await rows.nth(4).locator('td').evaluateAll((tds) => tds.map((t) => t.getBoundingClientRect().toJSON()));
    expect(Math.abs(a.top - b.top), `${width}: the two cells on one row`).toBeLessThan(1);
    expect(b.left - a.right, `${width}: side by side, a gap between`).toBeGreaterThanOrEqual(8);
    // The words wrap inside their own cell: none of them past its right edge (on round 271's first build the words ran on
    // into the other cell, "not in its page's figures30–65 DLI").
    expect(await rows.nth(4).locator('td').first().evaluate((td) => { const r = document.createRange(); r.selectNodeContents(td); return r.getBoundingClientRect().right - td.getBoundingClientRect().right; }), `${width}: the words inside their cell`).toBeLessThanOrEqual(0.5);
    expect(b.right, `${width}: inside the card`).toBeLessThanOrEqual(card.x + card.width + 1);
    expect(a.height, `${width}: the words in at most two lines`).toBeLessThan(60);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  // Round 309 (the reviewer's reply 15): the sources and the day each was read stand on their own line above the foot
  // (one where the two species agree), so the foot no longer says "with its source".
  await expect(ref.locator('.pairsrc').first()).toContainText(/read \d+ \w+ \d{4}/);
  await expect(ref.locator('.pairfoot span')).toHaveText('Each figure from its species page.');
  const go = ref.locator('#front-pair-compare');
  await expect(go).toHaveAttribute('href', '/compare?s=astrophytum-asterias,copiapoa-cinerea');
  await go.click();
  await expect(page).toHaveURL(/\/compare\?s=astrophytum-asterias,copiapoa-cinerea$/);
  await ready(page);
  await expect(page.locator('main')).toContainText('Astrophytum asterias');
  await expect(page.locator('main')).toContainText('Copiapoa cinerea');
});

test('r271b 5: My plants on a device with none shows the example\'s own figures and its two ways in', async ({ page }) => {
  await page.goto('/'); await ready(page);
  const mine = page.locator('#front-plants');
  await expect(mine.locator('h2')).toHaveText('A record of your own');
  await expect(mine.locator('.partwhat')).toHaveText('Plants, spaces, seed batches and a log, kept on your device unless you turn on sync. A plant\'s space, outdoors, in a greenhouse, on a windowsill or under lights, is shown beside its habitat. No account, no tracking, no analytics, no advertising.'); // the reviewer's reply 10, choice 1
  const pv = mine.locator('#front-preview');
  await expect(pv).toHaveAttribute('data-of', 'example');
  await expect(pv.locator('.pvn div')).toHaveText(['12plants', '4spaces', '1seed batch'].map((t) => new RegExp(`^${t.replace(/^(\d+)/, '$1\\s*')}$`)));
  await expect(pv.locator('.pvrows li')).toHaveCount(3);
  await expect(pv.locator('.pvrows li').last()).toContainText('S2026-001');
  await expect(pv.locator('.pvrows li').last()).toContainText('40 sown, 23 up');
  await expect(mine.locator('#try-sample-home')).toHaveText('See the example collection');
  await expect(mine.getByRole('link', { name: 'Add your first plant' })).toHaveAttribute('href', '/plants/new');
});

const PAGES = ['/', '/species/copiapoa-cinerea', '/genus/copiapoa', '/about', '/plants', '/growers', '/compare', '/glossary'];
test('r271b 6: every kind of page ends with the licence line, the licence and the source each a link', async ({ page }) => {
  // eight pages opened in turn: 30 s was too short for them on a shared PC (one timeout at the seventh, 16 December)
  test.setTimeout(90_000);
  for (const path of PAGES) {
    await page.goto(path); await ready(page);
    const line = page.locator('footer.credits p.licence');
    await expect(line, path).toHaveText('Open source under the GNU AGPL 3.0 · Source code');
    await expect(line.getByRole('link', { name: 'GNU AGPL 3.0' }), path).toHaveAttribute('href', 'https://github.com/zomethingje-eng/cultifolio/blob/main/LICENSE');
    await expect(line.getByRole('link', { name: 'Source code' }), path).toHaveAttribute('href', 'https://github.com/zomethingje-eng/cultifolio');
  }
});

test('r271b 7: a photograph that does not load is the placeholder saying so, with no credit under it @phone', async ({ page, browser, baseURL }) => {
  // The photographs' own boxes first, in a context of their own with the project's screen: WebKit keeps what one page drew,
  // and what failed, for the page's life, so the photographs drawn and refused cannot be read in one page (GitHub's gate,
  // 17 December: no placeholder in WebKit when the photographs had been drawn first, and no photograph after a refusal).
  const use = test.info().project.use;
  const ctx = await browser.newContext({ baseURL, locale: 'en-GB', serviceWorkers: 'block', viewport: use.viewport, deviceScaleFactor: use.deviceScaleFactor, isMobile: use.isMobile, hasTouch: use.hasTouch, userAgent: use.userAgent });
  const drawn = await ctx.newPage();
  await servePhotos(drawn);
  await drawn.goto('/'); await ready(drawn);
  const heroImg = (await drawn.locator('section.fronthero .heroph img').boundingBox())!;
  await drawn.goto('/?by=genus'); await ready(drawn);
  const leadImg = (await drawn.locator('section.lead .leadph img').boundingBox())!;
  await ctx.close();
  await page.route(/^https:\/\/(img\.cultifolio\.com|inaturalist-open-data\.s3\.amazonaws\.com|static\.inaturalist\.org|upload\.wikimedia\.org)\//, (r) => r.abort('connectionrefused'));
  await page.goto('/'); await ready(page);
  const hero = page.locator('section.fronthero');
  await expect(hero.locator('.heroph .phfail')).toContainText('photograph did not load');
  await expect(hero.locator('.heroph img')).toHaveCount(0);
  await expect(hero.locator('.heroname h2')).not.toBeEmpty(); // the name still over it
  // Round 309 (r309e): a credit under a photograph that did not load is hidden, keeping its room, so a failure heard after
  // the first paint moves nothing under it; it was removed, and the next section rose 43 px.
  await expect(page.locator('section.fronthero + p.herocredit')).toBeHidden();
  const box = (await hero.locator('.heroph .phfail').boundingBox())!;
  expect(Math.abs(box.height - heroImg.height)).toBeLessThanOrEqual(0.5); // the photograph's own box, so nothing under it moves
  expect(Math.abs(box.width - heroImg.width)).toBeLessThanOrEqual(0.5);
  const pair = page.locator('#front-ref .pairhead');
  await pair.scrollIntoViewIfNeeded(); // the pair's photographs are lazy: asked for once near the screen
  await expect(pair.locator('.pairnoph')).toHaveCount(2);
  for (const ph of await pair.locator('.pairnoph').all()) await expect(ph).toContainText('photograph did not load');
  await expect(page.locator('#front-ref p.herocredit')).toBeHidden();
  await page.goto('/?by=genus'); await ready(page);
  const lead = page.locator('section.lead .leadph');
  await expect(lead.locator('.phfail')).toContainText('photograph did not load');
  await expect(lead.locator('img')).toHaveCount(0);
  await expect(lead.locator('.leadcap')).toBeHidden(); // round 309: a failed lead's credit is kept hidden, a plain block, not a figcaption
  const lb = (await lead.locator('.phfail').boundingBox())!;
  expect(Math.abs(lb.height - leadImg.height)).toBeLessThanOrEqual(0.5);
  expect(Math.abs(lb.width - leadImg.width)).toBeLessThanOrEqual(0.5);
});

test('r271b 8: a front-page photograph whose copy is missing (its host answers 404) is the placeholder, never an empty box @phone', async ({ page }) => {
  // The front page's wild picks ask their plain copies (`frontPhotoOf`); a copy not made answers 404 from the copies' host.
  await page.route(/^https:\/\/(img\.cultifolio\.com|inaturalist-open-data\.s3\.amazonaws\.com|static\.inaturalist\.org|upload\.wikimedia\.org)\//, (r) => r.fulfill({ status: 404, contentType: 'text/html', body: '<!doctype html><title>Not found</title>' }));
  await page.goto('/'); await ready(page);
  await expect(page.locator('section.fronthero .heroph .phfail')).toContainText('photograph did not load');
  const pair = page.locator('#front-ref .pairhead');
  await pair.scrollIntoViewIfNeeded();
  await expect(pair.locator('.pairnoph')).toHaveCount(2);
  for (const ph of await pair.locator('.pairnoph').all()) await expect(ph).toContainText('photograph did not load');
  await expect(page.locator('#front-ref .pairhead img, section.fronthero .heroph img')).toHaveCount(0);
});

test.describe('at 320 px', () => {
  test.use({ viewport: { width: 320, height: 844 } });
  test('r271b 9: the line under the headline keeps three lines\' room where a face sets it in two', async ({ page }) => {
    await page.goto('/'); await ready(page);
    const what = page.locator('p.frontwhat');
    await what.evaluate((e) => { (e as HTMLElement).style.wordSpacing = '-0.08em'; });
    const lines = await what.evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; });
    expect(lines, 'the line set in two, as Linux\'s web face sets it').toBe(2);
    const { h, lh } = await what.evaluate((e) => ({ h: e.getBoundingClientRect().height, lh: parseFloat(getComputedStyle(e).lineHeight) }));
    expect(h).toBeGreaterThanOrEqual(3 * lh - 0.5);
  });
});
