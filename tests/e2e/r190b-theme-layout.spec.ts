/**
 * Round 190 (docs/REVIEW-ROUND-190.md; the review hand-off's round 76, the theme and the layout, and track A's batch 6
 * items left to the layout), in the browser. Proves:
 *
 * 1. A tool page's section titles are 18 px (17 where the section folds), 600, sentence case, in the ink, whether or not
 *    the section folds; no heading on it is 12 px capitals (76.1).
 * 2. A move between pages that takes more than 150 ms shows a 2 px bar at the top of the window, main is busy and the
 *    tile pressed is marked; all of it goes when the page is drawn (76.2, 76.5).
 * 3. The species page's Compare with, months and Chart or Table, and the units, are joined controls at 8 px, the choice
 *    filled with the ink; Plants, Spaces and Batches are page tabs, underlined (76.7).
 * 4. A field outside a form's .field is the site's (1 px, 8 px corner, 36 px), and .linkish is one quiet button (76.4).
 * 5. In the dark theme a card is lighter than the sunk band (76.13).
 * 6. A paragraph on a tool page is at most 72 characters wide, the footer's sources line at most 90 (76.14).
 * 7. On a phone each footer link and its dot are one unit, so no line starts with a dot; Feed beside Changes, and the
 *    changes' feed named once in every page's head (76.21; batch 6, 1 and 2).
 * 8. A hover on a browse tile underlines its name only (76.22).
 * 9. The cold-night bar can be put away where it stands (batch 6, 4).
 * 10. More offers Install where the browser does (batch 6, 3).
 * 11. A genus page's name is 44 px, the genus list's title 32 (76.20).
 *
 * On 015a00c (its theme.css and +layout.svelte as on 941092c): 1 FAILED (12 px capitals in the muted ink); 2 FAILED
 * (no bar, no busy mark); 3 FAILED (separate 3 px boxes;
 * a 20 px .seg; a raised tab on a grey track); 4 FAILED (the browser's 2 px inset field); 5 FAILED (#1d201e on #1d201e);
 * 6 FAILED (a Settings paragraph over 1,000 px wide); 7 FAILED (a dot starting the second line; no Feed; the feed named
 * on /changes only); 8 FAILED (every line underlined); 9 FAILED (no Put away on the bar); 10 FAILED (no Install in More);
 * 11 FAILED (40 px and 34 px).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

const plants = (n: number): Row[] => {
  const rows: Row[] = [['location', 'gh', 'name', 'Bench']];
  for (let i = 1; i <= n; i++) rows.push(['accession', `t${i}`, 'acc', `2026-${String(i).padStart(4, '0')}`], ['accession', `t${i}`, 'taxonName', 'Copiapoa cinerea'], ['accession', `t${i}`, 'status', 'growing'], ['accession', `t${i}`, 'nameKind', 'species'], ['accession', `t${i}`, 'locationId', 'gh']);
  return rows;
};
/** The ink as the page computes it. */
const ink = (page: Page) => page.evaluate(() => { const e = document.createElement('span'); e.style.color = 'var(--ink)'; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c; });

test('r190b 1: a tool page\'s section titles are 18 px, the serif at 400 (round 268), sentence case, in the ink; none in 12 px capitals', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await inject(page, plants(1), Date.now() - 86_400_000, 'r190bbbbbbbbbbb1');
  await page.goto('/plants/2026-0001'); await ready(page);
  await expect(page.locator('main .secrule h2').first()).toBeVisible();
  const want = await ink(page);
  const heads = await page.locator('main h2, main h3, main h4').evaluateAll((els) => els.filter((e) => (e as HTMLElement).offsetParent !== null).map((e) => { const c = getComputedStyle(e); return { t: e.textContent!.trim().slice(0, 30), size: c.fontSize, weight: c.fontWeight, tt: c.textTransform, color: c.color, fold: !!e.closest('summary'), sec: !!e.closest('.secrule') }; }));
  expect(heads.filter((h) => h.size === '12px' && h.tt === 'uppercase'), JSON.stringify(heads)).toEqual([]);
  const secs = heads.filter((h) => h.sec);
  expect(secs.length).toBeGreaterThan(3);
  for (const h of secs) {
    expect(h.size, h.t).toBe(h.fold ? '17px' : '18px');
    expect([h.weight, h.tt, h.color], h.t).toEqual(['400', 'none', want]); // round 268 (UX-5 2.2): section heads in the serif at 400
  }
});

