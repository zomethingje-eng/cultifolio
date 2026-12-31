/**
 * Round sixty-seven, agent V: the visitor and the example collection (docs/REVIEW-TRIAGE-66.md, V1 to V10).
 * - V3 (IND-1, S-A3, S-A4, R45-17): a page's collection is decided once, as it loads; a second example tab whose
 *   "Leave site?" is answered Cancel after another tab's Leave is closed, keeps its draft, refuses to save it with a
 *   sentence and never re-creates the database; a Leave answered Cancel where the browser does not say so writes
 *   nothing as the grower's own.
 * - V2 (R45-2): an example left by closing its tab, with a plant the visitor added, is kept and offered back once.
 * - V4 (S-A2, S-A11): a frost site, a species' notes, a removed plant or a numbering scheme is a grower's device.
 * - V5 (S-A7, IND-6, S-E1): the seed's mark and boundary are there with it, are repaired when cut off, and the fold's
 *   snapshot follows it.
 * - V1, V6, V7, V8, V9, V10 as their tests say.
 *
 * Run against a server already up: PW_REUSE=1 PW_PORT=4211 npx playwright test tests/e2e/r67v-example.spec.ts --project chromium
 */
import { chromiumOnly } from './helpers/engines';
import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import { goneQuiet } from './helpers/settled';
import { inject, type Row } from './helpers/inject';
import { allowWrites, seedWait, SEED_REQUESTS, WEBKIT_MS_PER_REQUEST } from './helpers/pace';
import { menuGroup } from './helpers/menu';

const quiet = () => { try { sessionStorage.setItem('cultifolio.backupNudgeHidden', '1'); } catch { /* fine */ } };
/** Every "keep data" ask, recorded with the page and the collection it was asked from. */
const probePersist = () => {
  const st = navigator.storage;
  if (st?.persist) { const orig = st.persist.bind(st); st.persist = () => { localStorage.setItem('probe.persist', location.pathname); return orig(); }; }
};
test.use({ serviceWorkers: 'block', viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });
test.beforeEach(async ({ context }) => { await context.addInitScript(quiet); await context.addInitScript(probePersist); allowWrites(2 * SEED_REQUESTS * WEBKIT_MS_PER_REQUEST); });

async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached', timeout: 60_000 }); }
/** Into the example from the empty My plants page, its twelve plants set out. */
async function intoExample(page: Page) {
  await page.goto('/plants'); await ready(page);
  await page.click('#try-sample');
  await expect(page.locator('html[data-demo]')).toBeAttached({ timeout: 20_000 });
  await expect(page.locator('.rows > *')).toHaveCount(12, { timeout: seedWait() });
}
const databases = (page: Page) => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name).sort());
/** The example's meta, read straight from its database (never creating it). */
const exampleMeta = (page: Page, keys: string[]) => page.evaluate(async (keys) => {
  const db = await new Promise<IDBDatabase | null>((res) => { const r = indexedDB.open('cultifolio-demo'); r.onupgradeneeded = () => r.transaction!.abort(); r.onsuccess = () => res(r.result); r.onerror = () => res(null); });
  if (!db) return null;
  const tx = db.transaction('meta');
  const out = await Promise.all(keys.map((k) => new Promise((res) => { const q = tx.objectStore('meta').get(k); q.onsuccess = () => res(q.result ?? null); })));
  db.close();
  return Object.fromEntries(keys.map((k, i) => [k, out[i]]));
}, keys);
async function typePlant(page: Page, name: string) {
  await page.fill('#species-name', name);
  await page.locator('#species-name').blur();
  await expect(page.locator('button.add')).toBeEnabled({ timeout: 20_000 });
}

