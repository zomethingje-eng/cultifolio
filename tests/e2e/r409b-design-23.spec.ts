/**
 * Round 409 (docs/REVIEW-ROUND-409.md; Design's reply 23), in the browser. Proves:
 *
 * 1. "Its months", chosen on one species page or on Compare, is what the next species page opens in, from the server's first
 *    answer on, and the page says so; "My months" gives the reader's back. With no hemisphere said nothing is guessed.
 * 2. The charts are not redrawn in other months as the page starts, whichever was chosen.
 * 3. A comparison with the reader's own spaces is in their months while it is open, and changes no choice.
 * 4. Compare's row headings hold the figure's name, its source and "Working"; what else there is to say is under them.
 * 5. On a phone a genus's count is said twice, not three times; the heading is there for a screen reader, and on a desktop.
 * 6. The report form opens with the hemisphere this device holds (it did before this round; held here).
 *
 * On 0ef5ebd5, read from its code and not run there: 1, 4 and 5 fail; 2, 3 and 6 are guards.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { allOpen } from './helpers/folds';
import { growsIn } from './helpers/hemisphere';

test.beforeEach(async ({ context }) => allOpen(context));
test.use({ serviceWorkers: 'block' });
const ONE = '/species/copiapoa-cinerea', TWO = '/species/copiapoa-humilis';
const OWN = "The habitat's own months (southern hemisphere), as you last chose.", MINE = "Your hemisphere is not the habitat's";
const button = (page: Page, name: string) => page.locator('#year-panel').getByRole('button', { name, exact: true });

test('r409b 1: the months last chosen, on the next species page and from the server on @phone', async ({ page, context }) => {
  await growsIn(context, 'n');
  const served = async (path: string) => (await (await context.request.get(path)).text()).replaceAll('&#39;', "'");
  expect(await served(ONE)).not.toMatch(/as you last chose/); // nothing said: nothing guessed
  await page.goto(ONE); await ready(page);
  await expect(page.locator('#year-hemi')).toContainText(MINE);
  await button(page, 'Its months').click();
  await expect(page.locator('#year-hemi')).toContainText(OWN);
  expect(await served(TWO)).toContain(OWN);
  await page.goto(TWO); await ready(page);
  await expect(button(page, 'Its months')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#year-hemi')).toContainText(OWN);
  await button(page, 'My months').click();
  await expect(page.locator('#year-hemi')).toContainText(MINE);
  expect(await served(ONE)).toContain(MINE);
  await page.goto('/compare?s=copiapoa-cinerea,copiapoa-humilis'); await ready(page);
  await page.locator('html[data-collection="open"]').waitFor({ state: 'attached' });
  await page.getByRole('group', { name: 'Whose months' }).getByRole('button', { name: "Each habitat's own months" }).click();
  expect(await served(ONE)).toContain(OWN);
});

test('r409b 1b: the habitat\'s chosen on Compare with no hemisphere said: a species page says so, and "My months" asks', async ({ page, context }) => {
  await page.goto('/compare?s=copiapoa-cinerea,astrophytum-asterias'); await ready(page);
  await page.getByRole('group', { name: 'Whose months' }).getByRole('button', { name: "Each habitat's own months" }).click();
  expect((await context.cookies()).map((c) => c.name)).not.toContain('cultifolio.hemi');
  await page.goto(ONE); await ready(page);
  await page.locator('html[data-collection="open"]').waitFor({ state: 'attached' });
  await expect(page.locator('#year-hemi')).toHaveText('The habitat\'s own months (southern hemisphere), as you last chose. "My months" above asks which hemisphere you grow in.');
  await button(page, 'My months').click();
  await page.locator('#year-ask').getByRole('button', { name: 'I grow in the south' }).click();
  await expect(page.locator('#year-hemi')).toContainText("Your hemisphere is the habitat's, so its months are yours."); // the same side: nothing to switch, and no "as you last chose"
  await expect(page.locator('#year-hemi')).not.toContainText('as you last chose');
});

for (const own of [false, true]) test(`r409b 2: the axis is in ${own ? "the habitat's" : "the reader's"} months at the first drawing and after`, async ({ page, context }) => {
  await growsIn(context, 'n');
  await page.goto(ONE); await ready(page);
  if (own) { await button(page, 'Its months').click(); await expect(page.locator('#year-hemi')).toContainText(OWN); }
  await page.addInitScript(() => {
    const seen = new Set<string>(); (window as unknown as { seen: Set<string> }).seen = seen;
    const look = () => { const e = document.querySelector('#year-hemi'); if (e) seen.add(/as you last chose/.test(e.textContent!) ? 'own' : 'mine'); requestAnimationFrame(look); };
    look();
  });
  await page.reload(); await ready(page);
  await page.locator('html[data-collection="open"]').waitFor({ state: 'attached' });
  expect(await page.evaluate(() => [...(window as unknown as { seen: Set<string> }).seen])).toEqual([own ? 'own' : 'mine']);
});

test('r409b 3: a comparison holds the reader\'s months while it is open, and changes no choice', async ({ page, context }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await growsIn(context, 'n');
  await page.goto(ONE); await ready(page);
  await button(page, 'Its months').click();
  await page.locator('#lens-row').getByRole('button', { name: 'Outdoors', exact: true }).click();
  await expect(page.locator('#year-hemi')).toContainText(MINE);
  await expect(button(page, 'My months')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => localStorage.getItem('cultifolio.months'))).toBe('habitat');
  await page.locator('#lens-row').getByRole('button', { name: 'Nothing', exact: true }).click();
  await expect(page.locator('#year-hemi')).toContainText(OWN);
});

for (const w of [390, 1280]) test(`r409b 4: Compare's headings are the figure, its source and "Working", the notes a line of their own, at ${w} px @files`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: 844 });
  await page.goto('/compare?s=copiapoa-cinerea,copiapoa-humilis'); await ready(page);
  const cold = page.locator('.pairrow .rowlab').filter({ hasText: 'Average coldest night of the year' }), note = cold.locator('.notes');
  await expect(note).toHaveText(/^Under each figure: what its typical places read\.( Not marked as differing: (one of these reads|both of these read) warm\.)?$/);
  await expect(cold.locator('.tail')).toHaveText(/^· NASA POWER\s*(differs\s*)?Working/);
  const [a, b] = [(await cold.locator('.tail summary').boundingBox())!, (await note.boundingBox())!];
  expect(b.y).toBeGreaterThanOrEqual(a.y + a.height / 2);
  for (const t of await page.locator('.rowlab .notes').allInnerTexts()) expect(t.trim()).toMatch(/^[A-Z].*\.$/);
  expect(await page.locator('.cmp').innerText()).not.toMatch(/not marked:|under each figure, /);
  if (process.env.R409_SHOT) await page.screenshot({ path: `${process.env.R409_SHOT}-files-${w}.png` });
});

test('r409b 5: a genus\'s count twice on a phone, its heading kept for a screen reader @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/genus/copiapoa'); await ready(page);
  const h = page.getByRole('heading', { level: 2, name: /^\d+ species$/ });
  await expect(h).toHaveCount(1);
  expect((await page.locator('.bv .main > .head').boundingBox())!.height).toBeLessThanOrEqual(1);
  await expect(page.locator('.phonebar .cnt')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.setViewportSize({ width: 1280, height: 900 });
  expect((await page.locator('.bv .main > .head').boundingBox())!.height).toBeGreaterThan(20);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/browse'); await ready(page);
  expect((await page.locator('h1.count').boundingBox())!.height).toBeGreaterThan(20); // the page's own title there
});

test('r409b 6: the report form opens with the hemisphere this device holds', async ({ page, context }) => {
  await growsIn(context, 's');
  await page.goto('/growers/write?species=copiapoa-cinerea'); await ready(page);
  await expect(page.locator('#r-hemi').getByRole('radio', { name: 'Southern' })).toBeChecked();
});
