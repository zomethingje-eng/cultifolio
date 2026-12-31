/**
 * Round 422 (docs/REVIEW-ROUND-422.md; the fourth outside reviews), in the browser. Proves:
 *
 * 1. "their own reports" at the top of a species page lands with the growers' line and "Write the first" in sight, under no bar.
 * 2. Back from a plant opened in the lower half of a page lands where the page was left, with its sections closed as a phone has
 *    them, and again the second time; nothing of the page's own closing is kept as the reader's choice; the section bar marks
 *    the section on the screen.
 * 3. "Yours · 1" beside a genus's count shows the reader's own species at the first press.
 * 4. Compare, in the reader's months: a moved plant's monthly figures say the habitat's own month.
 * 5. Two species of one older name: each row in the box says where it grows wild.
 * 6. "Native where you live": Congo gives both; two letters are answered.
 *
 * On 9b774beb: 1 FAILED on a phone (the line under the bars), 2 FAILED, 3 FAILED (it went down to the collection's box), 4, 5
 * and 6 FAILED (no such words).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { inject } from './helpers/inject';
import { growsIn } from './helpers/hemisphere';
import { NO_STATE } from './helpers/folds';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });

/** Whether the element is in the window and nothing lies over its middle. */
const clear = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && e.contains(document.elementFromPoint(r.x + Math.min(r.width / 2, 20), r.y + r.height / 2)); });

/** The page has begun to move and stands still again: the same place at twelve frames in a row. */
const stopped = (page: Page) => page.evaluate(() => new Promise<void>((done) => { let y = -1, n = 0; const f = () => { n = scrollY > 0 && scrollY === y && scrollY > innerHeight ? n + 1 : 0; y = scrollY; if (n > 12) done(); else requestAnimationFrame(f); }; f(); }));

/** The place is the reader's again: `holdScroll` has let go. */
const settled = (page: Page) => expect.poll(() => page.evaluate(() => document.documentElement.style.overflowAnchor)).toBe('');

test.describe('sections closed, as a first visit has them', () => {
  test.use({ storageState: NO_STATE });

  test('r422b 1: the link to growers\' reports lands on them @phone', async ({ page }) => {
    await page.goto('/species/copiapoa-humilis'); await ready(page);
    const phone = await page.locator('#growers-quiet').isVisible();
    // Round 450: on a phone the link stands in Cultivation. Read from the window's width: with a report posted here or on a related species (another test's), the quiet line is not there.
    if ((page.viewportSize()?.width ?? 0) <= 700) await page.locator('details[data-fold="s-cultivation"] > summary').click();
    await page.locator('#stance-reports, #cult-reports').filter({ visible: true }).click();
    const line = phone ? '#growers-quiet' : '#s-growers';
    await expect(page).toHaveURL(/#(growers-quiet|s-growers)$/);
    await expect(page.locator('#growing-panels')).toBeAttached(); // the parts drawn late are in
    await stopped(page); // the scroll is smooth: on its way it passes the line at a clear height
    expect(await clear(page, line)).toBe(true);
    if (phone) {
      expect(await clear(page, '#growers-quiet a')).toBe(true);
      await expect(page.locator('nav.tabs a.on')).toContainText("Growers' guides");
    }
  });

  test('r422b 2: Back lands where the lower half was left @phone', async ({ page }) => {
    await page.goto('/genus/copiapoa'); await ready(page);
    await page.locator('ul.tiles a[href="/species/copiapoa-cinerea"]').first().click();
    await expect(page).toHaveURL(/copiapoa-cinerea/); await ready(page);
    await expect(page.locator('#s-related')).toBeAttached();
    const at = () => page.evaluate(() => ({ y: Math.round(scrollY), rel: Math.round(document.querySelector('#s-related')!.getBoundingClientRect().top) }));
    const kept = () => page.evaluate(() => localStorage.getItem('cultifolio.openSections'));
    await page.locator('#s-related').evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 200));
    await expect(page.locator('#growing-panels')).toBeAttached(); // the late parts drawn
    await page.locator('#s-related').evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 200));
    const left = await at(), was = await kept();
    expect(left.y).toBeGreaterThan(1200);
    for (const n of [1, 2]) {
      await page.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<a id="r422-go" href="/species/copiapoa-humilis">go</a>'); const a = document.getElementById('r422-go')!; a.click(); a.remove(); });
      await expect(page).toHaveURL(/copiapoa-humilis/); await ready(page);
      // The one component draws both species, so the ready mark is still the first's: the second is there with its own name, at its top.
      await expect(page.locator('h1')).toContainText('humilis');
      await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
      await page.goBack();
      await expect(page).toHaveURL(/copiapoa-cinerea/); await ready(page);
      await expect(page.locator('#growing-panels')).toBeAttached();
      // Put back by the router a moment after the page is drawn, then held: there once, and there still when the hold has let go.
      await expect.poll(async () => Math.abs((await at()).rel - left.rel), `Back ${n}`).toBeLessThanOrEqual(1);
      await page.waitForFunction(() => document.documentElement.style.overflowAnchor === '');
      const now = await at();
      expect(Math.abs(now.rel - left.rel), `Back ${n}: ${JSON.stringify(now)} from ${JSON.stringify(left)}`).toBeLessThanOrEqual(1);
      expect(await kept()).toBe(was);
    }
  });
});

