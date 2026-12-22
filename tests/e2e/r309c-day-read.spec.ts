/**
 * Round 309 (the reviewer's reply 15; rule 1; the owner's D52): the pages the list marks 'held' (src/lib/ui/ref/
 * habitat-pages.ts) say each habitat figure's source and the day it was read, as drawn. Proves:
 *
 * 1. The front page: the hero card's line and the pair's line under its five rows each say a day read; the pair's foot
 *    is "Each figure from its species page."; "Compare these two" opens a page that holds the pair's five rows in the
 *    same words with the same figures (the reviewer: the pair said 1.3 °C and Compare's cold row 3.7 °C), and its own
 *    source line under the table with a day read.
 * 2. The species page: every source line of the six cards' panels says its day (CHELSA, NASA POWER, ETOPO: every habitat
 *    figure on the page is from one of them), and the page states the climate's day of the record of sources.
 * 3. A plant's record and its payoff: the habitat line under "How it compares" and the payoff's figure each say the day.
 * 4. The interim form, which the live site serves between round 309's deploy and the index step that writes the sheets
 *    again: from a sheet without `src` the record names the sources, sends the reader to the species page for the day,
 *    and claims no day of its own; the payoff draws no day line.
 * 5. The front page's "A few to start with": every tile's photograph has an empty alt (its link names the species), and
 *    each tile that draws a credit draws a line of words (round 309's tiles take their photograph's own credit).
 *
 * On 3073e80f: 1 FAILED (no line under the pair, the foot "…, with its source.", no day on Compare and no pair rows
 * there); 3 FAILED (no #habitat-src, no #payoff-read); 2 passed (the panels said their days since round 156); 5 written
 * on 17 December from r309a's reading of the markup (the house rule, r85q-source-text), to pass there as here.
 */
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { png240 } from './r62w-shapes';
import { ready } from './helpers/smoke';
import { allowWrites } from './helpers/pace';
import { addAndWait } from './helpers/added';

test.use({ serviceWorkers: 'block' });

/** source-line.ts's READ_DAY, written out (r309b holds that the two are the same): one day, the panels' ISO day, or a span. */
const READ_DAY = /\bread (?:\d{4}-\d{2}-\d{2}|\d{1,2} [A-Z][a-z]+ \d{4}|between \d{1,2} [A-Z][a-z]+(?: \d{4})? and \d{1,2} [A-Z][a-z]+ \d{4})/;
const ROWS = ['Coldest night of a typical year', 'Coldest on record', 'Warmest month, daily high', 'Rain in a year', 'Light, low to high month'];

test('r309c 1: the hero and the pair say their day read; Compare holds the pair\'s five rows and its own line', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await expect(page.locator('.fronthero .herosrc span')).toHaveText(READ_DAY);
  const pair = page.locator('#front-pair');
  const lines = pair.locator('.pairsrc');
  expect(await lines.count()).toBeGreaterThan(0);
  for (const t of await lines.allTextContents()) expect(t).toMatch(READ_DAY);
  await expect(pair.locator('.pairfoot span')).toHaveText('Each figure from its species page.');
  await expect(pair.locator('tbody th')).toHaveText(ROWS);
  const shown = await pair.locator('tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent!.trim())));
  await pair.locator('#front-pair-compare').click();
  await expect(page).toHaveURL(/\/compare\?s=/);
  await ready(page);
  const rows = page.locator('.cmp .pairrow');
  await expect(rows.locator('.rowlab')).toHaveText(ROWS);
  for (let i = 0; i < ROWS.length; i++) {
    const cells = (await rows.nth(i).locator('.cell').allTextContents()).map((t) => t.trim());
    // The same figure, in the same units: the pair's cell, its note in brackets where it has one.
    expect(cells.map((c) => c.replace(/\s+/g, ' ')), ROWS[i]).toEqual(shown[i].map((c) => c.replace(/\s+/g, ' ')));
  }
  const src = page.locator('.cmpsrc');
  expect(await src.count()).toBeGreaterThan(0);
  for (const t of await src.allTextContents()) expect(t).toMatch(READ_DAY);
});

test('r309c 2: the species page says the day of every source its habitat figures come from @phone', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const panels = await page.locator('.psrc').allTextContents();
  expect(panels.length).toBeGreaterThan(0);
  for (const t of panels) expect(t).toMatch(READ_DAY);
  // The record of sources' day for the climate (the fixture's: 20 September 2026), in the panels' words.
  expect(panels.join(' ')).toContain('read 2026-09-20');
});