test('r190b 2: a slow move shows the bar, marks main busy and the tile pressed; a drawn page has none of it', async ({ page }) => {
  let hold = true;
  await page.route(/\/species\/copiapoa-cinerea\/__data\.json/, async (r) => { if (hold) await new Promise((x) => setTimeout(x, 2500)); await r.continue(); });
  await page.goto('/genus/copiapoa'); await ready(page);
  await expect(page.locator('#navbar')).toHaveCount(0);
  await page.locator('ul.tiles a[href="/species/copiapoa-cinerea"]').click();
  await expect(page.locator('#navbar')).toBeVisible({ timeout: 2000 });
  expect(await page.locator('#navbar').evaluate((e) => [getComputedStyle(e).height, getComputedStyle(e).top])).toEqual(['2px', '0px']);
  await expect(page.locator('main')).toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('[data-pressed]')).toHaveCount(1);
  await expect(page).toHaveURL(/\/species\/copiapoa-cinerea$/, { timeout: 10_000 });
  hold = false;
  await expect(page.locator('#navbar')).toHaveCount(0);
  await expect(page.locator('main')).not.toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('[data-pressed]')).toHaveCount(0);
});

test('r190b 3: the joined controls at 8 px with the choice in the ink; the collection\'s page tabs underlined', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const want = await ink(page);
  for (const g of await page.locator('.yps:visible').all()) {
    expect(await g.evaluate((e) => getComputedStyle(e).borderTopLeftRadius)).toBe('8px');
    expect(await g.evaluate((e) => getComputedStyle(e).columnGap)).toBe('0px');
  }
  const on = page.locator('.yps:visible button[aria-pressed="true"]').first();
  await expect(on).toHaveCSS('background-color', want);
  await expect(page.locator('.useg').first()).toHaveCSS('border-top-left-radius', '8px');
  await page.goto('/plants'); await ready(page);
  const tab = page.locator('.cswitch a.on');
  await expect(tab).toHaveText(/^Plants/);
  await expect(tab).toHaveCSS('border-bottom-width', '2px');
  await expect(tab).toHaveCSS('border-bottom-color', want);
  await expect(tab).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

test('r190b 4: a field outside a form is the site\'s; .linkish is one quiet button', async ({ page }) => {
  await page.goto('/settings'); await ready(page);
  const f = page.locator('#site-town-q');
  await expect(f).toBeVisible();
  expect(await f.evaluate((e) => { const c = getComputedStyle(e); return [c.borderTopWidth, c.borderTopStyle, c.borderTopLeftRadius, e.getBoundingClientRect().height >= 36]; })).toEqual(['1px', 'solid', '8px', true]);
  const l = await page.evaluate(() => { const b = document.createElement('button'); b.className = 'linkish'; b.textContent = 'x'; document.querySelector('main')!.appendChild(b); const c = getComputedStyle(b); const out = [c.backgroundColor, c.borderTopWidth, c.paddingLeft, c.textDecorationLine]; b.remove(); return out; });
  expect(l).toEqual(['rgba(0, 0, 0, 0)', '0px', '0px', 'underline']);
});

test('r190b 5: in the dark theme a card is lighter than the sunk band', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/about'); await ready(page);
  const [card, sunk] = await page.evaluate(() => ['var(--card-bg)', 'var(--sunk)'].map((v) => { const e = document.createElement('div'); e.style.background = v; document.body.appendChild(e); const c = getComputedStyle(e).backgroundColor; e.remove(); return c; }));
  expect(card).toBe('rgb(27, 31, 28)'); // round 268's dark card, #1b1f1c, over the sunk band's #181b19
  expect(card).not.toBe(sunk);
});

test('r190b 6: a tool page\'s paragraphs keep to 72 characters, the footer\'s sources to 90', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/settings'); await ready(page);
  const over = (sel: string, n: number) => page.locator(sel).evaluateAll((els, n) => els.filter((e) => (e as HTMLElement).offsetParent !== null).map((e) => { const c = getComputedStyle(e); const cv = document.createElement('canvas').getContext('2d')!; cv.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; const ch = cv.measureText('0').width; return { t: e.textContent!.slice(0, 40), w: e.getBoundingClientRect().width, max: n * ch + 1 }; }).filter((x) => x.w > x.max), n);
  const p = await page.locator('main p').count();
  expect(p).toBeGreaterThan(2);
  expect(await over('main p', 72)).toEqual([]);
  expect(await over('footer.credits p', 90)).toEqual([]);
});

