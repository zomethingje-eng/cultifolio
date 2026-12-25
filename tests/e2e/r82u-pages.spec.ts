/**
 * Round eighty-two (U): the pages' fixes from the two independent reviews of 2026-10-23.
 *
 *  1. (review 1's 10) Why GBIF's records were not asked is said once a page, under the name card; the sections refer to it.
 *  2. (23) No Papers section and no Papers tab while papers are not asked; the record of sources says it.
 *  3. (11) The "Without climate" chip and its count say "not checked" apart from "none".
 *  4. (12) The close-up map names the page's regions, has a scale bar and a light graticule.
 *  5. (13) The lead photograph is the cultivated set's first where there is one.
 *  6. (19) The section row marks the section a tab or an address scrolled to, not the one before it.
 *  7. (20, review 2's 5) Compare gives the regions' "+N" and labels its two rain totals.
 *  8. (21, 22) The world map's caption is worded by what the page holds; the regions are said to be Kew's units.
 *  9. (24) Running text on a desktop is 15 px.
 * 10. (review 2's 6 and 7) The phone's first screen says in one sentence what the app is; the example's button is 44 px.
 * 11. (review 2's 3) "Popular genera".
 * 12. (40, the owner's decision) A climate from few records is marked on its figures and in its climate section.
 * 13. (review 2's 1, review 1's 26) A photograph whose source names no author says "author not stated".
 * 14. (review 2's lead) Compare's photographs failing after the columns are drawn again throw no TypeError.
 * 15. Every page changed, at 320, 375 and 430 px, is no wider than the screen.
 *
 * Fields the fixture's dossiers lack are put into a page's data on a client-side visit (`__data.json`), as r73p does.
 * The worker is blocked, photographs are answered or refused here, and no step leans on Chromium's timing, so each holds
 * in WebKit and Firefox.
 *
 * On r82base: 1 FAILED (the sentence five times, no #records-unchecked); 2 FAILED (the section and its tab); 3 FAILED
 * ("Without climate, 3"); 4 FAILED (no names, scale or lines); 5 FAILED (grower80, wild, led); 6 FAILED ("Cultivation"
 * marked at #s-climate); 7 FAILED (no "+9", no rain note); 8 FAILED ("Native range as published by WCVP" over no range;
 * no note); 9 FAILED (13.5 px); 10 FAILED (the button 20 px, no such sentence); 11 FAILED ("Most grown"); 12 FAILED (no
 * mark); 13 FAILED ("no rights reserved"); 14 FAILED ("TypeError: n is not a function" in Chromium's run).
 */
import { test, expect, type Page, type Route } from '@playwright/test';
import { goneQuiet, framesSettled } from './helpers/settled';
import * as devalue from 'devalue';
import { ready } from './helpers/smoke';
import { allOpen } from './helpers/folds';

// Round 265: this file reads the long species page; on a phone every section starts open (helpers/folds.ts).
test.beforeEach(async ({ context }) => allOpen(context));

test.use({ serviceWorkers: 'block' });
test.afterEach(async ({ page }) => { await page.unrouteAll({ behavior: 'ignoreErrors' }); });