test('r67v V3: a second example tab told of another tab\'s Leave, its "Leave site?" answered Cancel, is closed: the draft stays, Add is refused in words, nothing reaches the grower', async ({ page, context }) => {
  test.setTimeout(120_000);
  await intoExample(page);
  await page.evaluate(() => localStorage.setItem('cultifolio.lastLocation', 'private-real-location'));
  // The second example tab is set up through the app's own way in, the menu's "See the example collection", not by
  // `window.open` from the first: that copies the opener's session storage in Chromium, and in Firefox's phone profile
  // the child had none, so the test stopped at this setup and never reached the closing (round sixty-nine; triage-68 P4,
  // IND-12, R46-30). The step is asserted before the test goes on.
  const second = await context.newPage();
  let stay = true;
  second.on('dialog', (d) => (d.type() === 'beforeunload' && stay ? d.dismiss() : d.accept()));
  await second.goto('/plants'); await ready(second);
  await second.getByRole('button', { name: 'Menu' }).click();
  await menuGroup(second, 'Your plants');
  await second.locator('#menu-example').click();
  await expect(second.locator('html[data-demo]')).toBeAttached({ timeout: 20_000 });
  await second.goto('/plants/new'); await ready(second);
  await expect(second.locator('html[data-demo]')).toBeAttached();
  await expect(second.locator('#example-add-line')).toContainText('A plant added here joins the example collection and is deleted with it.'); // V1
  await typePlant(second, 'Copiapoa humilis');
  await second.locator('#f-loc').selectOption({ index: 1 }); // one of the example's places
  await page.locator('#demo-leave').click();
  await expect(page).toHaveURL(/^http:\/\/[^/]+\/(\?left=sample)?$/);
  // The second tab was asked to go home, and stayed.
  await expect(second.locator('#demobar')).toContainText('The example collection was closed in another tab.', { timeout: 20_000 });
  await expect(second).toHaveURL(/\/plants\/new$/);
  await expect(second.locator('#species-name')).toHaveValue('Copiapoa humilis'); // the draft, to copy
  expect(await second.evaluate(() => sessionStorage.getItem('cultifolio.demo'))).toBe('1'); // cleared only when the page really goes (base: gone at once)
  await expect.poll(() => databases(page), { timeout: 15_000 }).not.toContain('cultifolio-demo'); // the leaving tab's delete was not held up
  await second.locator('button.add').click();
  await expect(second.locator('#write-error')).toContainText('The example collection was closed in another tab, so nothing more is saved on this page; what you typed is still here to copy.');
  await expect(second.locator('#write-error')).not.toContainText('Free space'); // not a full phone
  await goneQuiet(second); // a negative, read once the page has gone quiet (helpers/settled.ts): nothing more is written, and the page stays
  await expect(second).toHaveURL(/\/plants\/new$/);
  expect(await databases(page)).not.toContain('cultifolio-demo'); // base: re-created, empty, and the plant saved into it
  expect(await page.evaluate(() => [localStorage.getItem('cultifolio.lastLocation'), localStorage.getItem('probe.persist'), localStorage.getItem('cultifolio.persistAfterFirst')])).toEqual(['private-real-location', null, null]); // base: the example's place id, and a persist ask from the example
  // Its next page is the grower's own, and says why.
  stay = false;
  await second.reload(); await ready(second);
  await expect(second.locator('html[data-demo]')).not.toBeAttached();
  await expect(second.locator('.toast')).toContainText('The example collection was closed in another tab. This is your own collection.');
  expect(await databases(page)).not.toContain('cultifolio-demo');
});

