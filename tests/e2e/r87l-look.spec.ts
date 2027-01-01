/**
 * Round eighty-seven, the look (DESIGN-87, the owner's choice of 7 November): the faces, the tokens in both themes, the
 * top bar's search and "/", the four-place tab bar with More, the owner's footer, the front page's lead figure and its
 * trail, and the species page's trail and facts. Each fails on the base (r86 head), which had none of them.
 */
import { test, expect, type Page } from '@playwright/test';
import { NO_STATE } from './helpers/folds';
import { menuGroup } from './helpers/menu';

test.use({ serviceWorkers: 'block' });
async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached', timeout: 60_000 }); }
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
async function noThirdParty(page: Page) { await page.route(/img\.cultifolio\.com|inaturalist|wikimedia|staticflickr|api\.gbif\.org/, (r) => (r.request().resourceType() === 'image' ? r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }) : r.abort())); }

/** WCAG's contrast of two computed colours. */
const contrast = (a: number[], b: number[]) => {
  const lum = (c: number[]) => { const [r, g, bl] = c.map((x) => x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const tokens = (page: Page) => page.evaluate(() => {
  const cs = getComputedStyle(document.documentElement);
  const hex = (n: string) => { let v = cs.getPropertyValue(n).trim(); if (v.length === 4) v = '#' + [...v.slice(1)].map((c) => c + c).join(''); return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)); };
  return Object.fromEntries(['--bg', '--ink', '--ink2', '--mut', '--link', '--hov', '--edge', '--field', '--sunk'].map((n) => [n, hex(n)]));
});

test('r87 look 1: the text is Source Sans 3, a scientific name Source Serif 4 italic, and the first screen\'s faces are preloaded, from this site', async ({ page, request }) => {
  await noThirdParty(page);
  const fonts: string[] = [];
  page.on('request', (r) => { if (/\.woff2(\?|$)/.test(r.url())) fonts.push(r.url()); });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await page.evaluate(() => document.fonts.ready);
  const f = await page.evaluate(() => ({ body: getComputedStyle(document.body).fontFamily, name: getComputedStyle(document.querySelector('h1.sci .sciname i')!).fontFamily, style: getComputedStyle(document.querySelector('h1.sci .sciname i')!).fontStyle, auth: getComputedStyle(document.querySelector('h1.sci .auth')!).fontFamily, loaded: [...document.fonts].filter((x) => x.status === 'loaded').map((x) => x.family.replace(/"/g, '')) }));
  expect(f.body).toMatch(/^"?Source Sans 3"?,/);
  expect(f.name).toMatch(/^"?Source Serif 4"?,/);
  expect(f.style).toBe('italic');
  expect(f.auth).toMatch(/^"?Source Sans 3"?,/); // the author, as a rank word, upright in the text face
  expect(f.loaded).toContain('Source Sans 3');
  expect(f.loaded).toContain('Source Serif 4');
  for (const u of fonts) expect(new URL(u).origin).toBe(new URL(page.url()).origin);
  const html = await (await request.get('/species/copiapoa-cinerea')).text();
  // Round 387: the headings' and the names' faces with the text's, since a face that comes late is not drawn on that page.
  expect(html.match(/<link rel="preload" as="font"[^>]*>/g)).toEqual([expect.stringMatching(/source-sans-3-latin-wght-normal/), expect.stringMatching(/source-serif-4-latin-400-normal/), expect.stringMatching(/source-serif-4-latin-400-italic/)]);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`r87 look 2: the tokens are the plan's in ${scheme}, every text pair at 4.5:1 or more and a field's edge at 3:1`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/about/how'); await ready(page);
    const t = await tokens(page);
    expect(t['--bg']).toEqual(scheme === 'light' ? [0xff, 0xff, 0xff] : [0x13, 0x16, 0x14]); // round 417's white (round 268's paper before it), and round 268's dark ground
    expect(t['--link']).toEqual(scheme === 'light' ? [0x1d, 0x5c, 0x45] : [0x7f, 0xca, 0xa8]); // round 268's dark link
    for (const fg of ['--ink', '--ink2', '--mut', '--link', '--hov']) for (const bg of ['--bg', '--field', '--sunk']) expect(contrast(t[fg], t[bg]), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    for (const bg of ['--bg', '--field']) expect(contrast(t['--edge'], t[bg]), `--edge on ${bg}`).toBeGreaterThanOrEqual(3);
    // No card and no shadow: a block of figures is its rules.
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--sh').trim())).toBe('none');
  });
}

test('r87 look 3: "/" puts the cursor in the search, never while a field is being typed in', async ({ page }) => {
  await noThirdParty(page);
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const box = page.locator('#topbar .site-search input');
  await expect(box).toBeVisible();
  await expect(page.locator('#topbar .site-search kbd')).toBeVisible(); // the hint, where there is a keyboard
  await page.locator('body').press('/');
  await expect(box).toBeFocused();
  await expect(box).toHaveValue('');
  // Typing in a field: "/" is a character there.
  await box.fill('Copiapoa');
  await page.goto('/plants/new'); await ready(page);
  await page.locator('#species-name').click();
  await page.keyboard.type('a/b');
  await expect(page.locator('#species-name')).toHaveValue('a/b');
  await expect(page.locator('#topbar .site-search input')).not.toBeFocused();
  // On the front page, its own box, which searches the catalogue and the grower's plants.
  await page.goto('/'); await ready(page);
  await expect(page.locator('#topbar .site-search input')).toHaveCount(0); // the bar's search there is the way to the page's box
  await page.locator('body').press('/');
  // Round 104: the front page's large box is the header's engine (SiteSearch), in the page's toolbar.
  await expect(page.locator('main .frontsearch input')).toBeFocused();
});

// Round eighty-seven, the integration: the bar's search is the browse box (r87c), whose Enter opens the row it marks, the
// first by default (r87c search 2), so what was typed reaches the front page's search by the box's last row, "Every
// species matching …", and, with no script, by the form itself, which the box is.
test('r87 look 4: the top bar\'s search opens the front page\'s search for what was typed: its last row, and its form with no script', async ({ page, browser, baseURL }) => {
  await noThirdParty(page);
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await page.locator('#topbar .site-search input').fill('Welwitschia');
  // The answers first (round 260, a first sighting in gate c, 1 in 20 in Firefox): the row is drawn at once and the
  // species rows arrive above it about 0.2 s later, so a click aimed before they land met what moved into its place.
  await expect(page.getByRole('option', { name: /Welwitschia mirabilis/ })).toBeVisible();
  await page.getByRole('option', { name: 'Every species matching “Welwitschia”' }).click();
  await expect(page).toHaveURL(/\/search\?q=Welwitschia$/); // round 184: the results page
  await expect(page.locator('main .frontsearch input')).toHaveValue('Welwitschia');
  await expect(page.locator('#search-hits a').first()).toContainText('Welwitschia mirabilis');
  const bare = await browser.newContext({ javaScriptEnabled: false, storageState: NO_STATE, baseURL, locale: 'en-GB' });
  try {
    const p = await bare.newPage();
    await p.goto('/species/copiapoa-cinerea');
    await p.locator('#topbar .site-search input').fill('Welwitschia');
    await p.locator('#topbar .site-search input').press('Enter');
    await expect(p).toHaveURL(/\/search\?q=Welwitschia$/);
    await expect(p.locator('#search-hits a').first()).toContainText('Welwitschia mirabilis');
  } finally { await bare.close(); }
});

test('r87 look 5: the kbd hint is not drawn under a finger, and the phone has the search as a button @phone-only', async ({ page }) => {
  await noThirdParty(page);
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await expect(page.locator('#topbar .site-search kbd')).toBeHidden();
  const icon = page.getByRole('link', { name: 'Search the reference' });
  await expect(icon).toBeVisible();
  const b = (await icon.boundingBox())!;
  expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(43.5);
});

test('r87 look 6: the tab bar is Reference, My plants, Today and More, and More opens the menu @phone-only', async ({ page }) => {
  await page.goto('/today'); await ready(page);
  await expect(page.locator('#tabbar a:visible')).toHaveText(['Reference', 'My plants', 'Today']);
  await expect(page.locator('#tabbar a[aria-current="page"]')).toHaveText('Today');
  const more = page.locator('#tabbar button.moretab');
  await expect(more).toHaveAccessibleName('More menu');
  await more.click();
  await expect(page.locator('#menu')).toBeVisible();
  await menuGroup(page, 'Your plants'); // round 450
  await expect(page.locator('#menu a[href="/places"]')).toBeVisible();
  await expect(page.locator('#menu a[href="/places"]')).toHaveText('Spaces'); // round 121
  await expect(page.locator('#menu a[href="/propagation"]')).toHaveText('Propagation'); // round 268: Batches renamed
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu')).toHaveCount(0);
  await expect(more).toBeFocused();
  for (const t of await page.locator('#tabbar :is(a, button.moretab)').all()) expect((await t.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});

test('r87 look 7: the footer says what the site is (round 155, the look hand-off 49), then its links as one group @phone', async ({ page }) => {
  await page.goto('/about/how'); await ready(page);
  const f = page.locator('footer.credits');
  await expect(f.locator('.made')).toHaveText('A reference to plants and their native habitats, to inform cultivation, with a private plant record. Every figure names its source and the day it was read. No text about a species is generated.'); // round 198: the site's short form
  // round 190 (track A's batch 6): Feed, the changes' Atom feed, beside Changes
  await expect(f.locator('.links1 a')).toHaveText(['Growers', "Growers' guides", 'About', 'How it is made', 'The data', 'Privacy', 'Questions', 'Corrections', 'Changes', 'Feed', 'Formats', 'Posting terms', 'Glossary', 'Compare species']); // round 198: Growers and Guides first, then the about pages' one list
  // the footer ends near the last link on a phone: no band of empty page under it but the tab bar's own room
  const box = (await f.boundingBox())!, last = (await f.locator('p').last().boundingBox())!;
  expect(box.y + box.height - (last.y + last.height)).toBeLessThan(160);
  await expect(f.locator('a[href="/about"]')).toHaveText('About');
  await expect(f.locator('a[href="https://github.com/zomethingje-eng/cultifolio"]')).toHaveText('Source code'); // round 271: in the licence line
  await expect(f.locator('a[href="/about/privacy"]')).toHaveText('Privacy');
});

test('r87 look 8: the front page leads with one figure from the reference and where it came from @phone', async ({ page }) => {
  await noThirdParty(page);
  await page.goto('/?by=genus'); await ready(page); // round 102: the catalogue's address; the bare `/` is the front page
  const lead = page.locator('section.lead');
  // The fixture's strip leads with Copiapoa cinerea, whose record's lowest night over 40 years is 4.0 °C.
  await expect(lead.locator('h1')).toHaveText('The coldest night on record at a typical spot where Copiapoa cinerea grows wild: 4.0 °C.'); // round 257 (OUTSIDE 100)
  await expect(page.locator('main h1')).toHaveCount(1);
  const rows = lead.locator('table.trail tr');
  await expect(rows.locator('th')).toHaveText(['Records', 'From', 'Temperatures', 'Counted only']);
  await expect(rows.nth(0).locator('td')).toHaveText("352 spots with a wild record, in 40 grid cells, inside Kew's native range (Chile North)");
  await expect(rows.nth(1).locator('td')).toHaveText("GBIF's occurrence search, asked 20 September 2026");
  await expect(rows.nth(2).locator('td')).toHaveText('NASA POWER, daily, over 40 years, at the grid cell of a typical spot; read 20 September 2026'); // round 257 (OUTSIDE 100): the day read; // 'a typical record' until round 225 (84.28)
  await expect(rows.nth(3).locator('a[href="/about/how#records"]')).toHaveText('the rules');
  await expect(lead.locator('.leadmore a[href="/species/copiapoa-cinerea"]')).toContainText('The whole page for Copiapoa cinerea');
  await expect(lead.locator('.leadph a:has(img)')).toHaveAttribute('href', '/species/copiapoa-cinerea'); // round 168: the photograph opens the species too
  // Round 194 (72.19): iNaturalist's mark first, in the species page's words.
  await expect(lead.locator('figcaption')).toHaveText('In cultivation. (c) grower0, CC BY 4.0, via iNaturalist, credit read 20 September 2026');
  // The plain facts, counted from the reference, and the Browse table's counts, each the number its page lists (the
  // review of stage 1, B1: they were the catalogue's groupings, "4" genera where /genus lists the one of two species).
  await expect(page.locator('.factsline')).toContainText('5 plant species, named as Kew\'s World Checklist names them');
  await expect(page.locator('table.browse tr')).toHaveCount(5); // round 250: and the ready-made views
  await expect(page.locator('table.browse tr').nth(2).locator('td').last()).toHaveText('1');
  // Round eighty-seven, the integration: "Grown by someone" is the browse page's filter, with the browse engine's count;
  // the fixture's index counts no cultivated observations, so the row says no number (not counted, never 0).
  const grown = page.locator('table.browse tr').nth(3);
  await expect(grown.locator('a')).toHaveText('Recorded in cultivation (iNaturalist)'); // round 194 (72.17): plain words
  await expect(grown.locator('a')).toHaveAttribute('href', '/browse?grown=1');
  await expect(grown.locator('td').last()).toHaveText('');
  await expect(grown.locator('td.note')).toHaveText('not counted in this build');
  for (const [i, href] of [[0, '/region'], [1, '/family'], [2, '/genus']] as const) await expect(page.locator('table.browse tr').nth(i).locator('a')).toHaveAttribute('href', href);
  // In Fahrenheit for a reader who reads it.
  await page.context().addCookies([{ name: 'cultifolio.units', value: 'us', url: page.url() }]);
  await page.reload(); await ready(page);
  await expect(lead.locator('h1')).toContainText('39.2 °F');
});

test('r87 look 9: the species page has its trail, its other names and its facts, and the figures with their sources (round 156 and 157: the facts in "What it is", the photograph at the left)', async ({ page }) => {
  await noThirdParty(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await expect(page.locator('.spcrumb')).toContainText('Cactaceae › 2 species here in Copiapoa');
  await expect(page.locator('.idcard .also')).toHaveText('Also called Echinocactus cinereus.');
  const facts = page.locator('dl.whatlist');
  await expect(facts.locator('dt')).toHaveText(['Family', 'Described by', 'Native to', 'Life form', 'Group', 'Your plants']);
  await expect(facts.locator('dd').nth(2)).toHaveText("Chile North · Kew's World Checklist, file of 2026-06-04");
  // Each of the six with its label over its figure and its source in short on its face.
  const fig = page.locator('section.hline dl > div').first();
  const [dt, b] = await Promise.all([fig.locator('dt').boundingBox(), fig.locator('dd b').boundingBox()]);
  expect(b!.y).toBeGreaterThan(dt!.y);
  await expect(fig.locator('dd i.src')).toHaveText(/^\d+ yearly lows · NASA POWER$/); // round 358
  // Round 270 (UX-5 4.3, the reviewer's reply 7): from 900 px the photograph heads the left column and the name heads
  // the right, beside it (round 156 had it at the name's left too, in one column).
  const [h1, hero] = await Promise.all([page.locator('h1.sci').boundingBox(), page.locator('.top > .hero').boundingBox()]);
  expect(h1!.x).toBeGreaterThan(hero!.x + hero!.width);
  expect(h1!.y).toBeLessThan(hero!.y + hero!.height / 2);
});

for (const width of [320, 390, 414]) {
  test(`r87 look 10: at ${width} px the front page and a species page do not scroll sideways @phone-only`, async ({ page }) => {
    await noThirdParty(page);
    await page.setViewportSize({ width, height: 800 });
    for (const path of ['/', '/species/copiapoa-cinerea', '/today', '/plants']) {
      await page.goto(path); await ready(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
    }
  });
}
