/**
 * Round sixty-one, agent W: what a stranger sees on the public pages (decisions 8 and 9). The first two are adopted from
 * docs/review-60/tests/visitor-words--pages.spec.ts (both failed on the base of round sixty-one); the rest are this
 * round's: the front page's order and its 2×2 cards, the refusal pills at 320 px and 200% text, the plant number two
 * plants share, and the plain 404.
 *
 * Run against a server already up: PW_REUSE=1 npx playwright test tests/e2e/r61w-pages.spec.ts
 */
import { test, expect, type Page } from '@playwright/test';
import zlib from 'node:zlib';
import { inject } from './helpers/inject';
import { servePhotos } from './r62w-shapes';
import { textSize } from './helpers/text-size';
import { openSix, closeSix } from './helpers/six';

// The service worker is not under test here; once it controls a page its fetches pass by `page.route` (flaky in the first
// deploy's strict run on Windows; round sixty-two).
test.use({ serviceWorkers: 'block' });

async function ready(p: Page) {
  await p.locator('html[data-ready]').waitFor({ state: 'attached' });
}

/** A small solid PNG, so a photograph "loads" with no outside host (the hosts are unreachable from a test). */
function png(w: number, h: number): Buffer {
  const T = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t: string, d: Buffer) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h, 90);
  for (let y = 0; y < h; y++) raw[y * (w * 3 + 1)] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

/* `inject` is the shared helper (./helpers/inject.ts), which writes the arrival order and moves the fold counter (round sixty-two; harness 2, B13). */
const plant = (id: string, no: string, name: string, more: Record<string, string> = {}): Array<[string, string, string, string]> => [['accession', id, 'acc', no], ['accession', id, 'taxonName', name], ['accession', id, 'status', 'growing'], ...Object.entries(more).map(([k, v]) => ['accession', id, k, v] as [string, string, string, string])];

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-GB' });

  test("a species page's photograph shows its credit (author and licence) on a phone, not under the name card (visitor 2)", async ({ page }) => {
    await page.route(/img\.cultifolio\.com|inaturalist|wikimedia|api\.gbif\.org/, (r) => r.fulfill({ status: 200, contentType: 'image/png', body: png(400, 300) }));
    await page.goto('/species/copiapoa-cinerea');
    await ready(page);
    const cred = page.locator('.hero .cred');
    await expect(cred).toContainText('CC BY');
    // On the base: elementFromPoint at the credit's left, middle and right was the .idcard each time (margin -30px over the hero).
    const onTop = await cred.evaluate((c) => {
      const r = c.getBoundingClientRect();
      return [r.left + 4, r.left + r.width / 2, r.right - 4].map((x) => { const e = document.elementFromPoint(x, r.top + r.height / 2); return !!e && (e === c || c.contains(e)); });
    });
    expect(onTop).toEqual([true, true, true]);
  });

  test('the front page on a phone: the lead and the search on the first screen, the rows after the strip, and no chart shipped (decision 9, changed at the merge; round seventy-four; round eighty-seven)', async ({ page }) => {
    const html = await (await page.request.get('/')).text();
    expect(html).not.toMatch(/class="climo[ "]/); // the chart is not in the HTML a phone is sent
    await page.goto('/?by=genus'); // round 102: the catalogue's address; the bare `/` is the front page
    await ready(page);
    const top = async (sel: string) => (await page.locator(sel).first().boundingBox())!.y;
    // The front page's species shown whole went in round seventy-four (the owner's decision 3); the strip's photographs lead to their pages.
    await expect(page.locator('.featured .strip a').first()).toHaveAttribute('href', /\/species\//);
    // Above the search at every width since round seventy-six (the owner's decision; round sixty-three, V4, had drawn a phone's
    // strip after the first rows). The first screen is measured at Safari's page size in r63v-first-screen.spec.ts.
    expect(await top('section.featured:visible')).toBeLessThan(await top('.toolrow .searchbar'));
    // Round eighty-seven (plan D1, DESIGN-87): the first screen is the lead's figure and the top bar's search, which takes
    // the cursor to the catalogue's box; the box and its rows follow the strip.
    expect(await top('section.lead h1')).toBeLessThan(844);
    expect(await top('#topbar .searchicon')).toBeLessThan(844);
    expect(await top('.rows .grow')).toBeGreaterThan(await top('.toolrow .searchbar'));
    // the example first in the welcome line's ways in (round sixty-three, V2)
    const welcome = await page.locator('#welcome').innerText();
    expect(welcome.indexOf('See the example collection')).toBeGreaterThan(-1);
    expect(welcome.indexOf('See the example collection')).toBeLessThan(welcome.indexOf('add your first plant'));
    expect(welcome).toContain('on this device');
  });

  test('Enter on a number two plants share opens the chooser at that number, not one of the two (records 4)', async ({ page }) => {
    await page.goto('/plants'); await ready(page);
    await inject(page, [...plant('r-two-a', '2026-0042', 'Copiapoa cinerea'), ...plant('r-two-b', '2026-0042', 'Copiapoa cinerea', { cultivar: 'B' })], Date.now() - 3_600_000);
    await page.goto('/?view=mine'); await ready(page);
    const box = page.locator('input[type=search]').first();
    await box.fill('2026-0042');
    await expect(page.locator('.plantsfound a')).toHaveCount(2);
    await box.press('Enter');
    await expect(page).toHaveURL(/\/plants\/2026-0042$/);
    // and the species page's "your plants" chips go by id while the number is shared
    await page.goto('/species/copiapoa-cinerea'); await ready(page);
    // The chips are drawn once the collection is open, after hydration: read at once, Safari's engine had none yet
    // (round sixty-four; the all-engines run).
    await expect(page.locator('#you-grow a.accno')).toHaveCount(2);
    const hrefs = await page.locator('#you-grow a.accno').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    expect(hrefs.sort()).toEqual(['/plants/r-two-a', '/plants/r-two-b']);
  });
});

