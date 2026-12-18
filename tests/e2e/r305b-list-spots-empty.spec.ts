/**
 * Round 305 (the reviewer's reply 11; the coordinator's condition of 17 December: "the spots must be exact and invisible
 * when empty: no heading, no gap, no shift, and tested so"). Every source's card ships not shown, so on every page of
 * the live site DATA-1's six new spots are empty. This proves, on every fixture species page as served and drawn:
 *
 * Round 327 (the push that turned five of the six spots' words in lists.ts, with tests/e2e/r297s-spots-filled.spec.ts;
 * `cold` waits for round 315, so its wrapper is still on no page): the
 * fixture's read has a card for each spot, and Hesperocyparis lusitanica takes a fact of each, so 1 and 2 are asked of
 * the four fixture pages that take nothing from it. On those, one thing is drawn that was not: "Lists asked for this
 * page", closed, which says of each list that it gave the page nothing and why (rule 2: never read as "none"). Every
 * other spot is still nothing there. With no read at all (the live site until a list is shown) no spot adds anything
 * to the page's load: tests/unit/r305a 1 and r291d 1.
 *
 * 1. No spot draws anything: no "What it grows on" section, heading, index row or tab; no line under the life form or
 *    the cold figures; no names row; no "Lists asked for this page". The life form row reads as it did, Kew's words last.
 * 2. Nothing a spot holds a place for is in the page: none of the spots' classes or ids is in the HTML as sent.
 * 3. The round's one visible change (the reviewer's reply 11, part 1): the fact list of "What it is" reads Family,
 *    Described by, Native to, Life form, Group, Ecoregion, the list sources' rows, Your plants, each where the page has
 *    it; Ecoregion and the sources' rows (one value, drawn in one place) stood before Life form until this round. No
 *    fixture page has an Ecoregion and a Life form or Group together, so the move is seen on Hesperocyparis
 *    lusitanica, which has a Life form and takes a row of "What it is": the row was drawn before Life form, and is now
 *    after it, last but for Your plants. Copiapoa humilis (an Ecoregion, no Life form or Group) keeps its order. Every
 *    fixture page is checked to read in the order above.
 *    Run on 27396b7d's build (Chromium, 17 December 2026): 3 FAILED there (the row 4th, Life form 5th); 1 and 2 passed.
 *
 * Measured on the HTML, by a probe beside this file (two builds served side by side, 17 December 2026): every fixture
 * page, in both units, is the same on 27396b7d and on this round in every byte but Svelte's hydration comments.
 * On 27396b7d this file passes (no spot existed): it guards that an empty spot stays nothing. The bytes are the probe's,
 * not this file's: the probe caught a first draft's extra space between two index links ("</a>  <a"), which this file
 * would not have seen; that is in docs/REVIEW-ROUND-305.md.
 */
import { test, expect, type Page } from '@playwright/test';

test.use({ serviceWorkers: 'block' });
async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }
const PAGES = ['copiapoa-cinerea', 'copiapoa-humilis', 'hesperocyparis-lusitanica', 'refusia-testii', 'welwitschia-mirabilis'];
/** The pages that take nothing from the fixture's read (none, not matched, not asked, and a page in no shard). */
const TAKE_NOTHING = PAGES.filter((s) => s !== 'hesperocyparis-lusitanica');

test.describe('r305b: DATA-1\'s spots draw nothing when empty', () => {
  for (const slug of TAKE_NOTHING) {
    test(`r305b 1 and 2: ${slug} @phone`, async ({ page, request }) => {
      const html = await (await request.get(`/species/${slug}`)).text();
      for (const mark of ['s-ground', 'class="ground', 'gphoto', 'glines', 'spotcold', 'What it grows on', 'Grows on<', 'id="ls-'])
        expect(html, `${slug} sends ${mark}`).not.toContain(mark);
      await page.goto(`/species/${slug}`); await ready(page);
      await expect(page.locator('#s-ground, .ground, .spotcold, a[href="#s-ground"], [id^="ls-"]')).toHaveCount(0);
      // The one spot a read fills on a page that takes nothing: the closed list of what each list gave it.
      await expect(page.locator('details#lists-asked')).toHaveCount(1);
      expect(await page.locator('details#lists-asked').evaluate((e) => (e as HTMLDetailsElement).open)).toBe(false);
      await expect(page.getByText('What it grows on')).toHaveCount(0);
      const lf = page.locator('dt', { hasText: 'Life form' });
      if (await lf.count()) await expect(lf.locator('xpath=following-sibling::dd[1]')).toHaveText(/in Kew's words$/);
    });
  }
});

const ORDER = ['Family', 'Described by', 'Native to', 'Life form', 'Group', 'Ecoregion', 'a list source', 'Your plants'];
async function factOrder(p: Page, slug: string): Promise<string[]> {
  await p.goto(`/species/${slug}`); await ready(p);
  return p.locator('dl.whatlist > div').evaluateAll((rows) => rows.map((r) => (r.id.startsWith('ls-') ? 'a list source' : (r.querySelector('dt')?.textContent ?? '').trim())));
}
test('r305b 3: the fact list\'s order, Ecoregion and the sources\' rows after Group @phone', async ({ page }) => {
  const hesper = await factOrder(page, 'hesperocyparis-lusitanica');
  expect(hesper).toContain('Life form');
  expect(hesper.indexOf('a list source')).toBeGreaterThan(hesper.indexOf('Life form'));
  for (const slug of PAGES) {
    const known = (await factOrder(page, slug)).filter((l) => ORDER.includes(l));
    expect(known, slug).toEqual([...known].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)));
  }
  expect(await factOrder(page, 'copiapoa-humilis')).toContain('Ecoregion');
});