test('r67v V3: a Leave answered Cancel where the browser does not say so writes nothing as the grower\'s own (S-A4, R45-17)', async ({ page, context }) => {
  test.setTimeout(120_000);
  await context.addInitScript(() => { Object.defineProperty(window, 'navigation', { value: undefined, configurable: true }); }); // Safari's engine before the Navigation API, an older Firefox
  await intoExample(page);
  await page.evaluate(() => localStorage.setItem('cultifolio.lastLocation', 'private-real-location'));
  await page.goto('/plants/new'); await ready(page);
  await typePlant(page, 'Copiapoa humilis');
  await page.locator('#f-loc').selectOption({ index: 1 });
  page.on('dialog', (d) => (d.type() === 'beforeunload' ? d.dismiss() : d.accept()));
  await page.locator('#demo-leave').click(); // "Leave site?" … Cancel, said by nothing for 3 s
  await page.locator('button.add').click();
  await expect(page).toHaveURL(/\/plants\/(?!new)[^/]+$/, { timeout: 20_000 });
  await goneQuiet(page, 1_500); // a negative, read once the page has gone quiet (helpers/settled.ts): nothing reaches the grower's settings
  expect(await page.evaluate(() => [localStorage.getItem('cultifolio.lastLocation'), localStorage.getItem('probe.persist'), localStorage.getItem('cultifolio.persistAfterFirst'), !!sessionStorage.getItem('cultifolio.demo.lastLocation')])).toEqual(['private-real-location', null, null, true]); // base: the example's place as the grower's, and the persist question asked from the example
  await expect(page.locator('html[data-demo]')).toBeAttached();
});

test('r67v V2: an example left by closing its tab, with a plant the visitor added, is kept and offered back until answered (R45-2; round sixty-nine X2)', async ({ page, context }) => {
  test.setTimeout(120_000);
  await intoExample(page);
  await page.goto('/plants/new'); await ready(page);
  await typePlant(page, 'Copiapoa humilis');
  await page.locator('button.add').click();
  await expect(page).toHaveURL(/\/plants\/(?!new)[^/]+$/, { timeout: 20_000 });
  await page.close(); // no Leave
  const next = await context.newPage();
  await next.goto('/'); await ready(next);
  await expect(next.locator('#example-left')).toContainText(/You left an example collection with \d+ records? you added or changed there\./);
  expect(await databases(next)).toContain('cultifolio-demo'); // base: deleted, the plant with it, no question
  // Offered again until it is answered: an offer closed unanswered is not a decision (round sixty-nine; triage-68 X2,
  // R46-19: noted as soon as it showed, it was never offered or deleted again). "Not now" answers it.
  const again = await context.newPage();
  await again.goto('/'); await ready(again);
  await expect(again.locator('#example-left')).toContainText(/You left an example collection/);
  await again.locator('#example-left-later').click();
  await expect(again.locator('#example-left')).toHaveCount(0);
  const third = await context.newPage();
  await third.goto('/'); await ready(third);
  await goneQuiet(third, 1_500); // a negative, read once the page has gone quiet (helpers/settled.ts): no offer follows
  await expect(third.locator('#example-left')).toHaveCount(0); // answered "Not now"
  expect(await databases(third)).toContain('cultifolio-demo'); // and still kept
  await again.close(); await third.close();
  await next.locator('#example-left-open').click();
  await expect(next.locator('html[data-demo]')).toBeAttached({ timeout: 20_000 });
  await next.goto('/plants'); await ready(next);
  await expect(next.locator('.rows > *')).toHaveCount(13, { timeout: seedWait() });
  await expect(next.locator('.rows')).toContainText('Copiapoa humilis');
});

test('r67v V2: "Delete it" deletes a leftover with the visitor\'s records', async ({ page, context }) => {
  test.setTimeout(120_000);
  await intoExample(page);
  await page.goto('/places'); await ready(page);
  await page.evaluate(() => { location.hash = 'add'; });
  await page.fill('#loc-name', 'My own shelf');
  await page.locator('#loc-kind').selectOption({ index: 1 });
  await page.locator('#loc-add').click();
  await expect(page.locator('.tree')).toContainText('My own shelf');
  await page.close();
  const next = await context.newPage();
  await next.goto('/'); await ready(next);
  await next.locator('#example-left-delete').click();
  await expect(next.locator('.toast')).toContainText('The example collection you left is deleted.');
  await expect.poll(() => databases(next)).not.toContain('cultifolio-demo');
});

