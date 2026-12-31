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

test.use({ serviceWorkers: 'block' });
const fold = (page: Page) => page.locator('#r-figures');
async function named(page: Page, name: string) {
  await page.locator('#r-preview').click();
  await expect(page.locator('#g-nickname')).toHaveText('A nickname will do.');
  await page.locator('#g-name').fill(name);
  await page.locator('#g-name-go').click();
  return page.locator('#report-preview .rcard');
}
const utcDay = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

test('r411b 1 and 2: from memory, the seasons, the water and the light, and a preview that is what everyone will see @phone', async ({ page }) => {
  await page.goto('/growers/write?species=copiapoa-cinerea'); await ready(page);
  await expect(page.locator('h1')).toHaveText('A report on Copiapoa cinerea, from memory');
  await expect(page.locator('main')).toContainText('For a plant you grow, or grew, and have no record of here.');
  await page.locator('#m-setting').selectOption('seasons');
  await expect(page.locator('#report-form')).toContainText('How long has it been grown so?');
  await page.locator('#r-stood').fill('14');
  await page.locator('#r-hemi').getByRole('radio', { name: 'Northern' }).check();
  await fold(page).locator('summary').click();
  await page.locator('#r-water-words').fill('Weekly in summer, never in winter.');
  await page.locator('#r-light-words').fill('A south window, then full sun.');
  await expect(page.locator('#r-preview')).toHaveText('Preview');
  await expect(page.locator('#r-nothing-yet')).toHaveText('You choose a name next. Nothing is posted until you press Post on the screen after it.');
  const card = await named(page, 'Window Sill');
  await expect(card.locator('.rtitle')).toHaveText('Copiapoa cinerea, 14 years indoors in winter, outside in summer');
  await expect(card).toContainText('How often they water it, in summer and in winter: Weekly in summer, never in winter.');
  await expect(card).toContainText('Where its light comes from: A south window, then full sun.');
  await expect(card).toContainText('Window Sill');
  await expect(page.locator('#r-signed')).toContainText('Signed Window Sill');
  await expect(page.locator('#r-dated b')).toHaveText(new RegExp(utcDay().split(' ')[2]));
  expect(await card.textContent(), 'the card and the list give one date').toContain((await page.locator('#r-dated b').textContent())!);
  await expect(page.locator('#r-dated')).toContainText('the day in UTC, as every report is');
  await expect(page.locator('#r-licence')).toHaveText('Free to reuse with credit (CC BY 4.0)');
  await expect(page.locator('#report-preview')).toContainText('One person reads first reports, by hand, and there is no set time.');
  await page.locator('#r-name-change').click();
  await page.locator('#g-name').fill('Porch Light');
  await page.locator('#g-name-go').click();
  await expect(page.locator('#r-signed')).toContainText('Signed Porch Light');
  await expect(card).toContainText('Porch Light');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('r411b 3: a species with no habitat climate is asked how they grow it, and the card shows the question', async ({ page }) => {
  await page.goto('/growers/write?species=welwitschia-mirabilis'); await ready(page);
  await expect(page.locator('#report-form')).toContainText('How do you grow it, and what happened?');
  await expect(page.locator('#report-form')).not.toContainText('would not suggest');
  await page.locator('#m-setting').selectOption('greenhouse');
  await page.locator('#r-hemi').getByRole('radio', { name: 'Southern' }).check();
  await page.locator('#r-words').fill('Deep pot, all grit.');
  await expect(await named(page, 'Deep Pot')).toContainText('How they grow it, and what happened');
});

test('r411b 4: "From their record" only where the log has lines on two days', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  const plant = (id: string, acc: string): Row[] => Object.entries({ acc, taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', acquired: '2015-09-10', medStep: 'most', medPot: '12 cm' }).map(([f, v]) => ['accession', id, f, v] as Row);
  const line = (id: string, acc: string, d: string, t: string): Row[] => Object.entries({ acc, d, t }).map(([f, v]) => ['event', id, f, v] as Row);
  await inject(page, [...plant('fr1', '2015-0411'), ...line('fr1a', 'fr1', '2015-09-10', 'acquire'), ...line('fr1b', 'fr1', '2026-05-02', 'water'),
    ...plant('fr2', '2015-0412'), ...line('fr2a', 'fr2', '2026-05-02', 'water'), ...line('fr2b', 'fr2', '2026-06-02', 'water'), ...line('fr2c', 'fr2', '2026-06-03', 'repot')], Date.now() - 86_400_000, 'r411bbbbbbbbb004');
  const start = async (id: string) => {
    await page.goto(`/plants/${id}/report`); await ready(page);
    await page.locator('#r-setting').selectOption('greenhouse');
    await page.locator('#r-hemi').getByRole('radio', { name: 'Northern' }).check();
    await page.locator('#r-words').fill('Dry from October.');
  };
  await start('fr1');
  await expect(page.locator('#r-why-memory')).toContainText('lines on two days or more. The day you got it does not count, nor does a last watering or repotting that an imported sheet brought.');
  await expect(page.locator('#r-held')).toHaveText('From your record: acquired Sep 2015, 12 cm pot.');
  let card = await named(page, 'Thin Log');
  await expect(card).toContainText('From memory');
  await expect(card).toContainText('acquired Sep 2015, by their own record');
  await expect(card).not.toContainText('From their record');
  await start('fr2');
  await expect(page.locator('#r-why-memory')).toHaveCount(0);
  await expect(page.locator('#r-held')).toHaveText('From your record: acquired Sep 2015, 12 cm pot, 2 waterings, 1 repot.');
  await expect(fold(page)).not.toHaveAttribute('open', '');
  await expect(page.locator('#r-nothing-yet')).toHaveText('Nothing is posted until you press Post on the next screen.');
  await page.locator('#r-preview').click();
  card = page.locator('#report-preview .rcard');
  await expect(card).toContainText('From their record: 2 waterings · 1 repot · log from May 2026 to Jun 2026');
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
