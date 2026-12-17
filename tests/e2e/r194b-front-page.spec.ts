/**
 * Round 194 (docs/REVIEW-ROUND-194.md; the review hand-off's round 72, the home page as mocks 5a and 5b draw it, the
 * owner's decision 5). Proves, on the test corpus (five species; its lead is Copiapoa cinerea, Welwitschia's record there
 * holding no climate; its one door is Cacti, two species):
 *
 * 1. The pitch (round 271: UX-5 part 3's), both counts the index's, the whole line shown on a phone; the doors (under
 *    Browse since round 271) draw a door for each door family the reference holds, with the count its browse view lists;
 *    the lead photograph's credit says iNaturalist's mark in the species page's words.
 * 2. The lead species' six cards under it are the cards its own page opens with, each a link to that page; no panel.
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
  await expect(what).toHaveText([`${total} species, every figure with its source. Free and open source, with no account.`]);
  await expect(page.locator('#front-ref .partwhat')).toContainText(`A habitat climate for ${climate} of ${total} species`);
  // The privacy words were hidden on a phone (72.6): the whole paragraph is drawn at every width.
  for (const p of await what.all()) expect(await p.evaluate((e) => getComputedStyle(e).display !== 'none' && [...e.querySelectorAll('*')].every((x) => getComputedStyle(x).display !== 'none'))).toBe(true);
  // One door on this corpus: Cacti, its families in its name, its count the browse view's.
  const doors = page.locator('#front-doors a.door');
  await expect(doors).toHaveCount(1);
  await expect(doors.first()).toHaveAttribute('href', '/browse?f=cactaceae');
  await expect(doors.first()).toHaveAttribute('title', 'Cactaceae');
  const n = (await doors.first().locator('.dn').innerText()).trim();
  expect(await doors.first().evaluate((a) => a.textContent!.replace(/\s+/g, ' ').trim())).toBe(`Cacti (Cactaceae) ${n}`);
  // iNaturalist's mark on the lead photograph, in the species page's words (`markWords`). Round 271 (the owner's decision
  // of 17 December): the front page's photograph is a wild one where the species has one, as the fixture's lead does.
  await expect(page.locator('#lead-photo-mark')).toHaveText('Not marked cultivated (iNaturalist).');
  await doors.first().click();
  await expect(page).toHaveURL(/\/browse\?f=cactaceae$/);
  await expect(page.locator('.count').first()).toHaveText(`${n} species`);
});

test('r194b 2: the lead species\' six cards are its page\'s, each a link to it', async ({ page }) => {
  await page.goto('/'); await ready(page);
  const slug = (await page.locator('.fronthero .herosrc a').getAttribute('href'))!; // round 271: "The whole page →" on the hero card
  const cards = page.locator('#front-six dl.six .card');
  await expect(cards).toHaveCount(6);
  // Each card's label and figure. Round 270: from 900 px the species page draws the phone's tile, whose words under the
  // figure are its short form, so the words are not compared; a card with no figure (Ground with no elevation) is said so (on 456ae364 the full text was, and r194b 2 FAILED).
  const read = (cs: Element[]) => cs.map((c) => `${(c.querySelector('dt') as HTMLElement).innerText} ${(c.querySelector('.fig') as HTMLElement | null)?.innerText ?? 'no figure'}`.replace(/\s+/g, ' ').trim());
  const front = await cards.evaluateAll(read);
  const hrefs = await cards.evaluateAll((cs) => cs.map((c) => c.querySelector('a.open')?.getAttribute('href')));
  expect(hrefs.every((h) => h?.startsWith(`${slug}#`))).toBe(true);
  expect(hrefs[5]).toBe(`${slug}#ground`);
  await expect(page.locator('#front-six .sixpanel')).toHaveCount(0); // the page holds the panels
  await page.goto(slug); await ready(page);
  const own = await page.locator('.sixw dl.six .card').evaluateAll(read);
  expect(front).toEqual(own);
});

test('r194b 3: the order under the box, the starters one a day from each door, Changed lately at the foot', async ({ page }) => {
  await page.goto('/'); await ready(page);
  const order = await page.evaluate(() => ['section.fronthero', '#front-six', '#front-ref', '#front-growers', '#front-plants', '#front-how', 'section.browselate.front', '#front-doors', 'section.featured', 'section.latefoot'].map((s) => { const e = document.querySelector(s); return e ? e.getBoundingClientRect().top + scrollY : -1; }));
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