const own = async (page: Page, rows: Row[]) => { await page.goto('/plants'); await ready(page); if (rows.length) await inject(page, rows, Date.now() - 86_400_000, 'r67vaaaaaaaaaaaa'); };
for (const [name, setUp] of [
  ['a frost site', async (p: Page) => { await own(p, []); await p.evaluate(() => localStorage.setItem('cultifolio.frost.site', JSON.stringify({ lat: 40.38, lon: -80.05, name: 'Home' }))); }],
  ['a species\' own notes', (p: Page) => own(p, [['taxon', 'copiapoa-cinerea', 'name', 'Copiapoa cinerea'], ['taxon', 'copiapoa-cinerea', 'myNotes', 'Mine: keep dry November to March']])],
  ['a removed plant', (p: Page) => own(p, [['accession', 'p1', 'acc', '2026-0001'], ['accession', 'p1', 'taxonName', 'Copiapoa cinerea'], ['accession', 'p1', 'status', 'growing'], ['accession', 'p1', 'nameKind', 'species'], ['accession', 'p1', '_deleted', true]])],
  ['a numbering scheme', (p: Page) => own(p, [['setting', 'numbering', 'scheme', { mode: 'prefix', prefix: 'JF', width: 4 }]])]
] as const) {
  test(`r67v V4: Today on a device with only ${name} stays the grower's own (S-A2)`, async ({ page }) => {
    await setUp(page);
    await page.goto('/today'); await ready(page);
    await goneQuiet(page, 1_500); // a negative, read once the page has gone quiet (helpers/settled.ts): the example does not open over it
    await expect(page).toHaveURL(/\/today$/);
    await expect(page.locator('html[data-demo]')).not.toBeAttached(); // base: the example opened over it
  });
}

test('r67v V4: a grower with only places, looking at the example from the menu, is told their own is kept apart (S-A11)', async ({ page }) => {
  test.setTimeout(90_000);
  await own(page, [['location', 'gh', 'name', 'Greenhouse'], ['location', 'gh', 'type', 'greenhouse']]);
  await page.goto('/today'); await ready(page);
  await page.getByRole('button', { name: 'Menu' }).click();
  await menuGroup(page, 'Your plants'); await page.locator('#menu-example').click();
  await expect(page.locator('html[data-demo]')).toBeAttached({ timeout: 20_000 });
  await expect(page.locator('#demobar')).toContainText('Your own collection is kept apart, as you left it.');
  await expect(page.locator('#demo-add')).toHaveCount(0); // base: "Your own starts when you add a plant", and "Add your first plant"
});

test('r67v V5: the seed comes with its mark and boundary, a cut-off mark is repaired, and Leave counts the visitor\'s edits', async ({ page }) => {
  test.setTimeout(120_000);
  await intoExample(page);
  await expect.poll(async () => (await exampleMeta(page, ['demoSeedSeq']))?.demoSeedSeq, { timeout: 10_000 }).toEqual(expect.any(Number));
  const m = (await exampleMeta(page, ['demoSeeded', 'demoSeedSeq', 'fold']))!;
  expect(m.demoSeeded).toBe(true);
  // The snapshot is of the seed (S-E1): taken after it, so every later page reads it rather than the seed's changes one by one.
  await expect.poll(async () => ((await exampleMeta(page, ['fold']))?.fold as { seq?: number } | null)?.seq ?? 0, { timeout: 10_000 }).toBeGreaterThanOrEqual(m.demoSeedSeq as number);
  // The marks cut off, as a reload between an older build's commit and its marks left them (S-A7).
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res) => { const r = indexedDB.open('cultifolio-demo'); r.onsuccess = () => res(r.result); });
    await new Promise<void>((res) => { const tx = db.transaction('meta', 'readwrite'); tx.objectStore('meta').delete('demoSeedSeq'); tx.objectStore('meta').delete('demoSeeded'); tx.objectStore('meta').delete('demoSeedTop'); tx.oncomplete = () => res(); }); // raw-ok: the seed's marks only, as an older build's cut-off left them; no change or arrival row is touched
    db.close();
  });
  await page.goto('/today'); await ready(page);
  await expect.poll(async () => (await exampleMeta(page, ['demoSeedSeq']))?.demoSeedSeq, { timeout: 10_000 }).toBe(m.demoSeedSeq); // repaired, to the same number
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('.rows > *')).toHaveCount(12); // not set out twice
  // One watering, then Leave: the visitor's line is counted and asked about.
  await page.goto('/today'); await ready(page);
  await page.locator('#water .stop button.doneall').first().click(); // round 120: the open space's Done
  await goneQuiet(page); // the watering written
  const asked: string[] = [];
  page.on('dialog', (d) => { asked.push(d.message()); void d.accept(); });
  await page.locator('#demo-leave').click();
  await expect(page).toHaveURL(/^http:\/\/[^/]+\/(\?left=sample)?$/);
  expect(asked.join(' ')).toMatch(/Leave the example collection\? The (record you added or changed here is|\d+ records you added or changed here are) deleted with it\./);
});

