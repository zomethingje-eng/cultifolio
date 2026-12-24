/**
 * Round 214 (the owner's rule of 6 December 2026, b; docs/REVIEW-ROUND-214.md). No control a visitor may tap in the
 * first second depends on the page having started. With JavaScript off, as a tap before the start finds them, at 390 and
 * 1280 px, proves:
 *
 * 1. More, in the top bar (1280) and in the phone's tab bar (390), is a disclosure that opens on a tap and holds the
 *    menu's links, Settings among them.
 * 2. A term's tip is a link to its glossary entry, and the entry is there.
 * 3. A figure's name in the six (Cold) is a link to its panel, whose summary opens it.
 * 4. "Add to wanted" (Follow until round 221) is a link to /plants?want=<slug>#wanted; Compare a link to /compare?s=<slug>; Share card is hidden
 *    with scripts off (round 219's noscript rule), and a term's link keeps its look. 12: with scripts on but not yet
 *    started, Share card is inert in its room and named "not ready yet" (the one recorded exception).
 * 5. °F is a form sent to /api/units: the page comes back drawn in °F with the cookie set; °C puts it back. 5b: the
 *    route sets that cookie only, and a foreign return address (another host, `//`, `/\`, `/.//`) goes to the front page.
 * 6. The front page's "See the example collection" is a link to /plants?example=1; the catalogue's A–Z on a phone is a
 *    link to the letter index, shown when it is the target.
 * 7. Filters on /browse at 390 is a link to the rail, shown when it is the target, and the rail's form is there.
 *
 * With JavaScript, proves:
 * 8. /plants?want=<slug> adds the species to the wanted list once and says so, the address losing `want` (a reload adds
 *    nothing); Undo takes it off again.
 * 9. /plants?example=1 enters the example, and the address loses `example`.
 * 10. More opened before the page starts is the menu, open, once it has started.
 * 11. A catalogue letter followed before the start (the server's window at W) keeps W under the bar once the page has
 *     started and the rows before W have come in above it. On cc04fae with this test: W 75 px low (240 against under 200;
 *     merge6's gate e, smoke-3:1335), the padding dropped before the scroll was corrected.
 *
 * On cc04fae: 1, 2, 3, 4, 5, 6 and 7 FAILED (buttons that did nothing with JavaScript off; the switch hidden); 8 and 9
 * FAILED (the addresses were not read); 5b FAILED (no route); 10 FAILED (no disclosure).
 */
import { test, expect, type Browser, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { NO_STATE } from './helpers/folds';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });
// The phone's controls (More's tab, A–Z, Filters) are tagged @phone at 390 so the phone projects run them too; their
// JavaScript-off context sets its own width, so they test the same page in each engine.

const SPECIES = '/species/copiapoa-cinerea';

async function off(browser: Browser, base: string, width: number): Promise<{ p: Page; close: () => Promise<void> }> {
  const ctx = await browser.newContext({ javaScriptEnabled: false, storageState: NO_STATE, serviceWorkers: 'block', locale: 'en-GB', baseURL: base, viewport: { width, height: 844 } });
  const p = await ctx.newPage();
  return { p, close: () => ctx.close() };
}
const base = (page: Page) => new URL(page.url()).origin;

