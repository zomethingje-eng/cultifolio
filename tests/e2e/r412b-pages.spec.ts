/**
 * Round 412 (docs/REVIEW-ROUND-412.md), in the browser. Proves:
 *
 * 1. A family's page draws its plants before the reader's own collection, as a genus's and a region's do since round 407.
 * 2. A region's page says its TDWG code at the foot, by its sources, and not under its heading.
 * 3. A genus's page says "Yours · 1" beside its count for a reader who keeps one, its link showing them (round 422; until then it went to their collection below);
 *    nothing moves as it comes, the server's page never holds it, and its link is not fetched ahead of a press.
 * 4. A list that is one genus, family or region and nothing else shares that page's own address.
 * 5. /changes sends a reader who has an old import to Import, which does the check.
 * 6. Compare says how few records a figure rests on under each figure, and the habitat's month beside the reader's; the page
 *    is no wider than a phone.
 * 8. Compare with one plant on a phone: the months' line is not under the search box (8 px of it was).
 * 7. The light's working links to the box that sets the reader's own window beside it, and closes on the way.
 *
 * On 92d3cb2f: each FAILED (the lens over the plants; the code second; no "Yours" there; a filtered address; no link; no
 * count and no "there"; no link in the sheet).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { inject } from './helpers/inject';
import { growsIn } from './helpers/hemisphere';
import { openSix } from './helpers/six';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });

async function grower(page: Page) {
  await page.goto('/plants'); await ready(page);
  await inject(page, [['accession', 'r412', 'acc', '2026-0412'], ['accession', 'r412', 'taxonName', 'Copiapoa cinerea'], ['accession', 'r412', 'status', 'growing']], Date.now() - 86_400_000);
}
const top = (page: Page, s: string) => page.locator(s).first().evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY));

test('r412b 1: a family\'s plants stand above the reader\'s own collection @phone', async ({ page }) => {
  await grower(page);
  await page.goto('/family/cactaceae'); await ready(page);
  const lens = page.locator('section.lens');
  await expect(lens).toContainText(/You grow 1 of/);
  expect(await top(page, 'ul.tiles')).toBeLessThan(await top(page, 'section.lens'));
});

test('r412b 2: a region\'s code at the foot of its page @phone', async ({ page }) => {
  await page.goto('/region/chile-north'); await ready(page);
  await expect(page.locator('header.ehead')).not.toContainText('TDWG');
  await expect(page.locator('#region-scheme')).toContainText('Chile North is TDWG level-3 region CLN.');
  expect(await top(page, '#region-scheme')).toBeGreaterThan(await top(page, 'ul.tiles'));
});

test('r412b 3: "Yours" beside a genus\'s count, on the device alone, and nothing moves @phone', async ({ page, context }) => {
  await grower(page);
  // The room is kept on a device the app has seen grow a plant (`cultifolio.growing`). The plant above was put straight into
  // the store, so My plants opens it once first; without that the hint came after the paint, on an iPhone's engine alone.
  await page.goto('/plants'); await ready(page);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('cultifolio.growing'))).toBe('1');
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  await page.route(/\/api\/entries\?/, async (r) => { await gate; await r.continue(); });
  await page.goto('/genus/copiapoa'); await ready(page);
  const at = async () => [await top(page, 'ul.tiles li'), await top(page, 'header.ehead h1')];
  const before = await at();
  release();
  const yours = page.locator('header.ehead .yours a');
  await expect(yours).toHaveText('Yours · 1');
  expect(await at()).toEqual(before);
  expect(await page.locator('header.ehead .yours').getAttribute('data-sveltekit-preload-data')).toBe('off');
  await yours.click();
  // Round 422: the press shows them among the plants; it went down to the collection's box, where a second press did.
  await expect(page.locator('ul.tiles li')).toHaveCount(1);
  expect(await (await context.request.get('/genus/copiapoa')).text()).not.toContain('Yours · ');
});

test('r412b 4: a list that is one page shares that page', async ({ page }) => {
  for (const [list, own] of [['/browse?g=copiapoa', '/genus/copiapoa'], ['/browse?f=cactaceae', '/family/cactaceae'], ['/browse?r=CLN', '/region/chile-north'], ['/region/chile-north', '/region/chile-north']]) {
    await page.goto(list); await ready(page);
    await expect(page.getByRole('link', { name: 'Share link' }), list).toHaveAttribute('href', own);
  }
});

test('r412b 5: /changes: the way to the check @phone', async ({ page }) => {
  await page.goto('/changes'); await ready(page);
  await page.locator('.short').getByRole('link', { name: 'Open the same sheet in Import' }).click();
  await expect(page).toHaveURL(/\/plants\/import$/);
});

test('r412b 6: Compare: the records under each figure, both months, and nothing slides @phone', async ({ page, context }) => {
  await growsIn(context, 'n');
  await page.goto('/compare?s=copiapoa-cinerea,astrophytum-asterias'); await ready(page);
  const col = (n: number) => page.locator(`.pairrow .cell:nth-child(${n + 2})`);
  const drawn = await col(1).locator('b').count();
  expect(drawn).toBeGreaterThan(3);
  await expect(col(1).locator('.few')).toHaveText(Array(drawn).fill('from 7 wild spots'));
  await expect(col(0).locator('.few')).toHaveCount(0);
  await expect(page.locator('.cell.sheet').first()).toContainText(/\((?:January|February|March|April|May|June|July|August|September|October|November|December)[^()]* there\)/);
  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => { window.scrollTo(300, 0); const x = window.scrollX; window.scrollTo(0, 0); return x; }), `${width} px`).toBe(0);
  }
});

test('r412b 7: from the light\'s working to the reader\'s own window beside it @phone', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const sheet = await openSix(page, 'light');
  await sheet.getByRole('link', { name: "Set your own window's light beside it ›" }).click();
  await expect(sheet).toBeHidden();
  await expect(page.locator('#set-beside-h')).toBeInViewport();
});

test('r412b 8: Compare with one plant: the line on whose months stands clear of the search box over it @phone', async ({ page }) => {
  await page.goto('/compare?s=copiapoa-cinerea'); await ready(page);
  const gap = await page.evaluate(() => document.querySelector('#cmp-months')!.getBoundingClientRect().top - document.querySelector('#cmp-q')!.getBoundingClientRect().bottom);
  expect(gap).toBeGreaterThanOrEqual(8);
});
