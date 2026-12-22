/**
 * Round 271 (UX-5 part 3; board 26): the front page rebuilt. Round 360 built it again (Design's hand-off of 22 December
 * 2026, stage 2; tests r360b), so of round 271's nine tests four are left, on what the page still has:
 *
 * 5. The example collection on a device with none: its own figures (12 plants, 4 spaces, the batch S2026-001, 40 sown and
 *    23 up) and the two ways in, under round 360's words.
 * 6. Every kind of page ends with the licence line: "Open source under the GNU AGPL 3.0 · Source code", the licence's
 *    name linking its text and "Source code" the repository (the reviewer's reply 10, choice 2 and its addition: the AGPL
 *    asks that a site's users be offered its source).
 * 7. A photograph that does not load is the placeholder, with its room kept and no credit under it: today's plant's, and
 *    the catalogue address's lead (which says so in words; an 84 px square has no room for them).
 * 8. A photograph whose copy is missing (the host answers 404) is the placeholder too, never an empty box.
 *
 * Gone with what they read: 1 (the hero card, the index and the three parts), 2 (the phone's first screen: r360b 1), 3 (the
 * hero card's own chart and six: r360b 2), 4 (the pair's table: Compare's, r309c 1), 9 (the line under the headline: it
 * keeps its room now by r360b 6).
 */
import { test, expect, type Page } from '@playwright/test';
import { servePhotos } from './r62w-shapes';

test.use({ locale: 'en-GB', serviceWorkers: 'block' });
// The photographs answered, as a reader's would be (the runner refuses outside hosts); r271b 7 refuses them itself, its
// route registered later and so heard first.
test.beforeEach(async ({ page }) => { await servePhotos(page); });
async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

test('r271b 5: My plants on a device with none shows the example\'s own figures and its two ways in', async ({ page }) => {
  await page.goto('/'); await ready(page);
  const mine = page.locator('#front-plants');
  await expect(mine.locator('h2')).toHaveText('See a record with plants in it'); // round 360
  await expect(mine.locator('h2 + p')).toHaveText('An example of 12 plants in 4 spaces. Nothing you do in it is kept.');
  const pv = mine.locator('#front-preview');
  await expect(pv).toHaveAttribute('data-of', 'example');
  await expect(pv.locator('.pvn div')).toHaveText([/^plants\s*12$/, /^spaces\s*4$/, /^seed batch\s*1$/]);
  await expect(pv.locator('.pvrows li')).toHaveCount(3);
  await expect(pv.locator('.pvrows li').last()).toContainText('S2026-001');
  await expect(pv.locator('.pvrows li').last()).toContainText('40 sown, 23 up');
  await expect(mine.locator('#try-sample-home')).toHaveText('Explore the example');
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
  const heroImg = (await drawn.locator('#front-today a.ph').boundingBox())!;
  await drawn.goto('/?by=genus'); await ready(drawn);
  const leadImg = (await drawn.locator('section.lead .leadph img').boundingBox())!;
  await ctx.close();
  await page.route(/^https:\/\/(img\.cultifolio\.com|inaturalist-open-data\.s3\.amazonaws\.com|static\.inaturalist\.org|upload\.wikimedia\.org)\//, (r) => r.abort('connectionrefused'));
  await page.goto('/'); await ready(page);
  const plant = page.locator('#front-today');
  await expect(plant.locator('.ph img')).toHaveCount(0);
  await expect(plant.locator('h2')).not.toBeEmpty(); // the name still beside it
  // Round 309 (r309e): a credit under a photograph that did not load is hidden, keeping its room.
  await expect(plant.locator('.cred')).toBeHidden();
  const box = (await plant.locator('a.ph').boundingBox())!;
  expect(Math.abs(box.height - heroImg.height)).toBeLessThanOrEqual(0.5); // the photograph's own box, so nothing under it moves
  expect(Math.abs(box.width - heroImg.width)).toBeLessThanOrEqual(0.5);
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
  await page.route(/^https:\/\/(img\.cultifolio\.com|inaturalist-open-data\.s3\.amazonaws\.com|static\.inaturalist\.org|upload\.wikimedia\.org)\//, (r) => r.fulfill({ status: 404, contentType: 'text/html', body: '<!doctype html><title>Not found</title>' }));
  await page.goto('/'); await ready(page);
  await expect(page.locator('#front-today .ph img')).toHaveCount(0);
  await expect(page.locator('#front-today a.ph > *')).toHaveCount(1); // the placeholder in its place
});
