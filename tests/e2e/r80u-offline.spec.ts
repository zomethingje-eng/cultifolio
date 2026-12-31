/**
 * Round eighty (U): offline (the phone review's 5 and 10, the desktop review's 16).
 *
 * 1. Offline, Compare (in the menu and on every species page) opened the browser's own error page: a navigation that was
 *    not a shell, a species, an about or the front page went to the network with nothing behind it. Now the app's "No
 *    connection" page answers it, as it does an unread species page.
 * 2. The worker's install fetched every file of the build, about 170 requests a device, the share image (70 kB, for other
 *    sites' link previews), the large icons, the maps and the fonts' WOFF fallbacks among them. Now it fetches what the
 *    pages that work offline need (scripts/offline-files.mjs); the rest is kept when a page first asks for it.
 * 3. And what offline use needs is all there: with the network gone after the install, every page of the collection opens,
 *    by address and by the tab bar, as does a species page read once online.
 *
 * The network is taken away behind the worker by the proxy of tests/e2e/helpers/cut.ts, which also counts what reaches the
 * server, the worker's own fetches included.
 *
 * On r80f: 1 FAILED (net::ERR_FAILED, the browser's page); 2 FAILED (og.png, icon-512.png, the maps and the WOFF fonts
 * fetched by the install, 170 files); 3 passed (it guards that the smaller install leaves nothing out).
 */
import { test, expect, type Browser, type Page } from '@playwright/test';
import { goneQuiet } from './helpers/settled';
import { cuttableNetwork, type Cut } from './helpers/cut';
import { controlledBy } from './helpers/controlled';
import { addAndWait } from './helpers/added';
import { menuGroup } from './helpers/menu';

let net: Cut;
test.beforeEach(async ({ baseURL }) => { net = await cuttableNetwork(baseURL!); });
test.afterEach(async () => { await net.close(); });

async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

/** A context on the proxy's origin (its own worker and caches), shaped as the project's page is. */
async function fresh(browser: Browser) {
  const use = test.info().project.use;
  const ctx = await browser.newContext({ baseURL: net.origin, locale: 'en-GB', viewport: use.viewport, isMobile: use.isMobile, hasTouch: use.hasTouch, userAgent: use.userAgent, deviceScaleFactor: use.deviceScaleFactor });
  return { ctx, page: await ctx.newPage() };
}
/** The worker in control and its install done: the offline page is in its cache. */
async function installed(page: Page) {
  await controlledBy(page);
  await expect.poll(() => page.evaluate(async () => { for (const k of await caches.keys()) if (await (await caches.open(k)).match('/offline')) return true; return false; }), { timeout: 30_000 }).toBe(true);
}

test('r80u offline 1: with the network gone, Compare and the other pages that are not kept open the app\'s "No connection" page, not the browser\'s error @phone', async ({ browser }) => {
  const { ctx, page } = await fresh(browser);
  await page.goto('/plants'); await ready(page);
  await installed(page);
  net.cut();
  for (const to of ['/compare', '/compare?a=copiapoa-cinerea&b=copiapoa-humilis', '/privacy', '/frost', '/species/never-opened-here']) {
    const res = await page.goto(to).catch((e: Error) => e);
    expect(res instanceof Error ? res.message : 'answered', to).toBe('answered');
    await expect(page.locator('h1'), to).toContainText('No connection');
    // The heading is in the page before its scripts are. In phone-WebKit a script lost as the page changed had the page open itself again
    // (app.html), and the next address was asked for in the middle of that (round 452's run): it is asked for once the page is ready.
    await ready(page);
  }
  await ctx.close();
});

