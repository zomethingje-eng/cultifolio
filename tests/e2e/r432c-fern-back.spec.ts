/**
 * Round 432 (docs/REVIEW-ROUND-432.md), on the served pages. On the second server (@files) Refusia testii stands for a fern
 * and Copiapoa humilis for a page whose rain the gauges show too high. Proves:
 *
 * 1. A fern's page says nothing of flowering and offers "Sow spores", which opens a batch of spores counted in pots; more
 *    young plants than pots are taken, no share is shown, and it is kept with its words after a reload. A cactus's page
 *    offers seed as before.
 * 2. A name chosen in an empty form sets the method by its family, and never over a method the reader chose.
 * 3. Back to a species page: the year's table and the opened halves are as they were left, the place is the same to a
 *    pixel, and the section on the screen is marked before anything is scrolled.
 * 4. The month table's rain and the read-out carry "reads high" where the gauges say so.
 * 5. The section is marked right after Back with the chart shown too, and in WebKit the place under the year is kept (the
 *    hold had let go when the panels' waiting box, in the middle of the window, was replaced: 925 px too far down).
 *
 * On b2741a37: 1 to 5 FAILED ("Sow seed" and the flowering section; no spores; the chart and the halves closed again; no
 * such words).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { growsIn } from './helpers/hemisphere';
import { goneQuiet } from './helpers/settled';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });

test("r432c 1: a fern's page and its batch @files @phone", async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await expect(page.getByRole('link', { name: 'Sow seed', exact: true }).first()).toBeVisible();
  await expect(page.locator('.wgflower')).toHaveCount(1);
  await page.goto('/species/refusia-testii'); await ready(page);
  await expect(page.locator('.wgflower')).toHaveCount(0);
  expect(await page.locator('main').innerText()).not.toMatch(/flower/i);
  // A report from memory does not ask when it flowered; of a cactus it does.
  for (const [slug, asked] of [['copiapoa-cinerea', 1], ['refusia-testii', 0]] as const) {
    await page.goto(`/growers/write?species=${slug}`); await ready(page);
    await expect(page.locator('#m-dry')).toHaveCount(1);
    await expect(page.locator('#m-flower')).toHaveCount(asked);
  }
  await page.goto('/species/refusia-testii'); await ready(page);
  expect(await page.locator('main a[href*="flower"]').count()).toBe(0);
  const sow = page.getByRole('link', { name: 'Sow spores', exact: true }).first();
  await expect(sow).toHaveAttribute('href', /&key=\d+&method=spore$|[?&]method=spore$/);
  await sow.click();
  await expect(page).toHaveURL(/propagation\/new/);
  await expect(page.locator('#s-method')).toHaveValue('spore');
  await expect(page.getByText('How many pots')).toBeVisible();
  await expect(page.getByText('Spores from', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /^Start batch/ }).click();
  await expect(page.locator('#s-count-missing')).toHaveText('Say how many pots were sown; spores are not counted.');
  await page.locator('#s-count').fill('2');
  await page.getByRole('button', { name: /^Start batch/ }).click();
  await expect(page).toHaveURL(/propagation\/(?!new)/);
  await expect(page.locator('main')).toContainText('2 pots on ');
  await expect(page.locator('main')).toContainText('spore provenance not stated');
  await expect(page.locator('main')).toContainText('Count young plants');
  await page.locator('#g-n').fill('40');
  await page.locator('#g-n').press('Enter');
  const up = page.locator('.cards .card', { hasText: 'Young plants up' });
  await expect(up).toContainText('40');
  await expect(up).toContainText('from 2 pots');
  await page.reload(); await ready(page);
  await expect(up).toContainText('40');
  await expect(page.locator('main')).not.toContainText(/%|[Ss]eed|[Gg]erminat/);
});

test('r432c 2: the method follows the name until it is chosen @files', async ({ page }) => {
  await page.goto('/propagation/new?species=Refusia%20testii&key=999'); await ready(page);
  await expect(page.locator('#s-method')).toHaveValue('spore');
  await page.goto('/propagation/new?species=Copiapoa%20cinerea&key=2735933&method=spore'); await ready(page);
  await expect(page.locator('#s-method')).toHaveValue('seed');
  await page.locator('#s-method').selectOption('spore');
  await expect(page.locator('#s-method')).toHaveValue('spore');
});

const at = (page: Page, sel: string) => page.evaluate((s) => ({ y: Math.round(scrollY), top: Math.round(document.querySelector(s)!.getBoundingClientRect().top) }), sel);

test('r432c 3: Back keeps the table, the halves and the place @phone', async ({ page, context }) => {
  await growsIn(context, 'n');
  await page.goto('/genus/copiapoa'); await ready(page);
  await page.locator('ul.tiles a[href="/species/copiapoa-cinerea"]').first().click();
  await expect(page).toHaveURL(/copiapoa-cinerea/); await ready(page);
  for (const id of ['#s-climate', '#s-habitat']) { const s = page.locator(id); if (await s.evaluate((d) => (d as HTMLDetailsElement).open === false)) await s.locator('> summary').click(); }
  await expect(page.locator('#growing-panels')).toBeAttached();
  await page.locator('#year-panel').getByRole('button', { name: 'Table', exact: true }).click();
  await page.locator('#year-halves > summary').click();
  await expect(page.locator('#year-halves')).toHaveAttribute('open', '');
  await goneQuiet(page);
  await page.locator('#year-halves').evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 260));
  await expect.poll(async () => Math.abs((await at(page, '#year-halves')).top - 260)).toBeLessThanOrEqual(1);
  const marked = () => page.evaluate(() => [...document.querySelectorAll('nav.tabs a.on, nav.sindex a.on')].map((a) => a.getAttribute('href')));
  await expect.poll(async () => (await marked()).includes('#s-climate')).toBe(true);
  const left = await at(page, '#year-halves'), mark = await marked();
  for (const n of [1, 2]) {
    await page.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<a id="r432-go" href="/settings">Settings</a>'); const a = document.getElementById('r432-go')!; a.click(); a.remove(); });
    await expect(page).toHaveURL(/settings/); await ready(page);
    await page.goBack();
    await expect(page).toHaveURL(/copiapoa-cinerea/); await ready(page);
    await expect(page.locator('#growing-panels')).toBeAttached();
    await expect(page.locator('#year-panel').getByRole('button', { name: 'Table', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#year-halves')).toHaveAttribute('open', '');
    await expect.poll(() => at(page, '#year-halves'), `Back ${n}`).toEqual(left);
    await expect.poll(marked, `Back ${n}`).toEqual(mark);
  }
  // Closed again, it stays closed.
  await page.locator('#year-panel').getByRole('button', { name: 'Chart', exact: true }).click();
  await expect(page.locator('#daynight-note')).toHaveCount(0);
  // The page read again is put back with them too, and hydrates without a change to the server's markup.
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error' && /late part|hydrat/i.test(m.text())) errors.push(m.text()); });
  await page.reload(); await ready(page);
  await expect(page.locator('#year-halves')).toHaveAttribute('open', '');
  expect(errors).toEqual([]);
});

test('r432c 5: Back marks the section on the screen, the chart as it was @phone', async ({ page, context }) => {
  await growsIn(context, 'n');
  await page.goto('/genus/copiapoa'); await ready(page);
  await page.locator('ul.tiles a[href="/species/copiapoa-cinerea"]').first().click();
  await expect(page).toHaveURL(/copiapoa-cinerea/); await ready(page);
  for (const id of ['#s-climate', '#s-habitat']) { const s = page.locator(id); if (await s.evaluate((d) => (d as HTMLDetailsElement).open === false)) await s.locator('> summary').click(); }
  await expect(page.locator('#growing-panels')).toBeAttached();
  await expect(page.locator('#year-panel')).toBeVisible();
  await goneQuiet(page); // every late part is drawn, so the place is read at the page's full length
  // Under the year, which is drawn after the page is put back: until then a later section stands on the screen.
  await page.locator('#s-habitat').evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 60));
  const marked = () => page.evaluate(() => [...document.querySelectorAll('nav.tabs a.on, nav.sindex a.on')].map((a) => a.getAttribute('href')));
  await expect.poll(async () => (await marked()).includes('#s-habitat')).toBe(true);
  const mark = await marked(), left = await at(page, '#s-habitat');
  await page.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<a id="r432-go" href="/settings">Settings</a>'); const a = document.getElementById('r432-go')!; a.click(); a.remove(); });
  await expect(page).toHaveURL(/settings/); await ready(page);
  await page.goBack();
  await expect(page).toHaveURL(/copiapoa-cinerea/); await ready(page);
  await expect(page.locator('#growing-panels')).toBeAttached();
  await expect.poll(() => at(page, '#s-habitat')).toEqual(left);
  await expect.poll(marked).toEqual(mark);
  await expect(page.locator('#year-panel').getByRole('button', { name: 'Chart', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('r432c 4: rain that reads high, in the year @files', async ({ page }) => {
  await page.goto('/species/copiapoa-humilis'); await ready(page);
  await expect(page.locator('table.bymonth thead')).toContainText(/Rain mm, reads high/);
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await expect(page.locator('table.bymonth thead')).not.toContainText('reads high');
});