for (const width of [390, 1280]) {
  test.describe(`r214b with JavaScript off at ${width}`, () => {
    test.beforeEach(async ({ page }) => { await page.goto('/about'); });

    test(`1: More opens without the page started (${width})${width < 901 ? ' @phone' : ''}`, async ({ browser, page }) => {
      const { p, close } = await off(browser, base(page), width);
      try {
        await p.goto('/about'); // JavaScript off, on purpose
        const det = p.locator(width >= 901 ? 'details.bardet' : 'details.tabdet');
        await expect(det).toBeVisible();
        await det.locator('> summary').click();
        await expect(det).toHaveAttribute('open', '');
        const settings = det.locator('.menu-early a[href="/settings"]');
        await expect(settings).toBeVisible();
        await settings.click();
        await expect(p).toHaveURL(/\/settings$/);
      } finally { await close(); }
    });

    test(`2 to 4: a species page's first-screen controls (${width})`, async ({ browser, page }) => {
      const { p, close } = await off(browser, base(page), width);
      try {
        await p.goto(SPECIES); // JavaScript off, on purpose
        // 2: a tip is a link to its glossary entry.
        const tip = p.locator('a.tw:visible').first();
        await expect(tip).toBeVisible();
        const href = await tip.getAttribute('href');
        expect(href).toMatch(/^\/glossary#[\w-]+$/);
        await tip.click();
        await expect(p).toHaveURL(new RegExp(`/glossary#${href!.split('#')[1]}$`));
        await expect(p.locator(`[id="${href!.split('#')[1]}"]`)).toBeAttached();
        // 3: a figure's name lands on its panel, whose summary opens it.
        await p.goto(SPECIES); // JavaScript off, on purpose
        const cold = p.locator('a#six-btn-cold');
        await expect(cold).toHaveAttribute('href', '#six-cold');
        await cold.click();
        await expect(p).toHaveURL(/#six-cold$/);
        const panel = p.locator('details#six-cold');
        await panel.locator('> summary').click();
        await expect(panel).toHaveAttribute('open', '');
        // 4: "Add to wanted" and Compare are links. Share card, which needs the script, is hidden with scripts off (round
        // 219's noscript rule, every type="button" but a term's); its inert room before the start is test 12's.
        await expect(p.locator('a', { hasText: /^Add to wanted$/ }).filter({ visible: true })).toHaveAttribute('href', '/plants?want=copiapoa-cinerea#wanted');
        // The page's own Compare (a.btn); since round 250 each related tile has its own small Compare, a link to its species.
        await expect(p.locator('a.btn', { hasText: /^Compare$/ }).filter({ visible: true })).toHaveAttribute('href', '/compare?s=copiapoa-cinerea');
        await expect(p.locator('.relcell', { has: p.locator('a.reltile[href="/species/copiapoa-humilis"]') }).first().locator('a', { hasText: /^Compare$/ })).toHaveAttribute('href', '/compare?s=copiapoa-humilis');
        await expect(p.locator('.acts2 button', { hasText: 'Share card' }).filter({ visible: true })).toHaveCount(0);
        // A term's link keeps its look with scripts off: round 219's noscript style is for a term's button only.
        expect(await p.locator('a.tw:visible').first().evaluate((e) => getComputedStyle(e).cursor)).toBe('help');
      } finally { await close(); }
    });

    test(`5: °F is a form the server answers (${width})`, async ({ browser, page }) => {
      const { p, close } = await off(browser, base(page), width);
      try {
        await p.goto(SPECIES); // JavaScript off, on purpose
        const sw = p.locator('.htap form.useg');
        await expect(sw).toBeVisible();
        await sw.locator('button[value="us"]').click();
        await expect(p).toHaveURL(new RegExp(`${SPECIES}$`));
        await expect(p.locator('.htap form.useg button[value="us"]')).toHaveAttribute('aria-pressed', 'true');
        const units = async () => (await p.context().cookies()).find((c) => c.name === 'cultifolio.units')?.value;
        expect(await units()).toBe('us');
        await expect(p.locator('main')).toContainText('°F');
        await p.locator('.htap form.useg button[value="metric"]').click();
        await expect(p.locator('.htap form.useg button[value="metric"]')).toHaveAttribute('aria-pressed', 'true');
        expect(await units()).toBe('metric');
      } finally { await close(); }
    });

    test(`6: the front page's example and the catalogue's letters (${width})${width < 901 ? ' @phone' : ''}`, async ({ browser, page }) => {
      const { p, close } = await off(browser, base(page), width);
      try {
        await p.goto('/'); // JavaScript off, on purpose
        await expect(p.locator('a#try-sample-home')).toHaveAttribute('href', '/plants?example=1');
        await p.goto('/?by=genus'); // JavaScript off, on purpose
        const az = p.locator('a.azbtn');
        if (width < 901) {
          await expect(az).toBeVisible();
          await az.click();
          await expect(p).toHaveURL(/#letters$/);
          await expect(p.locator('nav#letters')).toBeVisible();
        } else {
          await expect(p.locator('nav#letters')).toBeVisible();
        }
      } finally { await close(); }
    });

    test(`7: Filters on /browse (${width})${width < 901 ? ' @phone' : ''}`, async ({ browser, page }) => {
      const { p, close } = await off(browser, base(page), width);
      try {
        await p.goto('/browse'); // JavaScript off, on purpose
        const rail = p.locator('#bv-rail');
        if (width < 901) {
          await expect(rail).toBeHidden();
          const f = p.locator('a.filters');
          await expect(f).toBeVisible();
          await f.click();
          await expect(p).toHaveURL(/#bv-rail$/);
        }
        await expect(rail).toBeVisible();
        await expect(rail.locator('form, :scope:is(form)').first()).toBeAttached();
      } finally { await close(); }
    });
  });
}

test.describe('r214b with JavaScript', () => {
  test('5b: /api/units sets the units only, and goes back to this site only', async ({ page }) => {
    const ask = (back: string) => page.request.get(`/api/units?units=us&back=${encodeURIComponent(back)}`, { maxRedirects: 0 });
    const home = await ask('/species/copiapoa-cinerea');
    expect(home.status()).toBe(303);
    expect(home.headers()['location']).toBe('/species/copiapoa-cinerea');
    const cookies = (home.headersArray().filter((h) => h.name.toLowerCase() === 'set-cookie')).map((h) => h.value);
    expect(cookies).toHaveLength(1);
    expect(cookies[0]).toMatch(/^cultifolio\.units=us;/);
    for (const foreign of ['https://evil.example/', '//evil.example/', '/\\evil.example', '/.//evil.example']) {
      const r = await ask(foreign);
      expect(r.status(), foreign).toBe(303);
      expect(r.headers()['location'], foreign).toBe('/');
    }
    const bad = await page.request.get('/api/units?units=kelvin&back=/', { maxRedirects: 0 });
    expect(bad.headersArray().some((h) => h.name.toLowerCase() === 'set-cookie')).toBe(false);
  });

  test('8: "Add to wanted" followed before the start lands on the wanted list once, with an Undo', async ({ page }) => {
    await page.goto('/plants?want=copiapoa-cinerea#wanted'); await ready(page);
    const said = page.locator('#want-added');
    await expect(said).toContainText('Added Copiapoa cinerea to your wanted list.', { timeout: 20_000 });
    await expect(page).toHaveURL(/\/plants#wanted$/);
    await expect(page.locator('#wanted')).toContainText('Copiapoa cinerea');
    await page.reload(); await ready(page);
    await expect(page.locator('#wanted')).toContainText('Copiapoa cinerea');
    await expect(page.locator('#want-added')).toHaveCount(0);
    // Again from the address: said as already there, not added twice.
    await page.goto('/plants?want=copiapoa-cinerea'); await ready(page);
    await expect(page.locator('#want-added')).toContainText('already on your wanted list');
  });

  test('8b: Undo takes it off again', async ({ page }) => {
    await page.goto('/plants?want=copiapoa-cinerea'); await ready(page);
    await expect(page.locator('#want-added')).toContainText('Added Copiapoa cinerea', { timeout: 20_000 });
    await page.locator('#want-undo').click();
    await expect(page.locator('#want-added')).toContainText('Took Copiapoa cinerea off your wanted list');
    await page.reload(); await ready(page);
    await expect(page.locator('#wanted')).toHaveCount(0);
  });

  test('9: the example followed before the start is entered once the page starts', async ({ page }) => {
    await page.goto('/plants?example=1'); await ready(page);
    await expect(page.locator('html[data-demo]')).toBeAttached({ timeout: 20_000 });
    await expect(page).toHaveURL(/\/plants$/);
  });

  test('11: a letter tapped before the start stays under the bar once the rows before it fill in (@phone)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    let release!: () => void;
    const held = new Promise<void>((r) => { release = r; });
    await page.goto('/?by=genus'); await ready(page);
    await page.route('**/_app/immutable/**/*.js', async (route) => { await held; await route.continue(); });
    await page.locator('.letters a', { hasText: 'W' }).evaluate((a) => (a as HTMLAnchorElement).href).then((href) => page.goto(href, { waitUntil: 'commit' })); // before the start, on purpose
    await page.locator('#l-W').waitFor();
    release();
    await ready(page);
    // The rows before W come in above it once the page has started; W stays where the browser put it, under the bar.
    await expect(page.locator('.rows h2.letter').first()).not.toHaveAttribute('id', 'l-W', { timeout: 10_000 });
    // Round 243's gate a (phone-webkit, first try): the poll timed out with no figures. It now says where W and the bar
    // were last, and the page's scroll, so a second sighting names its cause (docs/GATE-FAILURES.md).
    let last = '';
    await expect.poll(async () => {
      const bar = (await page.locator('.stickyhead .toolrow').boundingBox())!;
      const h = (await page.locator('#l-W').boundingBox())!;
      const sy = await page.evaluate(() => `scrollY ${Math.round(window.scrollY)} of ${document.documentElement.scrollHeight - window.innerHeight}, first row ${document.querySelector('.rows h2.letter')?.id}`);
      last = `W at ${h.y.toFixed(1)}, the bar's foot at ${(bar.y + bar.height).toFixed(1)}; ${sy}`;
      return h.y >= bar.y + bar.height - 1 && h.y < bar.y + bar.height + 40;
    }, { timeout: 10_000, message: 'W under the bar' }).toBe(true).catch((e: Error) => { throw new Error(`${e.message}
  last read: ${last}`); });
  });

  test('12: Share card before the start is inert in its room and named not ready; once started, the button', async ({ page }) => {
    let release!: () => void;
    const held = new Promise<void>((r) => { release = r; });
    await page.route('**/_app/immutable/**/*.js', async (route) => { await held; await route.continue(); });
    await page.goto('/species/copiapoa-cinerea', { waitUntil: 'commit' }); // before the start, on purpose
    const early = page.locator('.lead .acts').getByRole('button', { name: /^Share card\s*, not ready yet$/ }); // the other row's is a phone's (r383)
    await expect(early).toBeVisible();
    await expect(early).toHaveAttribute('aria-disabled', 'true');
    release();
    await ready(page);
    const share = page.getByRole('button', { name: 'Share card', exact: true });
    await expect(share).toBeVisible();
    await expect(share).not.toHaveAttribute('aria-disabled', 'true');
  });

  test('10: More opened before the start is the menu once started', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 844 });
    let release!: () => void;
    const held = new Promise<void>((r) => { release = r; });
    await page.route('**/_app/immutable/**/*.js', async (route) => { await held; await route.continue(); });
    await page.goto('/about', { waitUntil: 'commit' }); // before the start, on purpose
    await page.locator('details.bardet > summary').click();
    await expect(page.locator('details.bardet')).toHaveAttribute('open', '');
    release();
    await ready(page);
    await expect(page.locator('#menu')).toBeVisible();
    await expect(page.locator('details.bardet')).toHaveCount(0);
  });
});