const WHY = "GBIF's backbone holds no one accepted species of this name";
/** A 4 × 3 PNG, so a photograph routed here loads, landscape. */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAIAAAA7ljmRAAAAEElEQVR4nGNoWJAARww4OQBgthIBDttNdgAAAABJRU5ErkJggg==', 'base64');
const photosLoad = (page: Page) => page.route(/^https:\/\/(img\.cultifolio\.com|inaturalist-open-data\.s3\.amazonaws\.com|static\.inaturalist\.org|upload\.wikimedia\.org|api\.gbif\.org)\//, (r: Route) => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
const noThirdParty = (page: Page) => page.route(/^https:\/\/(?!127\.0\.0\.1)/, (r: Route) => r.abort());

/** A page's data changed on its way in, for a client-side visit (the r73p pattern; every streamed line kept). */
async function rewrite(page: Page, path: RegExp, change: (d: Record<string, unknown>) => void) {
  await page.route(path, async (route: Route) => {
    const res = await route.fetch();
    const [first, ...rest] = (await res.text()).split('\n');
    const j = JSON.parse(first) as { nodes?: Array<{ type: string; data?: unknown[] } | null> };
    for (const n of j.nodes ?? []) {
      if (!n || n.type !== 'data' || !n.data) continue;
      const d = devalue.unflatten(n.data as never) as Record<string, unknown>;
      change(d);
      n.data = JSON.parse(devalue.stringify(d));
    }
    const headers = Object.fromEntries(Object.entries(res.headers()).filter(([k]) => !/^(content-length|transfer-encoding|content-encoding)$/i.test(k)));
    await route.fulfill({ status: res.status(), headers, body: [JSON.stringify(j), ...rest].join('\n') });
  });
}
type Dossier = { climate: Record<string, unknown>; distribution: Record<string, unknown>; upstream: Record<string, unknown>; photos: unknown[] };
/** Copiapoa humilis by a client-side visit from Copiapoa cinerea's related tile, its data changed by `change`. */
async function humilis(page: Page, change: (d: Dossier) => void) {
  await rewrite(page, /\/species\/copiapoa-humilis\/__data\.json/, (x) => { if (x.d) change(x.d as Dossier); });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await page.locator('a.reltile[href="/species/copiapoa-humilis"]').first().click();
  await expect(page).toHaveURL(/\/species\/copiapoa-humilis$/);
  await expect(page.locator('h1.sci')).toContainText('Copiapoa humilis');
}

test('r82u 1: why GBIF\'s records were not asked is said once, under the name, and the sections refer to it @phone', async ({ page }) => {
  await noThirdParty(page);
  await page.goto('/species/hesperocyparis-lusitanica'); await ready(page);
  const note = page.locator('#records-unchecked');
  await expect(note).toContainText(`GBIF's records not asked.`);
  await expect(note.locator('details.why')).toContainText(WHY); // round eighty-four (P7): behind "Why"
  // Under the name card, before the section row.
  expect(await note.evaluate((n) => !!(document.querySelector('.top')!.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING) && !!(n.compareDocumentPosition(document.querySelector('nav.tabs')!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  // Once in the page a reader reads (the record of sources, which lists each source's row, aside).
  const times = await page.evaluate((why) => { const a = document.querySelector('article.species')!.cloneNode(true) as HTMLElement; a.querySelectorAll('details.prov, .prov').forEach((x) => x.remove()); return a.textContent!.split(why).length - 1; }, WHY);
  expect(times).toBe(1);
  // Each place made from the records points to it, and does not say "not checked" again (round eighty-four; A10).
  await expect(page.locator('#no-gbif-climate')).toContainText('No habitat climate');
  await expect(page.locator('.note-slot .none')).toContainText('No sheet');
  await expect(page.locator('#near-not-checked')).toContainText('Not compared');
  await expect(page.locator('#records-caption')).toContainText('No records drawn');
  expect(await page.locator('article a[href="#records-unchecked"]').count()).toBeGreaterThanOrEqual(3);
});

test('r82u 2: no Papers section or tab while papers are not asked, and the record of sources says why @phone', async ({ page }) => {
  await page.goto('/species/copiapoa-humilis'); await ready(page);
  await expect(page.locator('#s-research')).toHaveCount(0);
  await expect(page.locator('a[href="#s-research"]')).toHaveCount(0);
  await page.locator('details.prov summary').click();
  const row = page.locator('details.prov .row', { hasText: 'OpenAlex papers' });
  await expect(row).toContainText('not asked');
  await expect(row).toContainText('the reference does not ask OpenAlex for papers'); // round eighty-five (A9f): no fill promised
  // A page that lists papers keeps the section and its tab (guard).
  await page.goto('/species/welwitschia-mirabilis'); await ready(page);
  await expect(page.locator('#s-research')).toHaveText('Papers naming this species');
  // Round 270: the row of tabs under 900 px, the index of sections from 900 px; one link to it in each.
  await expect(page.locator('nav.tabs a[href="#s-research"]')).toHaveCount(1);
  await expect(page.locator('nav.sindex a[href="#s-research"]')).toHaveCount(1);
});

// The merge, round eighty-five (review-s S9, A's need): the page without a GBIF key is "not asked", the refused one "not checked".
test('r82u 3: the climate chip says none apart from not asked and not checked, under every chip @phone', async ({ page }) => {
  await noThirdParty(page);
  for (const q of ['/?by=genus', '/?chip=climate', '/?chip=noclimate']) { // round 102: the catalogue's address for "all"; the bare `/` is the front page
    await page.goto(q); await ready(page);
    const chip = page.locator('.chiprow a[href*="chip=noclimate"]');
    await expect(chip).toHaveText(/^No climate,?\s*0,\s*1 not asked, 1 not checked, 1 pending$/); // base: "Without climate, 3"; round 84: "2 not checked"; round 86 (S15): the pending on the chip
    await expect(chip).toHaveAttribute('title', /0 with no habitat climate derived; besides them, 1 not asked, 1 not checked/);
  }
  await expect(page.locator('.seccount:visible').last()).toContainText('3 species without habitat climate: 0 with none derived, 1 not asked, 1 not checked, 1 pending');
});

test('r82u 4: the close-up map names the page\'s region, with a scale bar and a graticule @phone', async ({ page }) => {
  await noThirdParty(page);
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const box = page.locator('.maprow .mapbox').nth(0); // round 159: the records' map leads the section
  const label = box.locator('.mwords .mlab', { hasText: 'Chile North' });
  await expect(label).toBeVisible();
  await expect(box.locator('.mwords .mscale')).toHaveText(/^[\d,]+\skm$/);
  expect(await box.locator('svg.map-region line.grat').count()).toBeGreaterThan(1);
  await expect(box.locator('svg.map-region line.scale')).toHaveCount(1);
  // Inside the map, and the page's own size of type.
  const m = await box.locator('svg.map-region').boundingBox(), l = await label.boundingBox();
  expect(l!.x).toBeGreaterThanOrEqual(m!.x - 1); expect(l!.x + l!.width).toBeLessThanOrEqual(m!.x + m!.width + 1);
  expect(l!.y).toBeGreaterThanOrEqual(m!.y - 1); expect(l!.y + l!.height).toBeLessThanOrEqual(m!.y + m!.height + 1);
  expect(parseFloat(await label.evaluate((e) => getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(11);
});

test('r82u 5: the lead photograph is the cultivated set\'s first @phone', async ({ page }) => {
  await photosLoad(page);
  await page.goto('/species/hesperocyparis-lusitanica'); await ready(page);
  const by = page.locator('.hero.photo .cred .by');
  await expect(by).toContainText('grower82'); // base: grower80, the first, wild
  await expect(by).toContainText('in cultivation');
});

test('r82u 6: the section row marks the section an address or a tab scrolled to @phone', async ({ page }) => {
  // Round 270 (UX-5 4.3): from 900 px the index of sections replaces the row (r270b); the row is read at 800 px.
  if ((page.viewportSize()?.width ?? 1280) >= 900) await page.setViewportSize({ width: 800, height: 900 });
  await noThirdParty(page);
  await page.goto('/species/copiapoa-cinerea#s-climate'); await ready(page);
  await expect(page.locator('nav.tabs a.on')).toHaveText('The year'); // base: Cultivation; round 157: the section is "The year at the habitat"
  await page.locator('nav.tabs a', { hasText: 'Where it grows' }).click(); // "Habitat" until round 106
  await page.waitForTimeout(1500); // the app's own timer: past the 1.2 s the tapped tab is held marked, which nothing on the page shows the end of
  await page.evaluate(() => window.scrollBy(0, 1));
  await expect(page.locator('nav.tabs a.on')).toHaveText('Where it grows'); // base: Climate
});

// Round 407. On 4fa14650 FAILED at every width and in every engine ("How cold"), as once in GitHub's Firefox: the page
// landed under a top bar taller than it was a moment later, and the heading then stood below the line it is counted at.
test('r82u 6b: a section landed on stays marked though the top bar was taller as the page landed @phone', async ({ page }) => {
  if ((page.viewportSize()?.width ?? 1280) >= 900) await page.setViewportSize({ width: 800, height: 900 });
  await noThirdParty(page);
  await page.goto('/species/copiapoa-cinerea#s-climate'); await ready(page);
  const on = page.locator('nav.tabs a.on'), top = () => page.locator('#s-climate').evaluate((h) => h.getBoundingClientRect().top);
  const bar = () => page.evaluate(() => parseFloat(document.documentElement.style.getPropertyValue('--bar-h')));
  await expect.poll(bar).toBeGreaterThan(40);
  const own = await bar();
  await page.evaluate(() => { document.getElementById('topbar')!.style.minHeight = '110px'; });
  await expect.poll(bar).toBe(110);
  await page.evaluate(() => document.querySelector('#s-climate')!.scrollIntoView({ behavior: 'instant', block: 'start' })); // as the browser does at load
  await page.evaluate(() => { document.getElementById('topbar')!.style.minHeight = ''; });
  await expect.poll(bar).toBe(own);
  expect(await top()).toBeGreaterThan(own + 100); // below the line, which is where it failed
  await page.evaluate(() => window.scrollBy(0, 1));
  await framesSettled(page);
  await expect(on).toHaveText('The year');
  await page.evaluate(() => window.scrollBy({ top: -innerHeight, behavior: 'instant' })); // scrolled away, the mark is the reader's place again
  await expect(on).not.toHaveText('The year');
});

test('r82u 7: compare gives the regions\' "+N" and says what each rain total is @phone', async ({ page }) => {
  await noThirdParty(page);
  await page.goto('/compare?s=copiapoa-cinerea,hesperocyparis-lusitanica'); await ready(page);
  await expect(page.locator('.head .fam').nth(1)).toHaveText('Cupressaceae · Mexico Central, Mexico Northeast +9');
  // Two columns whose dossiers carry the cells' median: the fixture's do not, so it is put in their data on the way in.
  await rewrite(page, /\/compare\/__data\.json/, (x) => {
    for (const d of (x.items as Dossier[]) ?? []) {
      const months = d.climate.months as Array<{ precipMm: number }>;
      const sum = months.reduce((a, m) => a + m.precipMm, 0);
      d.climate.annualRain = { p10: sum - 30, p50: sum - 20, p90: sum + 40 };
    }
  });
  await page.goto('/compare?s=copiapoa-cinerea'); await ready(page);
  await page.locator('#cmp-q').fill('humilis');
  await page.locator('.found a', { hasText: 'Copiapoa humilis' }).click();
  await expect(page).toHaveURL(/s=copiapoa-cinerea,copiapoa-humilis/);
  // Round 371 (the reviewer's reply 81): the rule's own total is in the row's working, once a species, and no older row says a total.
  const work = page.locator('.row', { hasText: 'Rain in an average year' }).first().locator('.work p');
  await expect(work).toHaveCount(2);
  for (const w of await work.all()) await expect(w).toContainText(/The rain rule uses \d+\smm, the twelve monthly medians added up; the two need not agree\.$/);
  await expect(page.locator('.row', { hasText: 'Rain in an average year' }).first().locator('.work')).toContainText("the median of the range's cells' own yearly totals");
});

test('r82u 8: the world map\'s caption says a page has no range, and the regions are said to be Kew\'s units @phone', async ({ page }) => {
  await noThirdParty(page);
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await expect(page.locator('#range-caption')).toContainText('Native range as published by WCVP'); // guard
  await expect(page.locator('#units-note')).toContainText('regions are the level-3 units of the World Geographical Scheme for Recording Plant Distributions');
  await expect(page.locator('#units-note a')).toHaveAttribute('href', '/about/how#regions');
  await humilis(page, (d) => { Object.assign(d.distribution, { native: [], introduced: [], boxes: [], source: 'not available', verified: false }); d.upstream['wcvp.distribution'] = { status: 'none', at: '2026-10-21T00:00:00Z' }; });
  await expect(page.locator('#range-caption')).toHaveText(/^No native range: WCVP publishes no distribution for this name/); // base: "Native range as published by WCVP"
  await expect(page.locator('#units-note')).toHaveCount(0);
});

test('r82u 9: running text on a desktop is 15 px; a phone keeps its own', async ({ page }) => {
  await noThirdParty(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const px = (sel: string) => page.locator(sel).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  for (const sel of ['.factgrid > div', 'p.small', '#year-lines p']) expect(await px(sel), sel).toBeGreaterThanOrEqual(15); // round 156: the name card's meta line left it // round 106: the year's lines under the chart, the glance cards' lines until then
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await px('.factgrid > div')).toBeCloseTo(15, 1); // round 154: secondary text is 15 px at every width
});

test('r82u 10: the first screen leads with a figure, the next sentence says what the app is, and the example\'s button is 44 px tall @phone', async ({ page }) => {
  await noThirdParty(page);
  await page.goto('/?by=genus'); await ready(page); // round 102: the catalogue's address; the bare `/` is the front page
  const vh = page.viewportSize()!.height;
  // On a phone the welcome's first sentence says both halves; on a desktop the pitch above it says the reference, as before.
  // Round eighty-seven (plan D1, DESIGN-87): the first screen is the lead, one figure from the reference and where it came
  // from; the sentence that says what the site is follows it, the plain facts, at every width. The welcome's own first
  // sentence still says both halves on a phone, and its example button is under the strip and Browse, a finger's height.
  const lead = page.locator('section.lead h1');
  await expect(lead).toBeVisible();
  expect((await lead.boundingBox())!.y + (await lead.boundingBox())!.height).toBeLessThanOrEqual(vh);
  await expect(page.locator('.factsline p')).toHaveText(/^\d[\d,]* plant species, named as Kew's World Checklist names them, with wild records from GBIF and iNaturalist, and for \d[\d,]* of them the climate where they grow\. Free, with no account, no adverts and no tracking\. Your own plants stay on your device unless you turn on sync, which is encrypted before it leaves\.$/);
  // And where it stands (round eighty-seven, the review of stage 1, S7): on a phone the sentence that says what the site
  // is comes directly under the figure, on the first screen, over the photograph; on a desktop the facts line follows the
  // lead directly. The text alone was asserted, and on the owner's phone the first screen held the figure and its photograph.
  const box = async (sel: string) => (await page.locator(sel).boundingBox())!;
  const h1 = await box('section.lead h1');
  if (page.viewportSize()!.width <= 640) {
    const what = await box('section.lead .leadwhat');
    await expect(page.locator('section.lead .leadwhat')).toHaveText(/^\d[\d,]* plant species, named as Kew names them, with their wild records and, for \d[\d,]*, the climate where they grow\. Free, with no account and no tracking\.$/);
    expect(what.y).toBeGreaterThanOrEqual(h1.y + h1.height - 0.5);
    expect(what.y - (h1.y + h1.height)).toBeLessThan(24);
    expect(what.y + what.height).toBeLessThanOrEqual((await box('section.lead .leadph')).y + 0.5);
    expect(what.y + what.height).toBeLessThanOrEqual(vh);
  } else {
    const lead = await box('section.lead');
    const facts = await box('section.factsline');
    expect(Math.abs(facts.y - (lead.y + lead.height))).toBeLessThanOrEqual(1);
    await expect(page.locator('section.lead .leadwhat')).toBeHidden();
  }
  if (page.viewportSize()!.width <= 640) await expect(page.locator('#welcome .wlead b')).toHaveText(/^A reference to \d+ species, every figure sourced, and a record of your own plants, kept on this device\.$/);
  await page.locator('#try-sample-home').scrollIntoViewIfNeeded();
  const b = await page.locator('#try-sample-home').boundingBox();
  // 44 px under a finger or in a narrow window; a desktop mouse's target (the theme's 36 px) elsewhere. Base: 19.6 everywhere.
  const finger = page.viewportSize()!.width <= 700 || (await page.evaluate(() => matchMedia('(pointer: coarse)').matches));
  expect(b!.height).toBeGreaterThanOrEqual(finger ? 43.5 : 35.5);
  expect(b!.y + b!.height).toBeLessThanOrEqual(vh);
});

test('r82u 11: the chip is "Popular genera" @phone', async ({ page }) => {
  await noThirdParty(page);
  await page.goto('/?by=genus'); await ready(page); // round 102: the catalogue's address; the bare `/` is the front page
  await expect(page.locator('.chiprow a[href*="chip=grown"]')).toHaveText('Popular genera, 1');
  await expect(page.locator('main')).not.toContainText('Most grown');
});

test('r82u 12: a climate from few records is marked on its figures and in its climate section, its figures kept @phone', async ({ page }) => {
  await noThirdParty(page);
  await humilis(page, (d) => { d.climate.records = 4; d.climate.cells = 4; });
  // Round eighty-four (P9): the counts in the mark's own words, and the mark a link to the notice, not a hover title.
  // Round 106: the mark is "Habitat in short"'s (#few-records-line); the glance cards' mark and line went with them.
  await expect(page.locator('#few-records-line')).toHaveText('4 wild records'); // round 269: the trust line's count is the link (round 256 to 268: "from 4 records")
  await expect(page.locator('#few-records-line')).toHaveAttribute('href', '#few-records');
  await expect(page.locator('#few-records')).toHaveText('From few records: this habitat climate is read from 4 records in 4 grid cells; a page says so under 12 records or 5 cells, and shows the figures as read, with no zone. The rule.'); // round eighty-six (P11): its rule linked
  await expect(page.locator('#few-records a.help')).toHaveAttribute('href', '/about/how#few');
  await expect(page.locator('section.hline dl > div')).toHaveCount(6); // the six answers are all there (round 114)
  // A page of many records carries no mark (guard).
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await expect(page.locator('#few-records-line, #few-records')).toHaveCount(0);
});

test('r82u 13: a photograph whose source names no author says "author not stated" @phone', async ({ page }) => {
  await photosLoad(page);
  await humilis(page, (d) => {
    d.photos = [{ src: 'inat', id: '7701', url: 'https://inaturalist-open-data.s3.amazonaws.com/photos/7701/large.jpg', thumb: 'https://inaturalist-open-data.s3.amazonaws.com/photos/7701/medium.jpg', width: 2048, height: 1536, licence: 'cc0', attribution: 'no rights reserved', page: 'https://www.inaturalist.org/photos/7701', captive: false }];
  });
  const cred = page.locator('.hero.photo .cred');
  await expect(cred.locator('.lic')).toHaveText('CC0');
  await expect(cred.locator('.by')).toHaveText(/^author not stated, no rights reserved/); // base: "no rights reserved"
});

test('r82u 14: compare\'s photographs failing after its columns are drawn again throw nothing @phone', async ({ page, context, baseURL }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // A southern hemisphere cookie: the columns were drawn again once the site was read, as the reviewer's were. (Compare
  // read no hemisphere from round 380 to round 407.)
  await context.addCookies([{ name: 'cultifolio.hemi', value: 's', url: `${baseURL}/compare` }]);
  let release!: () => void;
  const held = new Promise<void>((r) => (release = r));
  // Round 253: each request the route holds and what became of it, so a photograph left incomplete is named with its fate.
  const routed: string[] = [];
  const t0 = Date.now();
  const at = () => `${Date.now() - t0} ms`;
  page.on('requestfailed', (q) => routed.push(`failed ${at()} ${q.url()} ${q.failure()?.errorText ?? ''}`));
  page.on('requestfinished', (q) => routed.push(`finished ${at()} ${q.url()}`));
  await page.route(/^https:\/\/(?!127\.0\.0\.1)/, async (r: Route) => { routed.push(`held ${at()} ${r.request().url()}`); await held; routed.push(`aborted ${at()} ${r.request().url()}`); await r.abort(); });
  // Round 206: compare's photographs are asked at once (eager), so the ones held here hold the load event too; the page
  // is read from its own ready mark, not from load.
  await page.goto('/compare?s=copiapoa-cinerea,hesperocyparis-lusitanica', { waitUntil: 'commit' }); await ready(page);
  await page.locator('html[data-collection="open"]').waitFor({ state: 'attached' }).catch(() => {});
  // The page drawn with its photographs still held: two frames. Not framesSettled, whose fonts.ready waits, in WebKit, for
  // the document to finish loading, which the held photographs keep it from doing.
  // Round 253 (r82u 14's second sighting, round 252's gate): under load, desktop WebKit sometimes draws no frame while
  // every photograph is held, and the page answered nothing until the hold ended at the test's timeout (2 of 200 runs,
  // four at once; both traces: the frames' evaluate open 57 s, the page back the moment the held requests ended). The
  // wait for frames and the hold waited on each other; the frames are now waited for at most 2 s (Playwright's own limit,
  // kept outside the page, so a page that draws nothing cannot hold it).
  // `polling: 'raf'` reads the predicate once at once and then once a frame: a third reading is two frames drawn.
  await page.waitForFunction(() => { const w = window as unknown as { __r82uFrames?: number }; w.__r82uFrames = (w.__r82uFrames ?? 0) + 1; return w.__r82uFrames >= 3; }, undefined, { polling: 'raf', timeout: 2_000 }).catch(() => {});
  release();
  // Each photograph failed is said by its column: no credit under a photograph that is not there (on the base the
  // handler threw before it could say so, and the credits stayed).
  const heads = () => page.locator('.head img').evaluateAll((xs) => xs.map((i) => { const m = i as HTMLImageElement; return `${m.complete ? 'complete' : 'INCOMPLETE'} w=${m.naturalWidth} ${m.currentSrc || m.src}`; }));
  try {
    await expect.poll(async () => (await heads()).every((x) => x.startsWith('complete')), { timeout: 30_000 }).toBe(true);
  } catch (e) {
    console.log(`r82u 14 diagnosis: photographs ${JSON.stringify(await heads())}; requests ${JSON.stringify(routed)}`);
    throw e;
  }
  await goneQuiet(page); // a negative, read once the page has gone quiet (helpers/settled.ts): an error would follow the photographs' arrival
  expect(errors).toEqual([]); // base: ["n is not a function"] in Chromium's build
  // Round 318: the credit's room is kept, hidden and out of the keyboard's and a screen reader's reach; no link is left.
  await expect(page.locator('.head a.cred')).toHaveCount(0);
  for (const c of await page.locator('.head .cred').all()) await expect(c).toBeHidden();
});

test('r82u 15: the pages changed are no wider than a phone at 320, 375 and 430 px', async ({ page }) => {
  test.setTimeout(180_000); // fifteen loads
  await noThirdParty(page);
  for (const width of [320, 375, 430]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ['/', '/?chip=noclimate', '/species/hesperocyparis-lusitanica', '/species/copiapoa-cinerea', '/compare?s=copiapoa-cinerea,hesperocyparis-lusitanica']) {
      await page.goto(path); await ready(page);
      const w = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(w, `${path} at ${width}`).toBeLessThanOrEqual(width);
    }
  }
});
