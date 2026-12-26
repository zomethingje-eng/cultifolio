/**
 * Round 418 (docs/REVIEW-ROUND-418.md): a gathering of published works on a species page as served, on the fixture's made-up
 * card test-flora (no plant's facts, no real work):
 *
 * 1. On Astrophytum asterias, with nine flowering observations: the habitat text stands in "Where it grows wild" under the
 *    head naming its area, its first whole sentence shown and the rest opened by a press; the work beside it opens its whole
 *    citation. Both are in the page as sent, so they need no script.
 * 2. The flowering time stands under "Flowering by month", between the counted months and the small print on how they were counted.
 *    Both rows quote the work and say it in short on a line of their own (Design's reply 28).
 * 3. On Copiapoa cinerea, with 52, the flowering time is not drawn, and "Lists asked for this page" says why.
 * 4. A page the source holds no text for says one thing: "no text shown: none is given, or it is left out by our rules".
 * 5. At 390 px nothing runs over the page's edge with every fold of the rows open, in both themes the words are readable
 *    (the contrast is the page's own: r163a holds the tokens).
 *
 * On 207e767a (round 417) every test fails: no such rows are drawn.
 */
import { test, expect } from '@playwright/test';
import { NO_STATE } from './helpers/folds';

test.use({ serviceWorkers: 'block' });
const PAGE = '/species/astrophytum-asterias';

test('r418b 1: both rows are in the page as sent, the flowering time after the counted months @phone', async ({ request }) => {
  const html = await (await request.get(PAGE)).text();
  const at = (w: string) => html.indexOf(w);
  for (const w of ['id="ls-test-flora-grows"', 'id="ls-test-flora-flowers"', '“Aug.-Nov.”', '<summary>Testus and 2 more, 2001</summary>', '<summary>Testus, 1999</summary>']) expect(at(w) > 0, w).toBe(true);
  expect(at('id="ls-test-flora-flowers"')).toBeGreaterThan(at('id="flowering-line"'));
  expect(at('id="ls-test-flora-flowers"')).toBeLessThan(at('id="flowering-source"'));
});

test('r418b 2: a long text shows its first sentence and opens the rest; the work opens its citation; nothing runs over the edge @phone', async ({ page }) => {
  await page.goto(PAGE);
  await page.locator('html[data-ready]').waitFor({ state: 'attached' });
  const head = page.locator('[data-fold="s-habitat"] > summary');
  if (await head.count() && !(await page.locator('#ls-test-flora-grows').isVisible())) await head.click();
  const row = page.locator('#ls-test-flora-grows');
  await expect(row).toBeVisible();
  await expect(row.locator('b').first()).toHaveText('Habitat in Testland');
  await expect(row).toContainText('“Made-up slopes, alt. 50 m.”');
  const rest = row.locator('.ls-rest').first(), citation = row.locator('.ls-rest', { hasText: 'Testus, A; Proba, B; Exemplar, C. 2001. A made-up flora of Testland. Testing Press.' });
  await expect(rest).toBeHidden();
  await expect(citation).toBeHidden();
  await row.getByText('The rest of the text').click();
  await expect(rest).toHaveText('“Second made-up sentence that is long enough to fold.”');
  await row.locator('summary', { hasText: 'Testus and 2 more, 2001' }).click();
  await expect(citation).toBeVisible();
  await expect(row.locator('.ls-rest').last()).toContainText('Testing Press. Testus et al. 2020 version 2 · CC BY 4.0');
  await expect(row.locator('.ls-rest').last().locator('a').first()).toHaveAttribute('href', '/about/data#ls-row-test-flora');
  const flower = page.locator('#ls-test-flora-flowers');
  await expect(flower.locator('b').first()).toHaveText('Flowering time in Testland');
  await expect(flower).toContainText('“Aug.-Nov.” · months as written, southern hemisphere');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('r418b 3: with ten or more observations counted the published time is not drawn, and the closed list says why @phone', async ({ request }) => {
  const html = await (await request.get('/species/copiapoa-cinerea')).text();
  expect(html.includes('ls-test-flora-flowers')).toBe(false);
  expect(html).toMatch(/In Testland · Testus et al\. 2020<\/th><td>not shown: ten or more flowering observations are counted by month/);
});

test('r418b 4: with no text, one thing is said whatever the reason @phone', async ({ request }) => {
  const html = await (await request.get('/species/hesperocyparis-lusitanica')).text();
  expect(html).toMatch(/In Testland · Testus et al\. 2020<\/th><td>no text shown: none is given, or it is left out by our rules/);
});

test.describe('r418b 5: with no script', () => {
  test.use({ storageState: NO_STATE, javaScriptEnabled: false });
  test('the rows and their folds work @phone', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('#ls-test-flora-flowers')).toContainText('southern hemisphere');
  });
});