test('r80u offline 2: the install fetches what offline use needs, not the share image, the large icons, the region map files or the WOFF fallbacks @phone', async ({ browser }) => {
  const { ctx, page } = await fresh(browser);
  // The worker may start before the page is ready, so the files it asks first came before `before` and were not counted
  // (57 to 126 in Chromium on one build, round eighty-seven): what must never be asked is read from the page's first request.
  const opened = net.seen.length;
  await page.goto('/plants'); await ready(page);
  const before = net.seen.length;
  await installed(page);
  // Settled: what the install asked for has arrived (the poll above waits for its last file, the offline page, to be kept).
  await goneQuiet(page); // a negative, read once the page has gone quiet (helpers/settled.ts): nothing more may follow
  // What the browser asked, the page and its worker: not the server's own reads at its request's origin, which is the
  // proxy's (helpers/cut.ts, `heard`). A front page the install fetched after the Worker's page cache had lapsed (60 s) read
  // the corpus's manifest, index and its lead's and pair's species files through the proxy: five more, cold or warm by
  // the clock (round 309, 18 December 2026).
  const asked = net.heard.slice(before).filter((h) => !h.server).map((h) => h.path.split('?')[0]);
  // Counted as distinct files: WebKit on the owner's PC asked 33 of its 147 twice (180 requests), where Chromium asks each once.
  const all = asked.filter((u) => u !== '/service-worker.js');
  const files = [...new Set(all)];
  const report = `${files.length} files (${all.length} requests): ${files.join(' ')}`;
  console.log(`r80u offline 2, ${test.info().project.name}: the install asked ${files.length} files (${all.length} requests) of the server`);
  const ever = [...new Set(net.seen.slice(opened).map((u) => u.split('?')[0]))];
  for (const not of ['/og.png', '/icon-512.png', '/icon-maskable-512.png']) expect(ever, report).not.toContain(not);
  // Round eighty-six (review C's C4): the two coastlines every species page's maps draw on, and no region's file.
  expect(ever.filter((u) => u.startsWith('/maps/')).sort(), report).toEqual(['/maps/land110.svg', '/maps/land50.svg']);
  expect(ever.filter((u) => /\.woff$/.test(u)), report).toEqual([]);
  // Nor a page of the reference's browse pages or the about pages (round eighty-seven, the owner's predeploy): the front
  // page and the layout ask the build whether those pages are in it, and the install followed the question into their
  // components (the browse view, its trail, the about pages' nav), 21 files (scripts/offline-files.mjs).
  expect(ever.filter((u) => /\/(BrowseView|Crumbs|AboutNav)\.[\w-]+\.(js|css)$/.test(u)), report).toEqual([]);
  // The base's install was 170 files; this one leaves out the species, about and compare pages' own scripts besides.
  // Round eighty-six adds the two coastlines (above): WebKit on the owner's PC counted 156. Round eighty-seven's
  // collection pages (a plant's flowering, the plants no longer held, the report, the photo walk), the lock and the
  // round's faces make it 180, the install's whole list: WebKit asks the server for every file of it, and Chromium only
  // for those its page has not loaded already (its HTTP cache answers the rest), 144 here before the browse pages were
  // left out. So the ceiling is WebKit's count, with the margin of two it had.
  // Round 104: the front page draws the header's search itself (SiteSearch, size large), so its styles are a file of their
  // own that the install fetches (SiteSearch.*.css), with the species rows' words: Chromium 123 to 124, and WebKit, whose
  // count wanders by up to ten between runs, from 179 or 180 at most on rounds 98 to 103 to 181 and 183 on round 104's
  // two gates (FAILED once in phone-webkit at the old ceiling, 183, passing on its retry at 175). The install list is 168
  // build files (offlineBuild on round 104's manifest), against a build of about 230: the ceiling is WebKit's 183, with the
  // margin of two.
  // Rounds 111 to 116 add the modules a page of the collection draws (the suggestions' groups, the keep sheet's rule, the
  // header's sentences and figures): WebKit 188 on their gate (Chromium 128, Firefox 91), so 192, the margin kept.
  // Rounds 119 to 122 add the ways in, Today's spaces, the switch, the views and the walking order: WebKit 193 on their
  // gate, so 198, the margin kept.
  // Rounds 138 to 143 add the medium's fields, the cold nights, the desk's line, a report's card, form and Helpful to the
  // collection's pages: WebKit 205 on the clone with all of them, so 212, the margin kept. Rounds 144 and 145 add Today's
  // list of names Kew changed, its rule and the corrections' reader: WebKit 213 at the gate of rounds 141 to 146, so 220.
  // Rounds 175 to 188 (the two tracks: Today's habitat months, the backup's age, the import's undo, the tracker's look,
  // the pasted link's heads): phone-WebKit 222 at the merge gate of 4 December 2026, so 230, the margin kept; 233 at the
  // merge of 5 December (track A's 201 to 213 and track B's 190 to 196: their new routes' and components' chunks), so 245.
  // Round 208 (merge6 of 6 December: rounds 206, 208, 217, 219 and 223): WebKit and phone-WebKit 262 on try and retry.
  // By offlineBuild on each build, 221 build files at aa8ce09 and 8f13643 (round 206 adds none), 249 at cf68a3e and
  // ddc6de1 (track A's 217, 219 and 223 add none): round 208's 28, every one a file of the collection's own code. With the
  // store, the vault, the seal and the sync engine loaded on demand, the bundler split the small modules they share with
  // the pages into chunks of their own (26: accession, attach, collected-at, crypto, dates, day, demo, held-words, hlc,
  // identity, index-client, keep-ask, key, limits, lock, medium, number-order, older-kind, own-fields, photo-label and its
  // styles, pins, runs, season, tag, types), the vault and the seal became chunks (2) and $lib/db/open one (1), and the
  // front page's changelog left (-1, read on the server). None of the kinds above, none outside the collection's pages'
  // needs: so 272, WebKit's 262 with its wander of ten.
  // Round 321 (17 December 2026): the margin was spent. offlineBuild lists 259 build files on main at 716eed64, and 262 with
  // rounds 309 and 311 on top: their front-pair, six-props, source-line, read-day and reader-lat chunks (5), less two that
  // fold into others (arch, dedupe; the shared styles keep their content under the new name), every one a file of the
  // front page's, Compare's or a list page's own code. What phone-WebKit asked, read file by file in five runs on main: the
  // same 17 files outside the list every run (the 12 pages the install keeps, the manifest, the favicon, the 192 px icon,
  // the two coastlines), never 5 of the list (latin-ext faces), and 0 to 12 more of the list not asked when the page had
  // loaded them before the count began; so at most the list and 12, wandering below it. Main 258 to 271 (webkit and
  // phone-webkit, three runs each), the tip 268 to 274 (four runs, failing at 273 and 274 against 272, as on GitHub). So
  // 285: the tip's 274 with the margin of ten restored. Round 309 (18 December): that read was on a warm page cache. With
  // it lapsed the server's own reads came through the proxy too (above), and the count was 270 on main and 279 on the tip;
  // the browser's own, as now counted, 265 and 268 to 274: main 258 to 271 and the tip 268 to 274 cold or warm, so 285
  // stands, 11 over the tip's most.
  // Round 383 (23 December 2026): offlineBuild lists 275 files where the live round's build lists 267. The 8 are all code
  // a page of the collection draws: the everyday names, the space's table (beside, lens-bus), the hemisphere's choice, the
  // words for where plants are saved, the term's sheet, and styles the bundler split by them. By round 321's sum, the list
  // and 12, WebKit asks 287 at most, and asked 287 in both its projects; so 297, the margin of ten restored.
  // Round 424 (27 December 2026): offlineBuild lists 284 files on round 421's build and 290 on this one. The 6 are the
  // collection's own: the line of news on My plants (its styles, its rule and its state), and the import's plan, its
  // choices and its sheet's lines. The list and 12 is 302, and phone-WebKit asked 302 on GitHub; so 312, the margin of ten.
  // Rounds 450 and 452 (31 December 2026): offlineBuild lists 293 files on round 449's build, 296 with 450 (the menu's rows, and Compare's
  // tray, its script and its styles, a file of their own now) and 298 with 452 (the plants looked at, and what the layout asks for once a
  // collection opens). The list and 12 is 310, and WebKit asked 310; so 320, the margin of ten.
  // Round 451 (31 December 2026): 302, the town's box and what reads a town's climate being files of their own now. The list and 12 is 314,
  // and WebKit asked 314; so 324.
  expect(files.length, report).toBeLessThan(324);
  await ctx.close();
});

