/**
 * Round 198 (docs/REVIEW-ROUND-198.md; the review hand-off's round 72, "Finding your way", and 72.13). Proves, as served:
 *
 * 1. More holds Growers, and in its About row (round 450) the about pages' first four, "All about pages" and the glossary; the footer leads
 *    with Growers and Guides and then lists the about pages in the row's order; "All about pages" lands on the row.
 * 2. /glossary heads its groups, holds a dotted word's entry, and a tip's "More" opens it there; /about/how#glossary points
 *    to it; /about/posting draws the about pages' row.
 * 3. /spaces, /batches, /species and /about/changes land on /places, /propagation, /browse and /changes.
 * 4. Each page's kicker is its section's name; the front page's title and the footer say the site's short form.
 *
 * On dc33561: 1 FAILED (no Growers in More; the footer began with About); 2 FAILED (/glossary a 404); 3 FAILED (four 404s);
 * 4 FAILED (the kicker read "Cultifolio" on /plants, /today and /growers).
 */
import { test, expect, type Page } from '@playwright/test';
import { ABOUT_PAGES } from '../../src/lib/ui/about-pages';
import { SITE_SHORT, SITE_TITLE } from '../../src/lib/ui/site-words';
import { menuGroup } from './helpers/menu';

test.use({ locale: 'en-GB' });
async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

test('r198b 1: More, the footer and the about pages\' row, one list @phone', async ({ page }) => {
  await page.goto('/about'); await ready(page);
  // The header's Menu on a desktop, the tab bar's More on a phone: the one drawn.
  await page.getByRole('button', { name: /^(Menu|More menu)$/ }).filter({ visible: true }).first().click();
  await expect(page.locator('#menu')).toBeVisible();
  // Round 450: five rows, the about pages in the last one.
  await expect(page.locator('#menu > :is(a, details.mgroup)').locator('xpath=self::a | self::details/summary')).toHaveText(['Find a plant', 'Your plants', 'Growers', 'Settings', 'About']);
  await menuGroup(page, 'About');
  expect((await page.locator('#menu details[open] > a').allInnerTexts()).map((s) => s.trim())).toEqual(['About Cultifolio', 'How it is made', 'The data', 'Privacy', 'All about pages', 'Glossary', 'Source']);
  await page.keyboard.press('Escape');
  const foot = (await page.locator('footer .links1 a').allInnerTexts()).map((s) => s.trim());
  const want = ['Growers', "Growers' guides", ...ABOUT_PAGES.flatMap((a) => (a.id === 'changes' ? [a.label, 'Feed'] : [a.label])), 'Glossary', 'Compare species']; // round 271: the repository is the licence line's "Source code"
  expect(foot).toEqual(want);
  await expect(page.locator('#about-pages a')).toHaveText(ABOUT_PAGES.map((a) => a.label));
  await expect(page.locator('footer p.made')).toContainText(SITE_SHORT);
});

test('r198b 2: the glossary at its own address, the tips leading to it', async ({ page }) => {
  await page.goto('/glossary'); await ready(page);
  await expect(page).toHaveTitle(/^Glossary/);
  await expect(page.locator('article.glossary h2')).toHaveText(['On a species page', 'What a source answered', 'Names', 'Records and ranges', 'Your plants', 'Sync', 'Growers', 'The server']);
  await expect(page.locator('article.glossary dt')).toHaveCount(60); // round 257 (OUTSIDE 100): the wild record; rounds 276 to 278 (UX-4): the IUCN Red List, biome, ecoregion, type specimen; round 326: the soil temperature; round 346: seed dormancy
  await expect(page.locator('#term-cold-floor dt')).toHaveText('Cold floor');
  await page.goto('/about/how'); await ready(page);
  await expect(page.locator('#glossary + p.sum a')).toHaveAttribute('href', '/glossary');
  await page.goto('/about/posting'); await ready(page);
  await expect(page.locator('#about-pages a[aria-current="page"]')).toHaveText('Posting terms');
  await expect(page.locator('.phead .kick')).toHaveText('About');
});

test('r198b 3: the four addresses redirect, a tail and a query kept', async ({ request }) => {
  for (const [from, to] of [['/spaces', '/places'], ['/spaces/abc?edit=1', '/places/abc?edit=1'], ['/batches', '/propagation'], ['/batches/new?loc=x', '/propagation/new?loc=x'], ['/species', '/browse'], ['/species?f=cactaceae', '/browse?f=cactaceae'], ['/about/changes', '/changes']]) {
    const r = await request.get(from, { maxRedirects: 0 });
    expect(r.status(), from).toBe(301);
    expect(r.headers()['location'], from).toBe(to);
  }
  // A species page is not moved.
  expect((await request.get('/species/copiapoa-cinerea', { maxRedirects: 0 })).status()).toBe(200);
});

test('r198b 4: each page\'s kicker its section\'s; the title the short form', async ({ page }) => {
  for (const [path, kick] of [['/plants', 'My plants'], ['/today', 'My plants'], ['/places', 'My plants'], ['/growers', 'Growers'], ['/guides', 'Growers'], ['/glossary', 'About'], ['/about/corrections', 'About']]) {
    await page.goto(path); await ready(page);
    await expect(page.locator('.phead .kick').first(), path).toHaveText(kick);
  }
  await page.goto('/'); await ready(page);
  await expect(page).toHaveTitle(SITE_TITLE);
});
