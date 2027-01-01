/**
 * Round 431 (an outside review of growers' reports) in the browser.
 *
 * 1. /guides/write loaded in full: the hemisphere, zone and class kept with the grower's name are in the form, Preview
 *    keeps them, and where Settings say the other hemisphere the form says whose is shown.
 * 2. An everyday name several plants share: each row in the box, and in the box on Growers, says where the plant grows wild,
 *    at 390 px no higher than the row of one plant with its count.
 * 3. A report from a record with nothing typed is not taken on to Post.
 *
 * The card's links, the loss in the section and Growers' memory box need reports of their own: they are r424b 2b, in the file
 * whose species they are posted to.
 *
 * On b2741a37: 1 FAILED (Northern, no zone, and the saved zone gone after Preview), 2 FAILED (counts and figures, no range),
 * 3 FAILED (the preview opened); r424b 2b FAILED (no links in the card).
 */
import { test, expect, type Page } from '@playwright/test';
import { SAY_ONE } from '../../src/lib/growers/says';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { countRequests, idbQuiet } from './helpers/idb-count';
import { openWriting } from './helpers/growers-page';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });
const opened = (page: Page) => page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
const day = () => Date.now() - 86_400_000;

test('r431c 1: the hemisphere, zone and class kept with the name are in the form on a full load, and stay kept @phone', async ({ page }) => {
  await countRequests(page.context());
  await page.goto('/plants'); await ready(page); await opened(page);
  await page.evaluate(() => localStorage.setItem('cultifolio.hemisphere', 'n'));
  await inject(page, [['setting', 'grower', 'name', 'Saved Grower'], ['setting', 'grower', 'usda', '6b'], ['setting', 'grower', 'koppen', 'Cfa'], ['setting', 'grower', 'hemisphere', 'south']], day(), 'r431aaaaaaaaa001');
  for (let i = 0; i < 2; i++) { // the second load reads what Preview left
    await page.goto('/guides/write?species=copiapoa-cinerea'); await ready(page); await opened(page);
    await expect(page.locator('#r-hemi').getByRole('radio', { name: 'Southern' })).toBeChecked();
    await expect(page.locator('#r-hemi-from')).toHaveText('As you last chose on a guide; your settings say northern.');
    await expect(page.locator('#r-koppen')).toHaveValue('Cfa');
    if (!i) await page.locator('#m-setting').selectOption('greenhouse');
    if (!i) await page.locator('#r-now-alive').check(); // round 458: nothing stands chosen
    await expect(page.locator('#r-usda')).toHaveValue('6b'); // asked outdoors and under glass (round 458)
    if (!i) await page.locator('#r-words').fill('Dry from October.');
    await page.locator('#r-preview').click();
    await expect(page.locator('#report-preview .rwho')).toContainText('southern hemisphere · their zone 6b · their climate Cfa');
    await idbQuiet(page, 2_000); // the form has been kept
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

const hit = (slug: string, name: string, origin: string[], grown: number) => ({ key: slug, slug, name, family: 'Asteraceae', common: 'Curry plant', origin, photos: 9, grown });
const THREE = [hit('helichrysum-italicum', 'Helichrysum italicum', ['Northwest European Russia', 'Northwest Territories', 'Italy', 'Spain', 'France'], 25_705), hit('murraya-koenigii', 'Murraya koenigii', ['India', 'Vietnam'], 25_704), hit('helichrysum-thianschanicum', 'Helichrysum thianschanicum', ['Kazakhstan'], 25_703)];
for (const [where, path, box, row] of [['the box', '/', 'main .frontsearch input', 'main .frontsearch [role=option].everyday'], ['the box on Growers', '/growers', '#growers-species', '#growers-species-list a']] as const) {
  test(`r431c 2: several plants of one everyday name in ${where}: where each grows wild, and no higher a row @phone`, async ({ page }) => {
    let hits = THREE.slice(0, 1);
    await page.route(/\/api\/search\?/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(hits) }));
    await page.route(/\/api\/suggest\?/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"rows":[]}' }));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path); await ready(page); await opened(page);
    if (path === '/growers') await openWriting(page);
    await page.locator(box).fill('curry plant');
    await expect(page.locator(row)).toHaveCount(1);
    const height = () => page.locator(row).first().evaluate((e) => e.getBoundingClientRect().height);
    const one = await height();
    hits = THREE;
    await page.locator(box).fill('curry  plant');
    await expect(page.locator(row)).toHaveCount(3);
    await expect(page.locator(row)).toContainText(['native to Northwest European Russia and 4 more', 'native to India and Vietnam', 'native to Kazakhstan']);
    expect(await height()).toBeLessThanOrEqual(one + 0.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('r431c 3: a record with nothing typed is asked for a few words; years alone are not enough (round 458)', async ({ page }) => {
  await page.goto('/plants'); await ready(page); await opened(page);
  const line = (id: string, d: string, t: string): Row[] => Object.entries({ acc: 'say1', d, t }).map(([f, v]) => ['event', id, f, v] as Row);
  await inject(page, [...Object.entries({ acc: '2015-0431', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', acquired: '2015-09-10', sourceForm: 'plant' }).map(([f, v]) => ['accession', 'say1', f, v] as Row), ...line('say1a', '2026-12-02', 'water'), ...line('say1b', '2026-12-05', 'water')], day(), 'r431aaaaaaaaa004');
  await page.goto('/plants/say1/report'); await ready(page);
  await page.locator('#r-setting').selectOption('greenhouse');
  await page.locator('#r-now-alive').check(); // round 458: nothing stands chosen
  await page.locator('#r-hemi').getByRole('radio', { name: 'Northern' }).check();
  await page.locator('#r-preview').click();
  await expect(page.locator('#r-msg')).toHaveText(SAY_ONE);
  await expect(page.locator('#r-words')).toBeFocused();
  await page.locator('#r-stood').fill('11');
  await page.locator('#r-preview').click();
  await expect(page.locator('#r-msg')).toHaveText(SAY_ONE);
  await page.locator('#r-tips').fill('Wait for it.');
  await page.locator('[data-chip=water]').click();
  await page.locator('#r-preview').click();
  await page.locator('#g-name').fill('One Thing');
  await page.locator('#g-name-go').click();
  const card = page.locator('#report-preview .rcard');
  await expect(card.locator('.rtitle')).toHaveText('Copiapoa cinerea, 11 years in a greenhouse'); // got as a plant, and no price: not said to be bought
  await expect(card.locator('[data-row=water]')).toContainText('Two waterings recorded in December 2026, from their log');
});