test('r67v V1: inside the example the top bar\'s "+", "Add to my plants" and "New space" lead out of it first', async ({ page }) => {
  test.setTimeout(120_000);
  // Round 259 (its second sighting, gate b, WebKit): each add counts the visitor's changes in the example's log before it
  // leaves (leaveExample, sampleEdits), and in WebKit on the PC every IndexedDB request waits its turn at about 16 ms,
  // behind the page's own reads of that log as it opens. Pressed 1.5 s after the species page arrived, the count had not
  // answered when the 10 s wait for the address ran out; no request for the add form had begun, and the retry passed in
  // 53 s. Each leave is given the wait of a read of the seed's size in WebKit (seedWait, helpers/pace.ts), elsewhere 20 s.
  const leaves = seedWait();
  allowWrites(3 * (leaves - 10_000));
  await intoExample(page);
  await page.goto('/today'); await ready(page);
  await page.locator('#topbar a[aria-label="Add a plant"]').click();
  await expect(page).toHaveURL(/\/plants\/new(\?left=sample)?$/, { timeout: leaves });
  await ready(page);
  await expect(page.locator('html[data-demo]')).not.toBeAttached(); // base: the add form inside the example
  await expect(page.locator('#example-add-line')).toHaveCount(0);
  await intoExample(page);
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await expect(page.locator('html[data-demo]')).toBeAttached();
  // Round 186: the example grows Copiapoa cinerea, so the button reads "Add another" (the review hand-off's 71.5).
  // Round 265: the facts' "Your plants" row says "Add another" too once the collection is read, so the press is the
  // button at the head of the page; by name alone it met two links (GitHub's gate and the PC's, Firefox, both runs).
  // The press waits for "Add another": in the same frame the trail's "You grow" chip lands, and at 390 px it wraps the
  // trail to a second line and moves the button 34 px down; a press aimed before it met the gap (WebKit, 1 of 9 runs).
  const add = page.locator('#top-add .btn.pri, .lead .acts .btn.pri').filter({ visible: true }); // round 379: a phone's is under the six
  await expect(add).toHaveText('Add another', { timeout: leaves });
  await add.click();
  await expect(page).toHaveURL(/\/plants\/new\?species=Copiapoa(\+|%20)cinerea/, { timeout: leaves });
  await ready(page);
  await expect(page.locator('html[data-demo]')).not.toBeAttached();
  await expect(page.locator('#species-name')).toHaveValue('Copiapoa cinerea');
  await intoExample(page);
  await page.goto('/places'); await ready(page);
  await page.getByRole('button', { name: 'New space' }).click();
  await expect(page).toHaveURL(/\/places(\?left=sample)?(#add)?$/, { timeout: leaves });
  await ready(page);
  await expect(page.locator('html[data-demo]')).not.toBeAttached();
  await expect(page.locator('#loc-name')).toBeVisible();
});

test('r67v V1: an add form reached inside the example says so, and "Keep it as my own" leaves with the species typed', async ({ page }) => {
  test.setTimeout(120_000);
  await intoExample(page);
  await page.goto('/propagation/new'); await ready(page);
  await expect(page.locator('#example-add-line')).toContainText('A batch added here joins the example collection and is deleted with it.');
  await page.fill('#species-name', 'Astrophytum asterias');
  await page.locator('#species-name').blur();
  page.on('dialog', (d) => d.accept());
  await page.locator('#example-keep').click();
  await expect(page).toHaveURL(/\/propagation\/new$/); // nothing typed in the address: the draft goes by the tab's storage (round sixty-nine; triage-68 X3)
  await ready(page);
  await expect(page.locator('html[data-demo]')).not.toBeAttached();
  await expect(page.locator('#species-name')).toHaveValue('Astrophytum asterias');
});

test('r67v V6: a copied "?left=sample" link opened beside an example tab deletes nothing (S-A5)', async ({ page, context }) => {
  test.setTimeout(90_000);
  await intoExample(page);
  const other = await context.newPage();
  await other.goto('/?left=sample'); await ready(other);
  await goneQuiet(other, 2_000); // a negative, read once the page has gone quiet (helpers/settled.ts): the other tab deletes nothing
  expect(await databases(other)).toContain('cultifolio-demo'); // base: deleted from under the open tab
  await expect(page.locator('#demobar')).not.toContainText('closed in another tab');
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('html[data-demo]')).toBeAttached();
  await expect(page.locator('.rows > *')).toHaveCount(12);
});

test('r67v V7, V8: the example offers no calendar file or spreadsheet, says it is kept nowhere, and that it has no frost site of its own', async ({ page }) => {
  test.setTimeout(90_000);
  await intoExample(page);
  await page.locator('#plants-menu-btn').click();
  await expect(page.locator('#plants-menu')).toBeVisible();
  await expect(page.locator('#plants-sheet')).toHaveCount(0); // base: "Download as a spreadsheet"
  await page.keyboard.press('Escape');
  // Round 183 (76.6): My plants no longer says it a third time; the example's bar says it on every page.
  await expect(page.locator('#storage-notice')).toHaveCount(0);
  await expect(page.locator('#demobar')).toContainText(/Nothing (added )?here is kept/); // whole on the first page, folded after a move
  await page.goto('/today'); await ready(page);
  await expect(page.locator('#water .stop').first()).toBeVisible({ timeout: seedWait() });
  await expect(page.locator('#frost-example')).toContainText('The example collection has no location, so there is no frost forecast here' /* round 268's words */); // base: "No site set. Use my location"
  await expect(page.locator('#frost').getByRole('button', { name: 'Use my location' })).toHaveCount(0);
  await expect(page.locator('#calendar')).toHaveCount(0); // base: fourteen real-looking reminders to 2028
  await expect(page.locator('.today')).toContainText('The example collection is kept nowhere: it is deleted when you leave it.'); // base: "Kept on this device: no backup yet, not synced"
});

test('r67v V9: on a phone the welcome\'s lead says what the site is, and the lead and the search start above the tab bar (R45-4; round seventy-six; round eighty-seven)', async ({ browser, baseURL }) => {
  for (const viewport of [{ width: 375, height: 548 }, { width: 390, height: 664 }, { width: 360, height: 640 }]) {
    const ctx = await browser.newContext({ baseURL, viewport, isMobile: true, hasTouch: true, locale: 'en-GB', serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await page.goto('/?by=genus'); await ready(page); // round 102: the catalogue's address; the bare `/` is the front page
    await expect(page.locator('#welcome')).toContainText('Keep your plants\' record on this device:'); // round seventy-four's words, for every grower
    // Round seventy-six (the owner's decision): the photograph strip sits above the search on a phone as on a desktop, so the
    // first screen is the welcome, the strip and the search, and the catalogue's first row follows them. Before, a whole row
    // was above the tab bar here, with the strip after the first three rows. Now the strip's first photograph is whole and the
    // search box starts above the tab bar, at the smallest of these screens too (an iPhone SE with Safari's bars: 375 by 548).
    // Round eighty-seven (plan D1, DESIGN-87): the front page leads with one figure and its photograph, and the search on the
    // first screen is the top bar's button, which takes the cursor to the catalogue's box; the strip follows the lead.
    const [lead, search, bar] = await Promise.all([page.locator('section.lead h1').boundingBox(), page.locator('#topbar .searchicon').boundingBox(), page.locator('#tabbar').boundingBox()]);
    expect(lead && bar && lead.y + lead.height <= bar.y + 1, `${JSON.stringify(viewport)}: the lead ${JSON.stringify(lead)} against the tab bar ${JSON.stringify(bar)}`).toBe(true);
    expect(search && bar && search.y < bar.y, `${JSON.stringify(viewport)}: the search ${JSON.stringify(search)} against the tab bar ${JSON.stringify(bar)}`).toBe(true);
    await ctx.close();
  }
});

test('r67v V10: a returning visitor\'s own line is drawn from the server, so the rows do not move (R45-8)', chromiumOnly('a layout-shift reading, which only Chromium reports; r67h engines 4 reads the front page\'s positions every frame in every engine'), async ({ browser, baseURL }) => {
  const ctx: BrowserContext = await browser.newContext({ baseURL, viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, locale: 'en-GB', serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    localStorage.setItem('cultifolio.welcomed', '1');
    (window as unknown as { __cls: number }).__cls = 0;
    // Round 309: each shift is kept with what moved (its node, and its box before and after), and said when the sum is over,
    // so a failure names the element (the coordinator's ask, 17 December).
    const w = window as unknown as { __cls: number; __shifts: string[] };
    w.__shifts = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries() as unknown as Array<{ value: number; startTime: number; hadRecentInput: boolean; sources?: Array<{ node?: Node | null; previousRect: DOMRectReadOnly; currentRect: DOMRectReadOnly }> }>) if (!e.hadRecentInput) { w.__cls += e.value; w.__shifts.push(`${e.value.toFixed(4)} at ${Math.round(e.startTime)} ms: ${(e.sources ?? []).map((s) => { const n = s.node as Element | null; const what = n && n.nodeType === 1 ? `${n.nodeName.toLowerCase()}${n.id ? '#' + n.id : ''}${n.classList?.length ? '.' + [...n.classList].join('.') : ''}` : '(text)'; return `${what} y ${Math.round(s.previousRect.y)}->${Math.round(s.currentRect.y)} h ${Math.round(s.previousRect.height)}->${Math.round(s.currentRect.height)}`; }).join('; ')}`); } }).observe({ type: 'layout-shift', buffered: true });
  });
  const page = await ctx.newPage();
  const html = await (await page.request.get('/?by=genus')).text(); // round 102: the catalogue's address; the bare `/` is the front page
  expect(html).toContain('id="welcome-after"'); // base: drawn only once the collection had opened
  await page.goto('/?by=genus'); await ready(page); // round 102: the catalogue's address; the bare `/` is the front page
  await expect(page.locator('#welcome-after')).toBeVisible();
  await expect(page.locator('#welcome')).toHaveCount(0);
  await goneQuiet(page, 1_500); // a negative, read once the page has gone quiet (helpers/settled.ts): every shift is made
  const shifts = await page.evaluate(() => { const w = window as unknown as { __cls: number; __shifts: string[] }; return { __cls: w.__cls, __shifts: w.__shifts }; });
  expect(shifts.__cls, shifts.__shifts.join(' | ')).toBeLessThan(0.01); // base: 0.039 at 390
  await ctx.close();
});
