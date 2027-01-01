/**
 * Round 411 (docs/REVIEW-ROUND-411.md): the report form, its preview and the ways to it, before the first report is posted.
 *
 * 1. From memory: the heading names the plant; the setting that moves with the seasons is a choice, with its own question;
 *    the water and the light have a box each, first in the fold; the button is "Preview"; a nickname will do.
 * 2. The preview holds the name chosen, the day in UTC and the licence, and the name can be changed there.
 * 3. A species with no habitat climate is asked how they grow it, and the card shows that question.
 * 4. A plant with an acquired date and one line in its log is reported from memory, its month said as the record's; one
 *    with a log is reported from the record, the fold closed with a line of what it holds and the whole listed inside.
 * 5. The front page's three lines are links; the headline's words are as they were.
 * 6. A first visit's line on a species page leads to that plant's own reports, on a phone and wider.
 * 7. The terms give the two new reasons and promise no time.
 *
 * Nothing is posted here: r141b posts, and holds the card's lines, the one account and the counts.
 *
 * On 92d3cb2f: all seven FAILED ("A report from memory", "Preview, then post", "You" as the name; "From their record: log of
 * Sep 2015"; no link in the headline; the line led to /growers).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { openFold, useThis } from './helpers/growers-page';

test.use({ serviceWorkers: 'block' });
async function named(page: Page, name: string) {
  await page.locator('#r-preview').click();
  await expect(page.locator('#g-nickname')).toHaveText('A nickname will do.');
  await page.locator('#g-name').fill(name);
  await page.locator('#g-name-go').click();
  return page.locator('#report-preview .rcard');
}
const utcDay = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

test('r411b 1 and 2: from memory, the seasons, the water and the light, and a preview that is what everyone will see @phone', async ({ page }) => {
  await page.goto('/guides/write?species=copiapoa-cinerea'); await ready(page);
  await expect(page.locator('h1')).toHaveText('Write a guide: Copiapoa cinerea');
  await expect(page.locator('main')).toContainText('For a plant you keep no log of here; the guide says it is from memory.');
  await page.locator('#m-setting').selectOption('seasons');
  await page.locator('#r-stood').fill('14');
  await page.locator('#r-now-alive').check(); // round 458: nothing stands chosen
  await page.locator('#r-hemi').getByRole('radio', { name: 'Northern' }).check();
  await page.locator('#r-water-words').fill('Weekly in summer, never in winter.');
  await page.locator('#r-light-words').fill('A south window, then full sun.');
  await expect(page.locator('#r-preview')).toHaveText('Preview');
  await expect(page.locator('#r-nothing-yet')).toHaveText('You choose a name next. Nothing is posted until you press Post on the screen after it.');
  const card = await named(page, 'Window Sill');
  await expect(card.locator('.rtitle')).toHaveText('Copiapoa cinerea, 14 years indoors in winter, outside in summer');
  await expect(card).toContainText('“Weekly in summer, never in winter.”');
  await expect(card).toContainText('“A south window, then full sun.”');
  await expect(card).toContainText('Window Sill');
  await expect(page.locator('#r-signed')).toContainText('Signed Window Sill');
  await expect(page.locator('#r-dated b')).toHaveText(new RegExp(utcDay().split(' ')[2]));
  expect(await card.textContent(), 'the card and the list give one date').toContain((await page.locator('#r-dated b').textContent())!);
  await expect(page.locator('#r-dated')).toContainText('the day in UTC, as every guide is');
  await expect(page.locator('#r-licence')).toHaveText('Open to reuse with credit (CC BY 4.0)');
  await expect(page.locator('#r-licence a')).toHaveAttribute('href', 'https://creativecommons.org/licenses/by/4.0/'); // round 458: named and linked
  await expect(page.locator('#report-preview')).toContainText('One person reads first guides, by hand, and there is no set time.');
  await page.locator('#r-name-change').click();
  await page.locator('#g-name').fill('Porch Light');
  await page.locator('#g-name-go').click();
  await expect(page.locator('#r-signed')).toContainText('Signed Porch Light');
  await expect(card).toContainText('Porch Light');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('r411b 3: every species is asked the same, how it has gone, and nothing of the habitat (round 458)', async ({ page }) => {
  for (const slug of ['welwitschia-mirabilis', 'copiapoa-cinerea']) {
    await page.goto(`/guides/write?species=${slug}`); await ready(page);
    await expect(page.locator('#report-form')).toContainText('How has it gone?');
    await expect(page.locator('#report-form')).not.toContainText('would not suggest');
  }
});

test('r411b 4: "from their log" only where the log has lines on two days and something of it was put in', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  const plant = (id: string, acc: string): Row[] => Object.entries({ acc, taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', acquired: '2015-09-10', medStep: 'most', medPot: '12 cm' }).map(([f, v]) => ['accession', id, f, v] as Row);
  const line = (id: string, acc: string, d: string, t: string): Row[] => Object.entries({ acc, d, t }).map(([f, v]) => ['event', id, f, v] as Row);
  await inject(page, [...plant('fr1', '2015-0411'), ...line('fr1a', 'fr1', '2015-09-10', 'acquire'), ...line('fr1b', 'fr1', '2026-05-02', 'water'),
    ...plant('fr2', '2015-0412'), ...line('fr2a', 'fr2', '2026-05-02', 'water'), ...line('fr2b', 'fr2', '2026-06-02', 'water'), ...line('fr2c', 'fr2', '2026-06-03', 'repot')], Date.now() - 86_400_000, 'r411bbbbbbbbb004');
  const start = async (id: string) => {
    await page.goto(`/plants/${id}/report`); await ready(page);
    await page.locator('#r-setting').selectOption('greenhouse');
    await page.locator('#r-now-alive').check(); // round 458: nothing stands chosen
    await page.locator('#r-hemi').getByRole('radio', { name: 'Northern' }).check();
    await page.locator('#r-words').fill('Dry from October.');
    await openFold(page);
    await useThis(page, 'since');
  };
  await start('fr1');
  let card = await named(page, 'Thin Log');
  await expect(card).toContainText('from memory');
  await expect(card).toContainText('Acquired Sep 2015, by their own log');
  await expect(card).not.toContainText('from their log');
  await start('fr2');
  await useThis(page, 'water');
  await useThis(page, 'evidence');
  await expect(page.locator('#r-nothing-yet')).toHaveText('Nothing is posted until you press Post on the next screen.');
  await page.locator('#r-preview').click();
  card = page.locator('#report-preview .rcard');
  await expect(card.locator('.rwho')).toContainText('from their log');
  await expect(card.locator('[data-row=water]')).toContainText('2 waterings, all between May and June, from their log');
  await expect(card).toContainText('From their log: 2 waterings · 1 repot · log from May 2026 to Jun 2026');
});

test('r411b 5: the front page\'s three lines lead to where each is done @phone', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await expect(page.locator('#front-h')).toHaveText('Where each plant grows wild. How others grow it. A record of your own.');
  expect(await page.locator('#front-h a').evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual([expect.stringMatching(/^\/(browse|\?by=genus)$/), '/growers', '/plants']);
  // Each line, pressed a quarter in from its top or its bottom, is its own link: the finger's room is laid behind the lines.
  expect(await page.locator('#front-h a').evaluateAll((as) => as.every((a) => { const r = a.getBoundingClientRect(); return [r.top + r.height * 0.25, r.bottom - r.height * 0.25].every((y) => a.contains(document.elementFromPoint(r.left + 20, y))); }))).toBe(true);
  await page.locator('#front-h a').first().click();
  await expect(page).toHaveURL(/\/(browse|\?by=genus)$/);
});

test('r411b 6: "their own reports" on a first visit leads to this plant\'s own @phone', async ({ page }) => {
  await page.goto('/species/refusia-testii'); await ready(page);
  // Round 450: on a phone the lines on what the site is stand in Cultivation.
  await page.locator('#stance-reports, #cult-reports').filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/species\/refusia-testii#(s-growers|growers-quiet)$/);
  // Round 455: the address is the section's own, which still holds once a report is posted; the quiet line stands for it on a phone.
  await expect(page.locator('#s-growers, #growers-quiet').filter({ visible: true }).first()).toBeInViewport();
});

test('r411b 7: the terms give the two new reasons and promise no time', async ({ page }) => {
  await page.goto('/about/posting');
  await expect(page.locator('.terms')).toContainText('it could hurt a person or an animal; it says too little to use, such as nothing of what you do or what happened;');
  await expect(page.locator('#one-person')).toHaveText('One person reads them, by hand, and there is no set time.');
});
