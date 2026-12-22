/**
 * Round 194 (docs/REVIEW-ROUND-194.md; the review hand-off's round 72, the home page as mocks 5a and 5b draw it, the
 * owner's decision 5). Proves, on the test corpus (five species; its lead is Copiapoa cinerea, Welwitschia's record there
 * holding no climate; its one door is Cacti, two species):
 *
 * 1. The pitch (round 271: UX-5 part 3's), both counts the index's, the whole line shown on a phone; the doors (under
 *    Browse since round 271) draw a door for each door family the reference holds, with the count its browse view lists;
 *    the lead photograph's credit says iNaturalist's mark in the species page's words.
 * 2. Gone with round 360: the lead species' six cards left the front page (today's plant: r360b).
 * 3. The order under the box (round 271: part 3's): the hero card with the six, the three parts, how it is made, Browse
 *    with the doors under it, "A few to start with" (one a day from each door), then "Changed lately" at the foot; the
 *    Browse table in plain words.
 * 4. Browse reads an address of several families: their species, a title naming each, a pill for each.
 *
 * On 941092c: 1 FAILED (the H1 "5 species, and every figure says where it came from."; no doors; "Today's figure"; the
 * credit with no mark); 2 FAILED (no cards on the front page); 3 FAILED ("Changed lately" beside Browse, above the tiles;
 * "Grown by someone"; the tiles the strip's); 4 FAILED (f=cactaceae,welwitschiaceae read as no family: 5 species).
 */
import { test, expect, type Page } from '@playwright/test';
import { servePhotos } from './r62w-shapes';

test.use({ locale: 'en-GB' });
async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

test('r194b 1: the pitch, the doors with their views\' counts, the kicker and the credit\'s mark @phone', async ({ page }) => {
  await servePhotos(page); // round 271: the photographs answered (the runner refuses outside hosts, and a photograph that did not load is the placeholder)
  await page.goto('/?by=genus'); await ready(page);
  const facts = (await page.locator('.factsline, .headwrap').first().innerText()).replace(/\s+/g, ' ');
  const [, total, climate] = /([\d,]+) (?:plant )?species.*?(?:for |· )([\d,]+)(?: of them| with habitat climate)/.exec(facts)!;
  await page.goto('/'); await ready(page);
  // Round 271 (UX-5 part 3, items 2 and 3): the three-line headline and one line under it, the count the index's; the
  // habitat-climate count is in "The reference" now (r271b).
  await expect(page.locator('#front-h')).toHaveText('Where each plant grows wild. How others grow it. A record of your own.');
  const what = page.locator('.frontwhat');
  await expect(what).toHaveText(['Look up a plant and see the climate it comes from: every month of the year, and, for most, the coldest nights in 44 years. Every figure shows where it came from.']); // round 360
  await expect(page.locator('#front-proof div').nth(1)).toHaveText(new RegExp(`habitat climates, of ${total} species\\s*${climate}`));
  // The privacy words were hidden on a phone (72.6): the whole paragraph is drawn at every width.
  for (const p of await what.all()) expect(await p.evaluate((e) => getComputedStyle(e).display !== 'none' && [...e.querySelectorAll('*')].every((x) => getComputedStyle(x).display !== 'none'))).toBe(true);
  // One door on this corpus: Cacti, its families in its name, its count the browse view's.
  const doors = page.locator('#front-doors a.door');
  await expect(doors).toHaveCount(1);
  await expect(doors.first()).toHaveAttribute('href', '/browse?f=cactaceae');
  await expect(doors.first()).toHaveAttribute('title', 'Cactaceae');
  const n = (await doors.first().locator('.dn').innerText()).trim();
  expect(await doors.first().evaluate((a) => a.textContent!.replace(/\s+/g, ' ').trim())).toBe(`Cacti (Cactaceae) ${n}`);
  // The mark on today's plant's photograph, in the species page's words (`markWords`): since round 360 it is the
  // page's own lead, not a wild pick.
  await expect(page.locator('#today-photo-mark')).toHaveText('In cultivation.'); // the fixture's lead is a cultivated plant's
  await doors.first().click();
  await expect(page).toHaveURL(/\/browse\?f=cactaceae$/);
  await expect(page.locator('.count').first()).toHaveText(`${n} species`);
});

test('r194b 3: the order down the page, the starters one a day from each door, Changed lately at the foot', async ({ page }) => {
  await page.goto('/'); await ready(page);
  // Round 360: the first visit's order (r360b holds the whole of it); what it replaced stands at the foot, in its old order.
  // r194b 2 (the lead species' six cards on the front page) went with the cards: today's plant shows three (r360b 2).
  const order = await page.evaluate(() => ['#front-today', '#front-proof', '#front-do', '#front-growers', '#front-how', '#front-plants', 'section.browselate.front', '#front-doors', 'section.featured', 'section.latefoot'].map((s) => { const e = document.querySelector(s); return e ? e.getBoundingClientRect().top + scrollY : -1; }));
  expect(order.every((y) => y >= 0)).toBe(true);
  expect([...order].sort((a, b) => a - b)).toEqual(order);
  // One door on this corpus, so one tile: its one species with a photograph.
  await expect(page.locator('section.featured h2')).toHaveText('A few to start with');
  await expect(page.locator('section.featured .ftile')).toHaveCount(1);
  await expect(page.locator('section.featured .ftile').first()).toHaveAttribute('href', '/species/copiapoa-cinerea');
  // The Browse table in plain words (72.17).
  await expect(page.locator('table.browse tr a')).toHaveText(['By country or region', 'By family', 'By genus', 'Recorded in cultivation (iNaturalist)', 'Ready-made views']);
  await expect(page.locator('section.browselate.front .lateline')).toHaveCount(0);
});

test('r194b 4: browse by several families', async ({ page }) => {
  await page.goto('/browse?f=cactaceae,welwitschiaceae'); await ready(page);
  await expect(page.locator('.count').first()).toHaveText('3 species');
  await expect(page.locator('p.title').first()).toHaveText('Cactaceae or Welwitschiaceae');
  await expect(page.getByRole('link', { name: /Family: Cactaceae/ })).toHaveCount(1);
  await expect(page.getByRole('link', { name: /Family: Welwitschiaceae/ })).toHaveCount(1);
});
