/**
 * Round 407 (docs/REVIEW-ROUND-407.md; Design's reply 22, its fourth item), in the browser. Proves:
 *
 * 1. Compare has one choice of months for the whole page: "My months" turns the table's months, both charts and both tables,
 *    each habitat by its own hemisphere, and "Each habitat's own months" gives them back; each chart and table says which.
 * 2. It opens in whichever was last chosen, on a species page's year panel or here, from the server's own page.
 * 3. With no hemisphere said it is in each habitat's own months, and "My months" asks first and keeps the answer.
 * 4. Without scripts the page is in each habitat's own months, says so, and offers no button that does nothing.
 *
 * On a0e3518d, read from its code and not run there: 1 to 3 fail (Compare had no choice); 4 fails at the charts' and tables' words.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { allOpen, NO_STATE } from './helpers/folds';
import { growsIn } from './helpers/hemisphere';

test.beforeEach(async ({ context }) => allOpen(context));
test.use({ serviceWorkers: 'block' });
const AT = '/compare?s=copiapoa-cinerea,astrophytum-asterias'; // one habitat in the south, one in the north
const MINE = 'In your months, northern hemisphere.', OWN = "In each habitat's own months.";
const who = (page: Page) => page.getByRole('group', { name: 'Whose months' });
/** The months' figures as the two tables hold them: Copiapoa's days, its rain, Astrophytum's days, its rain. */
const drawn = (page: Page) => page.evaluate(() => {
  const col = (t: Element, n: number) => [...t.querySelectorAll('tbody tr')].map((r) => { const d = r.querySelectorAll('td')[n].cloneNode(true) as Element; d.querySelector('.pp')?.remove(); return d.textContent!.trim(); }); // the figure, without round 422's "Jul there"
  const [year, rain] = [...document.querySelectorAll('.overtable table')];
  return [col(year, 0), col(rain, 0), col(year, 2), col(rain, 1)];
});
const paths = (page: Page) => page.locator('figure.overlay svg > path[stroke-width="2"]').evaluateAll((xs) => xs.map((x) => x.getAttribute('d')));
const six = (xs: string[]) => [...xs.slice(6), ...xs.slice(0, 6)];
const said = async (page: Page, words: string) => {
  for (const s of ['figure.overlay figcaption', '.overtable caption']) {
    await expect(page.locator(s)).toHaveCount(2);
    for (const i of [0, 1]) await expect(page.locator(s).nth(i)).toContainText(words);
  }
};

test('r407c 1: one choice turns the table, both charts and both tables, each habitat by its own hemisphere @phone', async ({ page, context }) => {
  await growsIn(context, 'n');
  await page.goto(AT); await ready(page);
  const mine = who(page).getByRole('button', { name: 'My months', exact: true }), own = who(page).getByRole('button', { name: "Each habitat's own months" });
  await expect(mine).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#cmp-months')).toHaveText('Months are yours, northern hemisphere: those of Copiapoa cinerea are moved by six. Change whose months');
  await said(page, MINE);
  await page.locator('#cmp-months').getByRole('button', { name: 'Change whose months' }).click(); // from the line over the table
  await expect(mine).toBeFocused();
  await expect(mine).toBeInViewport({ ratio: 1 });
  const season = page.locator('.cell.sheet').first();
  const a = await drawn(page), pa = await paths(page), sa = await season.innerText();
  await own.click();
  await expect(own).toHaveAttribute('aria-pressed', 'true');
  await expect(mine).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#cmp-months')).toHaveText("Months are each habitat's own: southern hemisphere for Copiapoa cinerea, northern for Astrophytum asterias. Change whose months");
  await said(page, OWN);
  const b = await drawn(page), pb = await paths(page);
  expect(b).toEqual([six(a[0]), six(a[1]), a[2], a[3]]); // the southern habitat's by six, the northern's not at all
  expect(pb.map((d, i) => d === pa[i])).toEqual([false, false, true, true, false, true]); // days and nights of each, then the rain
  expect(await season.innerText()).not.toBe(sa);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('r407c 2: it opens in the months last chosen, on a species page or here, from the server on @phone', async ({ page, context }) => {
  await growsIn(context, 'n');
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await page.locator('#year-panel').getByRole('button', { name: 'Its months', exact: true }).click();
  const served = async () => await (await context.request.get(AT)).text();
  expect(await served()).toContain(OWN);
  await page.goto(AT); await ready(page);
  await page.locator('html[data-collection="open"]').waitFor({ state: 'attached' });
  await said(page, OWN);
  await who(page).getByRole('button', { name: 'My months', exact: true }).click();
  await said(page, MINE);
  expect(await served()).toContain(MINE);
  await page.reload(); await ready(page);
  await said(page, MINE);
});

test('r407c 3: nobody has said: the habitats\' own, and "My months" asks, keeps the answer and moves them @phone', async ({ page }) => {
  await page.goto(AT); await ready(page);
  const mine = who(page).getByRole('button', { name: 'My months', exact: true });
  await expect(mine).toHaveAttribute('aria-pressed', 'false');
  await said(page, OWN);
  await mine.click();
  await expect(page.locator('#cmp-ask')).toContainText('You have not said which hemisphere you grow in.');
  await said(page, OWN); // asking moves nothing
  await page.locator('#cmp-ask').getByRole('button', { name: 'I grow in the south' }).click();
  await expect(page.locator('#cmp-ask')).toHaveCount(0);
  await expect(mine).toBeFocused();
  await expect(mine).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#cmp-months')).toHaveText('Months are yours, southern hemisphere: those of Astrophytum asterias are moved by six. Change whose months');
  expect(await page.evaluate(() => localStorage.getItem('cultifolio.hemisphere'))).toBe('s');
});

test('r407c 4: without scripts, each habitat\'s own months, said, and no button that does nothing', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, storageState: NO_STATE });
  const page = await ctx.newPage();
  await page.goto(baseURL + AT);
  await said(page, OWN);
  await expect(page.locator('#cmp-months')).toContainText("Months are each habitat's own");
  await expect(page.locator('.whose button:visible')).toHaveCount(0);
  await ctx.close();
});
