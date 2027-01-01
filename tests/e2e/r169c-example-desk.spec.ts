/**
 * Round 169 (the review hand-off's round 61; docs/REVIEW-ROUND-169.md), on the running Worker:
 *
 * - The example collection: a plant's page asks no moment and no loss (the offers are not drawn and the server is not
 *   asked whether posting is open); the report form walks to the preview and says the plant is the example's in place
 *   of "Post the report"; nothing is posted (rule 7).
 * - /desk has a title and is sent noindex.
 * - /.well-known/security.txt is served with the contact SECURITY.md gives.
 * - A filtered, sorted or paged view of /browse, a region, a genus or a family is sent noindex, nofollow (61.11, the
 *   owner's item of 3 December); each page's own address with no robots meta.
 *
 * On fb53d01: FAILED (the example's preview had "Post the report"; /desk had no title and no x-robots-tag;
 * security.txt was a 404; the views were sent noindex, follow).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
import { allowWrites, seedWait, SEED_REQUESTS, WEBKIT_MS_PER_REQUEST } from './helpers/pace';

test.use({ serviceWorkers: 'block' });

test('r169c 1: from the example collection no path reaches a post', async ({ page }) => {
  test.setTimeout(120_000);
  allowWrites(2 * SEED_REQUESTS * WEBKIT_MS_PER_REQUEST);
  const asked: string[] = [];
  page.on('request', (r) => { if (/\/api\/growers\//.test(r.url())) asked.push(`${r.method()} ${new URL(r.url()).pathname}`); });
  await page.goto('/plants'); await ready(page);
  await page.click('#try-sample');
  await expect(page.locator('.demobar')).toBeVisible();
  await expect(page.locator('.rows > *')).toHaveCount(12, { timeout: seedWait() });
  for (const i of [0, 5, 11]) {
    await page.goto('/plants'); await ready(page);
    await page.locator('.rows > *').nth(i).locator('a').first().click();
    await page.waitForURL(/\/plants\/[^/]+$/);
    await ready(page);
    await expect(page.getByRole('button', { name: /^Record/ })).toBeVisible();
    // An offer is drawn only once the server says posting is open; the server is never asked here (checked at the end).
    await expect(page.locator('#moment-offer')).toHaveCount(0);
    await expect(page.locator('#loss-offer')).toHaveCount(0);
  }
  // A plant whose species is a page of the e2e corpus, so its form is drawn (the others say the reference holds no page).
  await page.goto('/plants'); await ready(page);
  await page.locator('.rows > *', { hasText: 'Copiapoa cinerea' }).first().locator('a').first().click();
  await page.waitForURL(/\/plants\/[^/]+$/);
  const plant = page.url();
  await page.goto(`${plant}/report`); await ready(page);
  await page.locator('#r-words').fill('Words for a plant nobody grew.');
  await page.locator('#r-now-alive').check(); // round 458: nothing stands chosen
  await page.getByRole('radio', { name: 'Northern' }).click(); // the example has no site: the hemisphere is asked once
  await page.locator('#r-preview').click();
  if (await page.locator('#first-sheet').isVisible()) { await page.locator('#g-name').fill('Example Visitor'); await page.locator('#g-name-go').click(); }
  await expect(page.locator('#report-preview')).toBeVisible();
  await expect(page.locator('#r-example')).toHaveText("This is the example's plant. Leave the example and write from your own.");
  await expect(page.locator('#r-post')).toHaveCount(0);
  expect(asked.filter((a) => a.startsWith('POST'))).toEqual([]);
  expect(asked.filter((a) => a.endsWith('/api/growers/open'))).toEqual([]);
});

test('r169c 2: the desk has a title and is sent noindex; security.txt is served', async ({ page, request }) => {
  const r = await page.goto('/desk');
  await ready(page);
  expect(r!.headers()['x-robots-tag']).toBe('noindex');
  await expect(page).toHaveTitle("The editor's desk · Cultifolio");
  await expect(page.locator('label[for], label').filter({ hasText: "The editor's key" })).toBeVisible();
  const s = await request.get('/.well-known/security.txt');
  expect(s.status()).toBe(200);
  const text = await s.text();
  expect(text).toContain('Contact: mailto:security@cultifolio.com');
  expect(text).toMatch(/^Expires: 20\d\d-\d\d-\d\dT/m);
});

test('r169c 3: a filtered, sorted or paged view is sent noindex, nofollow; the pages themselves with neither (61.11)', async ({ page }) => {
  // Round 254: a search's results too (its pages link each to the next). The fixture's index holds no care groups, so a
  // group's page draws no view to mark here; tests/unit/r254b-crawl-lists.test.ts reads the rule in its markup.
  for (const a of ['/browse?in=4', '/browse?view=map', '/region/southern-america?view=map', '/genus/copiapoa?in=1', '/family/cactaceae?in=1', '/search?q=copiapoa']) {
    await page.goto(a); await ready(page);
    await expect(page.locator('meta[name="robots"]'), a).toHaveAttribute('content', 'noindex, nofollow');
  }
  for (const a of ['/browse', '/region/southern-america', '/genus/copiapoa', '/family/cactaceae']) {
    await page.goto(a); await ready(page);
    await expect(page.locator('meta[name="robots"]'), a).toHaveCount(0);
  }
});