test('r80u offline 3: after the smaller install, with the network gone, every page of the collection opens, by address and by the tab bar, and a species page read online @phone', async ({ browser, browserName }) => {
  test.setTimeout(90_000);
  const { ctx, page } = await fresh(browser);
  await page.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013'); await ready(page);
  await addAndWait(page, () => page.getByRole('button', { name: /^Add/ }).click());
  const acc = page.url().split('/').pop()!;
  await installed(page);
  // A species page read online, once the worker is in control: its scripts are kept as it asks for them.
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const maps = await page.evaluate(() => [...new Set([...document.querySelectorAll('use')].map((u) => (u.getAttribute('data-href') ?? u.getAttribute('href') ?? '').split('#')[0]).filter((h) => h.startsWith('/maps/')))]);
  expect(maps.filter((u) => /^\/maps\/[wr]\//.test(u)).length, maps.join(' ')).toBeGreaterThan(0); // its region's files
  await page.goto('/plants'); await ready(page);
  // Left at once, before the browser was idle: the page hands its map files over as it goes (round eighty-seven, the
  // owner's second predeploy; Safari has no idle callback and waited two seconds, so the region was not kept).
  await expect.poll(() => page.evaluate(async (us) => (await Promise.all(us.map((u) => caches.match(u)))).filter((r) => !r).length, maps), { timeout: 10_000 }).toBe(0);
  net.cut();
  const pages: Array<[string, RegExp]> = [['/plants', /plants/i], [`/plants/${acc}`, /Copiapoa cinerea/], ['/plants/new', /Add a plant/], ['/places', /space/i], ['/propagation', /Propagation/], ['/propagation/new', /./], ['/today', /Today/], ['/labels', /Labels/], ['/backup', /Backup/i], ['/settings', /Settings/], ['/?view=mine', /Species/], ['/species/copiapoa-cinerea', /Copiapoa cinerea/]];
  for (const [to, h] of pages) {
    await page.goto(to);
    await ready(page);
    await expect(page.locator('h1').first(), to).toContainText(h);
    await expect(page.locator('h1').first(), to).not.toContainText('No connection');
  }
  // By the app's own links: a move inside the app loads the next page's scripts from the worker's cache.
  // What the page throws and leaves unhandled. WebKit also reports, as a page error, every request its service worker
  // answers with an error (here the reference's buckets, asked offline and not kept), though the app catches each one: the
  // owner's PC traced it in round 81, with no unhandled rejection in the page. That one message is WebKit's alone and is
  // let pass there; an unhandled rejection is still caught in every engine by the listener below.
  const errors: string[] = [];
  page.on('pageerror', (e) => { if (browserName === 'webkit' && e.message === 'Response served by service worker is an error') return; errors.push(e.message); });
  await page.addInitScript(() => { const w = window as unknown as { __unhandled: string[] }; w.__unhandled = []; addEventListener('unhandledrejection', (ev: PromiseRejectionEvent) => w.__unhandled.push(String(ev.reason?.message ?? ev.reason))); });
  await page.goto('/plants'); await ready(page);
  for (const [to, h] of [['/today', /Today/], ['/propagation', /Propagation/], ['/places', /space/i], ['/plants', /plants/i]] as Array<[string, RegExp]>) {
    // My spaces and Propagation from the menu (the tab bar's More) since round eighty-seven (DESIGN-87); the others by the bars.
    if (to === '/propagation' || to === '/places') { await page.getByRole('button', { name: 'Menu' }).click(); await menuGroup(page, 'Your plants'); await page.locator(`#menu a[href="${to}"]`).click(); }
    else await page.locator(`a[href="${to}"]:visible`).first().click();
    await expect(page).toHaveURL(new RegExp(`${to}$`));
    await expect(page.locator('h1').first(), to).toContainText(h);
  }
  await page.locator(`a[href="/plants/${acc}"]`).first().click();
  await expect(page.locator('h1.sci')).toContainText('Copiapoa cinerea');
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => (window as unknown as { __unhandled?: string[] }).__unhandled ?? [])).toEqual([]);
  await ctx.close();
});