test.describe('desktop', () => {
  test.use({ viewport: { width: 1280, height: 900 }, locale: 'en-GB' });

  // Round seventy-four: the chart this test read stood in the front page's "This is what a species page with a habitat
  // climate shows", which is gone (the owner's decision 3); the same chart on the species page is read instead.
  test('the habitat climate chart names CHELSA where a reader can see it (visitor 3)', async ({ page }) => {
    await page.goto('/species/copiapoa-cinerea');
    await ready(page);
    await page.locator('#one-chart-fold > summary').click(); // round 118: the one chart is folded under the year panel
    const fig = page.locator('figure.climo').first();
    await expect(fig).toBeVisible();
    // On round sixty-one's base the chart's visible text named only NASA POWER; "CHELSA" was in the SVG <desc> alone.
    expect(await fig.evaluate((f) => (f as HTMLElement).innerText)).toMatch(/CHELSA/);
    expect(await fig.evaluate((f) => (f as HTMLElement).innerText)).not.toMatch(/undated/);
  });

  // Round sixty-two (decision 8, outside review A10, B1): the chips sit with the rows they govern. Round seventy-four (the
  // owner's decision 3): the species shown whole after the first rows, with its figures and chart, is gone; the photographs,
  // the search and the first rows stay in that order on a desktop's first screen. On r74base the section was drawn.
  test('the front page: the photographs come first, then the search and the first rows, and no species is shown whole (round seventy-four)', async ({ page }) => {
    await servePhotos(page); // round 271: the photographs answered (the runner refuses outside hosts, and a photograph that did not load is the placeholder)
    await page.goto('/?by=genus'); // round 102: the catalogue's address; the bare `/` is the front page
    await ready(page);
    const box = async (sel: string) => (await page.locator(sel).first().boundingBox())!;
    const search = await box('.toolrow .searchbar'), strip = await box('.featured'), row = await box('.rows .grow');
    // Round eighty-seven (plan D1, DESIGN-87; the integration): the first screen is the lead, its figure and its photograph,
    // then the facts, Browse and "Changed lately" (LookFront), as the phone's test above has it; the strip follows them,
    // still before the search and its rows. With "Changed lately" beside Browse the strip is no longer on the first screen.
    const lead = await box('section.lead h1'), photo = await box('section.lead .leadph img');
    expect(lead.y).toBeLessThan(900);
    expect(photo.y + photo.height).toBeLessThan(900);
    expect(lead.y).toBeLessThan(strip.y);
    expect(strip.y).toBeLessThan(search.y);
    expect(search.y + search.height).toBeLessThanOrEqual(row.y);
    await expect(page.locator('section.feature, #feature-h, .fchart, figure.climo')).toHaveCount(0);
    const html = await (await page.request.get('/')).text();
    expect(html).not.toContain('This is what a species page with a habitat climate shows');
    expect(html).not.toMatch(/class="(climo|fchart|feature)[ "]/);
  });

  test('labels are the figures\' own names on the species page, with every tied month named (visitor 1, 5)', async ({ page }) => {
    await page.goto('/species/copiapoa-cinerea');
    await ready(page);
    // Round 106: the glance cards are gone. "Habitat in short" names its four figures; the chart's description names the
    // warmest months, every tied one; the Climate section's "How" gives the record low.
    const g = page.locator('section.hline');
    // Round 114: the six answers, Cold first.
    await expect(g.locator('dt').first()).toHaveText(/^Cold\b/);
    await expect(await openSix(page, 'cold')).toContainText('1 night in 100 is colder'); // round 358: in the Cold card's sheet
    await closeSix(page, 'cold');
    await expect(page.locator('.climo desc').first()).toContainText('Warmest months January and February, mean daily high'); // round sixty-two (visitor-words 3)
    await expect(page.locator('[data-fold="s-climate"] details.why .whybody').first()).toContainText('absolute minimum 4.0 °C');
    await expect(g.locator('dd', { hasText: /Rain in (an average year|a year, its months added)/ })).toHaveCount(1); // the Rain card's face says it
    await expect(g.locator('dt', { hasText: /^Light\b/ })).toHaveCount(1);
    await expect(g).not.toContainText('in the wild');
    await page.goto('/compare?s=copiapoa-cinerea,copiapoa-humilis');
    await ready(page);
    await expect(page.locator('.rowlab', { hasText: 'Cold floor (1 night in 100)' })).toHaveCount(1);
    await expect(page.locator('.rowlab', { hasText: 'Typical daily high in the warmest month' })).toHaveCount(1);
    await expect(page.locator('.cmp')).not.toContainText('in the wild');
    await expect(page.locator('.row', { hasText: 'Typical daily high in the warmest month' }).locator('.work')).toContainText('Jan and Feb');
  });

  test('a plain 404 says which address, then offers the search (visitor 18)', async ({ page }) => {
    await page.goto('/no-such-page');
    await expect(page.locator('.err')).toContainText('No page at /no-such-page.');
    await expect(page.locator('.err input[type=search]')).toBeVisible();
  });
});

