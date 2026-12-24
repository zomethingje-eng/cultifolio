/**
 * Round 225 (docs/REVIEW-ROUND-225.md; the review hand-off's round 84: 84.13, 84.28, 84.29), in the browser. Proves:
 *
 * 1. A reader with no location says "I grow in the south" under a southern habitat's year chart: the page says the
 *    habitat's months are theirs, as it says for a southern location, and keeps it on a reload (the cookie draws it
 *    from the first paint); Settings shows the same choice, and "Save location" beside it. With nothing said the page gives
 *    the habitat's months and says it does not know (round 380, the reviewer's reply 91, which took back this round's
 *    "Northern hemisphere unless you say").
 * 2. The Ground answer says the soil is "not in the reference yet" (84.28).
 * 3. Labels on A4 come in three sizes, as on Letter (84.29): L7163 holds 14 a sheet and L7651 65, every label inside
 *    the A4 page.
 *
 * On 97519e2 (merge6, in a worktree made for it, Chromium, no retry): FAILED (see the record: each test's first failing line).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready, addPlant } from './helpers/smoke';
import { allOpen } from './helpers/folds';
import { openSix, closeSix } from './helpers/six';

// Round 265: this file reads the long species page; on a phone every section starts open (helpers/folds.ts).
test.beforeEach(async ({ context }) => allOpen(context));

test.use({ serviceWorkers: 'block' });
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
async function noThirdParty(page: Page) { await page.route(/img\.cultifolio\.com|inaturalist|wikimedia|staticflickr|api\.gbif\.org/, (r) => (r.request().resourceType() === 'image' ? r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }) : r.abort())); }

test('r225b 1: "in the south" with no location: the habitat\'s months are the reader\'s, kept, and the same choice in Settings @phone', async ({ page }) => {
  await noThirdParty(page);
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const note = page.locator('#year-hemi');
  await expect(note).toContainText('The habitat\'s own months (southern hemisphere).');
  await expect(note.locator('#hemi-choice')).toContainText('You have not said which hemisphere you grow in.');
  await note.getByRole('button', { name: 'in the south' }).click();
  await expect(note).toContainText('Your hemisphere is the habitat\'s, so its months are yours.');
  await expect(note.locator('#hemi-choice')).toContainText('Southern hemisphere, as you said');
  await expect(note.getByRole('button', { name: 'in the south' })).toHaveAttribute('aria-pressed', 'true');
  await page.reload(); await ready(page);
  await expect(note).toContainText('Your hemisphere is the habitat\'s, so its months are yours.');
  await page.goto('/settings'); await ready(page);
  await expect(page.locator('#pref-hemi').getByRole('radio', { name: 'I grow in the south' })).toBeChecked();
  await page.locator('#site-coords > summary').click(); // the coordinates are in a fold since round 396
  await expect(page.getByRole('button', { name: 'Save location', exact: true })).toBeVisible();
  await page.locator('#pref-hemi').getByRole('radio', { name: 'Not said', exact: true }).check();
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await expect(note).toContainText('The habitat\'s own months (southern hemisphere).');
});

test('r225b 2: the Ground answer says nothing of the soil (round 252: not planned; "not in the reference yet" from round 225 to 251)', async ({ page }) => {
  await noThirdParty(page);
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await expect(await openSix(page, 'ground')).not.toContainText('Soil');
  await closeSix(page, 'ground');
  await expect(page.locator('#ground')).not.toContainText('soil');
});

test('r225b 3: three A4 sizes, as on Letter: L7163 holds 14 a sheet and L7651 65, inside the page', async ({ page }) => {
  await page.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013'); await ready(page);
  await expect(page.locator('form').getByRole('button', { name: /^Add/ })).toBeEnabled();
  await addPlant(page);
  await page.goto('/labels'); await ready(page);
  const a4 = await page.locator('#lb-sheet option').evaluateAll((os) => os.map((o) => o.textContent ?? '').filter((t) => t.includes('(A4')));
  expect(a4).toHaveLength(3);
  for (const [k, n] of [['L7163', 14], ['L7651', 65]] as const) {
    await page.selectOption('#lb-sheet', k);
    await expect(page.locator('#lb-skip')).toHaveAttribute('max', String(n - 1));
    await page.fill('#lb-skip', String(n - 1)); // the one plant on the sheet's last cell
    await page.locator('#lb-skip').blur();
    const pg = page.locator('.sheets .page').first();
    await expect(pg.locator('.label')).toHaveCount(n);
    // The page and its last label read at one moment (round 318, 18 December): read by two calls, a line drawn late above
    // the sheet (round 311's "Habitat figures: …", 62 px) could land between them, and the label read 4.6 px past a page
    // read before it moved (1 in 5 on the PC, in every build of main's display; on paper the label stands 57 px inside). The late line's move is
    // round 332's to mend.
    const [box, last] = await pg.evaluate((p) => { const r = (e: Element) => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height }; }; const ls = p.querySelectorAll('.label'); return [r(p), r(ls[ls.length - 1])]; });
    expect(last.x + last.width, k).toBeLessThanOrEqual(box.x + box.width + 0.5);
    expect(last.y + last.height, k).toBeLessThanOrEqual(box.y + box.height + 0.5);
  }
});