test('r422b 3: "Yours" shows them at the first press @phone', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await inject(page, [['accession', 'r422', 'acc', '2026-0422'], ['accession', 'r422', 'taxonName', 'Copiapoa cinerea'], ['accession', 'r422', 'status', 'growing']], Date.now() - 86_400_000);
  await page.goto('/genus/copiapoa'); await ready(page);
  await page.locator('header.ehead .yours a').click();
  await expect(page.locator('ul.tiles li')).toHaveCount(1);
  await expect(page.locator('#bv-lens-show')).toContainText('1 of 2: the species you grow.');
  await expect.poll(() => clear(page, '#bv-lens-show')).toBe(true);
});

test('r422b 4: Compare\'s months say the habitat\'s own month beside the reader\'s @phone', async ({ page, context }) => {
  await growsIn(context, 'n');
  await page.goto('/compare?s=copiapoa-cinerea,copiapoa-humilis'); await ready(page);
  // Both plants are moved: said once, under the month's name (Design's reply 30), and under no figure.
  const row = page.locator('#cmp-rain-table tbody tr').first();
  await page.locator('details.figs').last().locator('summary').click();
  await expect(row.locator('th .pp')).toHaveText(/Jul there/);
  await expect(row.locator('td .pp')).toHaveCount(0);
  await expect(page.locator('table.wx').first().locator('tbody tr').first().locator('.pp')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: "Each habitat's own months" }).click();
  await expect(row.locator('.pp')).toHaveCount(0);
});

test('r422b 5: two species of one older name each say where they grow wild', async ({ page }) => {
  const hit = (slug: string, name: string, origin: string[]) => ({ key: slug, slug, name, family: 'Orchidaceae', climate: 'ok', low: 2.7, rain: 2722, syn: ['Dendrobium aggregatum'], origin });
  await page.route(/\/api\/search\?/, (r) => r.fulfill({ json: [hit('maxillaria-aggregata', 'Maxillaria aggregata', ['Venezuela', 'Bolivia', 'Colombia', 'Ecuador', 'Peru']), hit('dendrobium-lindleyi', 'Dendrobium lindleyi', ['China South-Central', 'Hainan'])] }));
  await page.goto('/'); await ready(page);
  await page.locator('#search').fill('Dendrobium aggregatum');
  const list = page.locator('#search-list');
  await expect(list).toContainText('native to Venezuela, Bolivia and 3 more');
  await expect(list).toContainText('native to China South-Central and Hainan');
  await expect(list).not.toContainText('record low');
});

test('r422b 6: a name of two countries gives both, and two letters are answered @phone', async ({ page }) => {
  await page.goto('/region'); await ready(page);
  await page.locator('#where-q').fill('congo');
  await expect(page.locator('#where-rows a')).toHaveCount(2);
  await expect(page.locator('#where-rows')).toContainText('DR Congo');
  await page.goto('/region?where=CA'); await ready(page);
  await expect(page.locator('#where .status')).toHaveText('Two letters can mean more than one place. Write the name out.');
});