test('r190b 7: on a phone each footer link is whole on its line, no dot strands; Feed beside Changes; the feed named once in every head', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/about'); await ready(page);
  const links = page.locator('footer.credits .links1');
  await expect(links.locator('a')).toHaveText(['Growers', 'Guides', 'About', 'How it is made', 'The data', 'Privacy', 'Questions', 'Corrections', 'Changes', 'Feed', 'Formats', 'Posting terms', 'Glossary', 'Compare species', 'Source']); // round 198: Growers and Guides first, then the about pages' one list
  await expect(links.locator('a', { hasText: 'Feed' })).toHaveAttribute('href', '/changes.atom');
  // more than one line at 390, and each link on one line; round 260 (the UX hand-off's 94.3): no dot at all, so none strands
  const lines = await links.evaluate((p) => {
    const units = [...p.querySelectorAll('a')];
    const tops = new Set(units.map((u) => Math.round(u.getBoundingClientRect().top)));
    return { tops: tops.size, broken: units.filter((u) => u.getClientRects().length > 1).map((u) => u.textContent) };
  });
  expect(lines.tops).toBeGreaterThan(1);
  expect(lines.broken).toEqual([]);
  expect(await links.innerText()).not.toContain('·');
  for (const at of ['/about', '/species/copiapoa-cinerea', '/changes']) {
    await page.goto(at); await ready(page);
    await expect(page.locator('link[rel=alternate][type="application/atom+xml"]')).toHaveCount(1);
  }
});

test('r190b 8: a hover on a browse tile underlines its name only', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/browse'); await ready(page);
  const a = page.locator('ul.tiles a').first();
  await a.hover();
  await expect(a).toHaveCSS('text-decoration-line', 'none');
  await expect(a.locator('.nm')).toHaveCSS('text-decoration-line', 'underline');
  await expect.poll(() => a.locator('.nm').evaluate((e) => getComputedStyle(e).textDecorationColor)).not.toBe('rgba(0, 0, 0, 0)');
  for (const m of await a.locator('.meta').all()) await expect(m).toHaveCSS('text-decoration-line', 'none');
});

function forecast(nights: Array<[number, number]>) {
  const now = Date.now();
  const days = nights.map(([d, tmin]) => { const date = new Date(now + d * 86_400_000).toISOString().slice(0, 10); return { date, tmin, tmax: tmin + 8, precipMm: 0, steps: 24, tminAt: `${date}T11:00:00Z` }; });
  const firstFrost = days.find((x) => x.tmin <= 0)?.date;
  const risk = { level: 'frost', text: `Frost forecast: −1.5 °C around 06:00 Monday solar time (${firstFrost}, MET Norway).` };
  return { lat: 40.38, lon: -80.05, forecast: { source: 'met.no', fetched: new Date(now).toISOString(), days, hoursCovered: 216, offsetH: -5, firstFrost }, alerts: [], alertsStatus: 'none', risk, attribution: ['Forecast data from MET Norway (CC BY 4.0)'] };
}

test('r190b 9: the cold-night bar is put away where it stands, and stays away for that night', async ({ page }) => {
  await page.route(/\/api\/forecast/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(forecast([[1, -1.5]])) }));
  await page.goto('/plants'); await ready(page);
  await page.evaluate(() => { localStorage.setItem('cultifolio.frost.site', JSON.stringify({ lat: 40.38, lon: -80.05, name: 'Home' })); sessionStorage.clear(); });
  await inject(page, plants(1), Date.now() - 86_400_000, 'r190bbbbbbbbbbb9');
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('#frostbar')).toContainText('Frost forecast');
  await page.locator('#frostbar-away').click();
  await expect(page.locator('#frostbar')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('cultifolio.frostAway'))).toBe('-1.5');
  await page.goto('/places'); await ready(page);
  await expect(page.locator('.cswitch')).toBeVisible();
  await expect(page.locator('#frostbar')).toHaveCount(0);
});

test('r190b 10: More offers Install where the browser does', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/about'); await ready(page);
  await page.evaluate(() => window.dispatchEvent(new Event('beforeinstallprompt')));
  await page.locator('#topbar button.menubtn').click();
  await expect(page.locator('#menu #menu-install')).toHaveText('Install the app');
});

test('r190b 11: the display sizes are folded: a genus name 44 px, the genus list\'s title 32', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/genus/copiapoa'); await ready(page);
  await expect(page.locator('main .h1').first()).toHaveCSS('font-size', '44px');
  await page.goto('/genus'); await ready(page);
  await expect(page.locator('main .h1').first()).toHaveCSS('font-size', '32px');
});