/** A space with its floor set, and a Copiapoa cinerea added in it from its species page: the payoff opens. */
async function addInSpace(page: Page, name: string) {
  await page.goto('/places'); await ready(page);
  await page.getByRole('button', { name: 'New space' }).click();
  await page.fill('#loc-name', name);
  await page.selectOption('#loc-kind', 'room');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  const row = page.locator('.tree .row', { hasText: name });
  await expect(row).toBeVisible();
  await row.click();
  await expect(page).toHaveURL(/\/places\/[^/?]+$/);
  await page.goto(`${page.url()}?edit=1`); await ready(page);
  await page.fill('#e-floor', '2');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('#e-floor')).toHaveCount(0);
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await page.getByRole('link', { name: 'Add one to my plants' }).click();
  await expect(page).toHaveURL(/\/plants\/new\?species=/);
  await ready(page);
  const opt = await page.locator('#f-loc option', { hasText: name }).getAttribute('value');
  await page.selectOption('#f-loc', opt!);
  await addAndWait(page, () => page.getByRole('button', { name: /^Add/ }).click());
  await expect(page.locator('#payoff-line')).toContainText('the average coldest night of the year where it grows wild'); // the cold floor until round 359
}

test('r309c 3: a plant\'s record and its payoff say the day the habitat\'s figure was read', async ({ page }) => {
  allowWrites(30_000);
  await addInSpace(page, 'West sill');
  await expect(page.locator('#payoff-read')).toHaveText(READ_DAY);
  await expect(page.locator('#payoff-read')).toHaveText("The habitat's figure: NASA POWER, 39 years at a typical spot in the range, read 20 September 2026."); // named with its source since round 359, whose sentence holds none
  // The habitat line, in the "How it compares" fold (drawn closed: its words are on the page all the same).
  await expect(page.locator('#habitat-src')).toHaveCount(1);
  expect(await page.locator('#habitat-src').textContent()).toMatch(READ_DAY);
});

test('r309c 4: from a sheet built before round 309 (no sources held) the record sends the reader to the species page for the day, and claims none', async ({ page }) => {
  allowWrites(30_000);
  // The sheets as an index written before round 309 serves them: every sheet without `src`.
  await page.route('**/api/sheets?**', async (r) => {
    const res = await r.fetch();
    const sheets = (await res.json()) as Array<Record<string, unknown>>;
    await r.fulfill({ response: res, json: sheets.map(({ src: _src, ...rest }) => rest) });
  });
  await addInSpace(page, 'North sill');
  await expect(page.locator('#payoff-read')).toHaveText("The habitat's figure: NASA POWER, 39 years at a typical spot in the range."); // its source since round 359, and no day claimed (no line at all before)
  const line = (await page.locator('#habitat-src').textContent())!.replace(/\s+/g, ' ').trim();
  expect(line).toBe("The habitat's figures: CHELSA and NASA POWER; its species page says the day each was read.");
  expect(line).not.toMatch(READ_DAY);
  await expect(page.locator('#habitat-src a')).toHaveAttribute('href', /\/species\/copiapoa-cinerea#s-climate$/);
});

test('r309c 5: the starters\' photographs are decorative, and a credit drawn is words @phone', async ({ page }) => {
  // The photograph host's answer stands in, so each tile draws its image (the fixture's photographs are not on the host,
  // and a tile whose photograph fails draws its placeholder, with no address to read).
  const img = png240();
  await page.route((u) => u.hostname.startsWith('img.'), (r) => r.fulfill({ status: 200, contentType: 'image/png', body: img }));
  await page.goto('/'); await ready(page);
  const strip = page.locator('section.featured', { has: page.getByRole('heading', { name: 'A few to start with' }) });
  const tiles = strip.locator('a.ftile');
  expect(await tiles.count()).toBeGreaterThan(0);
  for (const alt of await tiles.locator('img').evaluateAll((im) => im.map((i) => i.getAttribute('alt')))) expect(alt).toBe('');
  for (const t of await strip.locator('.fcred').allTextContents()) expect(t.trim()).toMatch(/\w/);
  // Round 309's mend of 18 December (rule 3): each tile's photograph is its index entry's, its species page's lead. A guard,
  // not a proof of the mend: the fixture's pages hold no photograph marked cultivated, so the index's photograph is also
  // the wild rule's pick, and this passed on round 320's tree too (r309f holds the rule's removal).
  const thumbOf = new Map((JSON.parse(readFileSync('fixtures/dossiers/index.json', 'utf8')) as Array<{ slug: string; thumb?: string }>).map((e) => [e.slug, /photos\/(\d+)\//.exec(e.thumb ?? '')?.[1] ?? null]));
  const shown = await tiles.evaluateAll((as) => as.map((a) => [a.getAttribute('href')!.replace(/^\/species\//, ''), a.querySelector('img')?.getAttribute('src') ?? '']));
  expect(shown.filter(([, src]) => src).length, 'tiles with a photograph').toBeGreaterThan(0);
  for (const [slug, src] of shown) if (src) expect(src, slug).toContain(`/${thumbOf.get(slug)}/`);
});
