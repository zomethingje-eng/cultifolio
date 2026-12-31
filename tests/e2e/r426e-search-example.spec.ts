/**
 * Round 426, the part on search, the example collection and the keyboard (an outside review), on the pages as served:
 *
 * 1. A plural in the box finds its singular's plants, as the plain answer and not as a typing error.
 * 2. While a word's rows wait for the next answer, no row is marked for Enter, and the row does not change height.
 * 3. The example: "jade" finds the Crassula ovata; Bench 1 is under glass and kept dry in winter, Bench 2 is not; the bar's two
 *    sentences have a space between them; Import says where the plants go, and still works.
 * 4. My plants: the orders by their names, and the plants with no watering said over the list; selecting in the table leaves one list.
 * 5. The install bar stands at the top of the page and is reached last by Tab, on the home page and on a species page.
 * 6. On a plant's page the mark stands alone up to 700 px, never a cut word.
 *
 * On ba8b8312 (round 425) every test fails.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready, addPlant } from './helpers/smoke';
import { allowWrites, seedWait, SEED_REQUESTS, WEBKIT_MS_PER_REQUEST } from './helpers/pace';
import { menuGroup } from './helpers/menu';

test.use({ serviceWorkers: 'block' });

async function intoExample(page: Page) {
  allowWrites(2 * SEED_REQUESTS * WEBKIT_MS_PER_REQUEST);
  await page.goto('/plants?example=1');
  await ready(page);
  await expect(page.locator('html[data-demo]')).toBeAttached({ timeout: 20_000 });
  await expect(page.locator('.rows > *')).toHaveCount(12, { timeout: seedWait() });
}

test('r426e 1: a plural is its singular, not a typing error', async ({ page }) => {
  const a = await (await page.request.get('/api/search?q=cedars&shape=2')).json();
  expect(a.hits.map((h: { name: string }) => h.name)).toEqual(['Hesperocyparis lusitanica']);
  expect(a.relaxed).toBeUndefined();
  expect(a.near).toBeUndefined();
});

test('r426e 2: no row is marked for Enter while its answer is on the way', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  const box = page.locator('main .frontsearch input'), row = page.locator('main .frontsearch [role=option]').first();
  await box.fill('copiapoa');
  await expect(row.locator('.enter')).toBeVisible();
  const tall = (await row.boundingBox())!.height;
  let go!: () => void;
  const held = new Promise<void>((r) => { go = r; });
  await page.route(/\/api\/(search|suggest)/, async (route) => { await held; await route.continue(); });
  await box.fill('copiapoa ci');
  await expect(row.locator('.enter')).toBeHidden();
  expect((await row.boundingBox())!.height).toBe(tall);
  go();
  await expect(page.locator('main .frontsearch [role=option] .enter:visible')).toHaveCount(1);
});

test('r426e 3: the example agrees with itself @phone', async ({ page }) => {
  await intoExample(page);
  await page.fill('#plants-q', 'jade');
  await expect(page.locator('.rows > *')).toHaveCount(1);
  await expect(page.locator('.rows > *')).toContainText('Crassula ovata');
  await page.goto('/places');
  await ready(page);
  await page.getByRole('link', { name: /Bench 1/ }).first().click();
  await expect(page.locator('h1')).toHaveText('Bench 1');
  await expect(page.locator('p.vern')).toContainText('under glass');
  await expect(page.locator('p.vern')).not.toContainText(/outdoors|follows the weather/);
  await expect(page.locator('main')).toContainText(/kept dry/i);
  await page.goto('/places');
  await ready(page);
  await page.getByRole('link', { name: /Bench 2/ }).first().click();
  await expect(page.locator('h1')).toHaveText('Bench 2');
  await expect(page.locator('main')).not.toContainText(/Dec to Feb/);
});

test('r426e 3a: with a plant of one\'s own, the bar\'s two sentences have a space between them @phone', async ({ page }) => {
  allowWrites(2 * SEED_REQUESTS * WEBKIT_MS_PER_REQUEST);
  await page.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013');
  await ready(page);
  await addPlant(page);
  await page.goto('/today');
  await ready(page);
  await page.getByRole('button', { name: 'Menu' }).click();
  await menuGroup(page, 'Your plants'); await page.locator('#menu-example').click();
  await expect(page.locator('html[data-demo]')).toBeAttached({ timeout: 20_000 });
  await expect(page.locator('#demobar .demoown')).toBeVisible();
  expect(await page.locator('#demobar').innerText()).toMatch(/leaving deletes it\. Your own collection is kept apart/);
});

test('r426e 3b: Import in the example says where the plants go, and still takes them @phone', async ({ page }) => {
  await intoExample(page);
  await page.goto('/plants/import');
  await ready(page);
  await expect(page.locator('#demo-import')).toHaveText(/^\s*Plants imported here would go into the example, and be deleted with it when you leave\. Leave the example to import into your own collection\.\s*$/);
  await expect(page.locator('main textarea').first()).toBeVisible();
});

test('r426e 4: the orders by their names, and one list while selecting in the table', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await intoExample(page);
  const sort = page.locator('#plants-sort');
  await expect(sort.locator('option').first()).toHaveText('Highest number');
  await expect(page.locator('#water-record')).toHaveCount(0);
  await sort.selectOption('watered');
  await expect(page.locator('#water-record')).toHaveText('2 plants have no watering recorded and are counted from the day they were added.');
  await page.getByRole('button', { name: 'Table', exact: true }).click();
  await expect(page.locator('.ptable')).toBeVisible();
  await page.locator('#select-several').click();
  await expect(page.locator('.selrow').first()).toBeVisible();
  await expect(page.locator('.ptable')).toBeHidden();
  await expect(page.locator('.tablecsv')).toBeHidden();
});

for (const path of ['/', '/species/copiapoa-cinerea']) {
  test(`r426e 5: the install bar is at the top of ${path} and last by Tab @phone`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 }); // the front page is two columns when wide, and the bar stands under them, as before
    await page.goto(path);
    await ready(page);
    await page.evaluate(() => { localStorage.setItem('cultifolio.visits', '1'); localStorage.setItem('cultifolio.lastVisit', '2000-01-01'); });
    await page.goto(path);
    await ready(page);
    const top = await page.locator('main h1').first().evaluate((h) => h.getBoundingClientRect().top + scrollY);
    await expect.poll(async () => { await page.evaluate(() => window.dispatchEvent(new Event('beforeinstallprompt'))); return page.locator('.install').count(); }).toBe(1);
    const at = await page.evaluate(() => {
      const box = (s: string) => { const r = document.querySelector(s)!.getBoundingClientRect(); return { top: r.top + scrollY, bottom: r.bottom + scrollY, left: r.left, right: r.right }; };
      const f = [...document.querySelectorAll<HTMLElement>('main a[href], main button, main input, main summary')].filter((e) => e.checkVisibility({ visibilityProperty: true }));
      const inBar = f.map((e) => !!e.closest('.install'));
      return { bar: box('.install'), head: box('main h1'), main: box('main'), first: inBar.indexOf(true), after: inBar.slice(inBar.indexOf(true)).every(Boolean), n: f.length };
    });
    expect(at.first, 'the page\'s own controls come first').toBeGreaterThan(3);
    expect(at.after, 'nothing of the page after the bar').toBe(true);
    expect(at.bar.bottom, 'the bar over the headline').toBeLessThanOrEqual(at.head.top + 1);
    expect(at.bar.top - at.main.top).toBeLessThan(40);
    expect(at.bar.right - at.bar.left, 'as wide as the page').toBeGreaterThan(280);
    expect(at.head.top - top, 'the bar\'s room, no more').toBeLessThan(at.bar.bottom - at.bar.top + 20);
    await page.locator('.install button', { hasText: 'Not now' }).click();
    await expect(page.locator('.install, #install-room')).toHaveCount(0);
    expect(Math.abs(await page.locator('main h1').first().evaluate((h) => h.getBoundingClientRect().top + scrollY) - top)).toBeLessThan(1);
  });
}

test('r426e 6: a plant\'s page shows the mark whole at every width @phone', async ({ page }) => {
  await page.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013');
  await ready(page);
  await addPlant(page);
  for (const width of [390, 481, 500, 620, 700, 760]) {
    await page.setViewportSize({ width, height: 800 });
    const w = await page.locator('#topbar a.wordmark').evaluate((a) => { const t = a.querySelector('.wmtext') as HTMLElement; return { cut: a.scrollWidth - a.clientWidth, word: t.getBoundingClientRect().width, mark: a.querySelector('svg')!.getBoundingClientRect().width }; });
    expect(w.mark, `${width}`).toBeGreaterThan(18);
    expect(w.word <= 1 || w.cut <= 1, `${width}: ${JSON.stringify(w)}`).toBe(true);
  }
});