test('at 320 px with 200% text, the refusal pills wrap rather than being cut (a11y 7)', async ({ baseURL }) => {
  const { chromium } = await import('@playwright/test');
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cf-r61w-'));
  fs.mkdirSync(path.join(dir, 'Default'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'Default', 'Preferences'), JSON.stringify({ webkit: { webprefs: { default_font_size: 32, default_fixed_font_size: 26 } } }));
  const ctx = await chromium.launchPersistentContext(dir, { baseURL, locale: 'en-GB', viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}) });
  try {
    const page = ctx.pages()[0] ?? (await ctx.newPage());
    await page.goto('/species/refusia-testii'); await ready(page);
    // The preference first, the layout after: a browser that does not read the profile's text size says nothing about
    // the pills at 200%, and is not a failure of them (round sixty-two; outside review B14).
    const text = await textSize(page, 32); // the profile, or CDP where Windows' bundled Chromium ignores it (round sixty-three; harness H4)
    test.skip(text !== '32px', `preference not applied by this browser (its text is ${text}, not 32px)`);
    const [s, c] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(s).toBeLessThanOrEqual(c);
    // each pill's text is whole inside the pill: nothing clipped
    const cut = await page.locator('.idcard .nc .tok').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > document.documentElement.clientWidth).map((e) => e.textContent));
    expect(cut).toEqual([]);
    await expect(page.locator('.idcard .nc .tok', { hasText: 'Climate not checked' })).toBeVisible();
  } finally {
    await ctx.close();
    fs.rmSync(dir, { recursive: true, force: true }); // the profile made for this test, not one per run left in /tmp (round sixty-two; outside review A)
  }
});
