/**
 * Round 297 (docs/REVIEW-ROUND-297.md): what the round adds to a list source's rows, as the reviewer's reply 11 draws
 * them, on the fixture corpus's made-up source (fixtures/lists.json: Testus et al. 2020 is no publication):
 * 1. the rows of a spot stand by their order numbers, not by the cards' own order: on Hesperocyparis lusitanica "Growth
 *    form" (a later card, order 10) is above "Seed dormancy" (order 20) in "What it is"; in "Where it grows wild" the
 *    figures (5), then one source's two rows (6 and 7), then the row with no number; so in the HTML as sent;
 * 2. one source draws two rows from the two parts of its entry, each with its own label and credit; a credit's linked
 *    words lead to the source, or to a page of the site where the card says so;
 * 3. a scale's values are small figures, each with its name above and what a higher value means under it, and they fit
 *    at the desktop's width and the phone's, in light and dark: no sideways scroll, every figure inside the row (the
 *    pictures are kept as test-results/r297c-*.png);
 * 4. a page a source holds with nothing drawn (Copiapoa cinerea), and one whose name is not matched, draw no row and
 *    name no source;
 * 5. /about/data prints, from the same cards: a source's table of terms; its notes; and what the words of "Lists asked
 *    for this page" mean, at the address that list links;
 * 6. a card in a spot the page does not draw yet draws nothing and is on no About page (the fixture's test-life and
 *    test-organ): its source would otherwise be named and seen nowhere.
 * No test resizes at run time: each runs at the desktop's width and at the phone's (@phone).
 *
 * On 27396b7d (main before this round) 1, 2, 3 and 5 rest on what the round adds (order, a card's own rows, figures,
 * the table of terms and the notes) and cannot pass; 4 and 6 hold what must stay true. Not run on that tip.
 */
import { test, expect, type Page } from '@playwright/test';

async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }
const ids = (p: Page, within: string) => p.locator(`${within} [id^="ls-"]`).evaluateAll((els) => els.map((e) => e.id));

test('r297c 1: the rows of a spot stand by their order numbers @phone', async ({ page, request }) => {
  await page.goto('/species/hesperocyparis-lusitanica');
  await ready(page);
  expect(await ids(page, 'dl.whatlist')).toEqual(['ls-test-form', 'ls-test-dormancy']);
  expect(await ids(page, '[data-fold="s-habitat"]')).toEqual(['ls-test-values', 'ls-test-range-naturalised', 'ls-test-range-invasive', 'ls-test-naturalised']);
  await expect(page.locator('#ls-test-form dt')).toHaveText('Growth form');
  await expect(page.locator('#ls-test-form dd')).toContainText('climber and hemiepiphyte');
  // Drawn by the server in that order: the HTML as sent.
  const html = await (await request.get('/species/hesperocyparis-lusitanica')).text();
  const at = (id: string) => html.indexOf(`id="${id}"`);
  expect(at('ls-test-form')).toBeGreaterThan(0);
  expect(at('ls-test-form')).toBeLessThan(at('ls-test-dormancy'));
  expect(at('ls-test-values')).toBeLessThan(at('ls-test-range-naturalised'));
  expect(at('ls-test-range-invasive')).toBeLessThan(at('ls-test-naturalised'));
});

test('r297c 2: one source, two rows, each with its label and its credit @phone', async ({ page }) => {
  await page.goto('/species/hesperocyparis-lusitanica');
  await ready(page);
  const nat = page.locator('#ls-test-range-naturalised'), inv = page.locator('#ls-test-range-invasive');
  // An item of the page's own list (round 305's page): the label in a line of its own over the value and the credit.
  await expect(nat.locator('> b')).toHaveText('Naturalised in Testland');
  await expect(nat).toHaveText('Naturalised in TestlandBermuda, Channel Islands, Florida, Great Britain, Hawaii, New South Wales, New Zealand North, Réunion, Spain, Victoria and 9 more areas · Testus 2.0, by Kew’s areas · its terms by a fixed table');
  await expect(inv.locator('> b')).toHaveText('Reported as invasive in Testland');
  await expect(inv).toHaveText('Reported as invasive in TestlandChina South-Central · Testus 2.0');
  // The linked words: the source, and a page of the site.
  await expect(nat.getByRole('link', { name: 'Testus 2.0' })).toHaveAttribute('href', 'https://example.org/testus-2020');
  await expect(nat.getByRole('link', { name: 'its terms by a fixed table' })).toHaveAttribute('href', '/about/data#ls-terms-test-dormancy-0');
  // The credit is the third ink, the value the text's.
  const [value, credit] = await nat.evaluate((el) => [getComputedStyle(el).color, getComputedStyle(el.querySelector('.ls-cr')!).color]);
  expect(credit).not.toBe(value);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`r297c 3: a scale's values are small figures, and they fit, ${scheme} @phone`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/species/hesperocyparis-lusitanica');
    await ready(page);
    const row = page.locator('#ls-test-values');
    await expect(row.locator('> b')).toHaveText('In Testland’s vegetation · indicator values, each on a scale of 0 to 10');
    const figures = row.locator('ul > li');
    await expect(figures).toHaveCount(5);
    await expect(figures.locator('b')).toHaveText(['5.5', '4.4', '6.7', '8.7', '7.7']);
    await expect(figures.nth(2)).toHaveText('Soil reaction6.7higher: more alkaline ground');
    await expect(row.locator('.ls-cr')).toHaveText('Testus 2.0, Testus et al. 2020 · where it is found in Testland’s vegetation, not what a plant needs');
    // The figure is the larger and stands on a line of its own; its name and its note are the small ink.
    const [big, small] = await figures.first().evaluate((li) => [parseFloat(getComputedStyle(li.querySelector('b')!).fontSize), parseFloat(getComputedStyle(li).fontSize)]);
    expect(big).toBeGreaterThan(small);
    expect(await figures.first().locator('b').evaluate((b) => getComputedStyle(b).display)).toBe('block');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const fits = await row.evaluate((el) => {
      const a = el.getBoundingClientRect(), b = el.closest('[data-fold="s-habitat"]')!.getBoundingClientRect();
      return a.left >= b.left - 0.5 && a.right <= b.right + 0.5 && [...el.querySelectorAll('li')].every((li) => { const r = li.getBoundingClientRect(); return r.left >= a.left - 0.5 && r.right <= a.right + 0.5 && li.scrollWidth <= li.clientWidth + 1; });
    });
    expect(fits).toBe(true);
    await row.scrollIntoViewIfNeeded();
    await page.locator('[data-fold="s-habitat"]').screenshot({ path: `test-results/r297c-wild-${info.project.name}-${scheme}.png` });
    await page.locator('#ls-test-form').scrollIntoViewIfNeeded();
    await page.locator('[data-fold="s-summary"]').screenshot({ path: `test-results/r297c-what-${info.project.name}-${scheme}.png` });
  });
}

test('r297c 4: a page a source holds with nothing drawn, or whose name is not matched, draws no row', async ({ page }) => {
  for (const slug of ['copiapoa-cinerea', 'copiapoa-humilis']) {
    await page.goto(`/species/${slug}`);
    await ready(page);
    await expect(page.locator('dl.whatlist'), slug).toBeVisible();
    await expect(page.locator('[id^="ls-"]'), slug).toHaveCount(0);
    await expect(page.locator('main'), slug).not.toContainText('Testus');
  }
});

test('r297c 5: /about/data prints a source\'s terms, its notes and what the asked list\'s words mean @phone', async ({ page }) => {
  await page.goto('/about/data');
  await ready(page);
  await expect(page.locator('table.terms')).toHaveCount(1);
  const t = page.locator('#ls-terms-test-dormancy-0');
  await expect(t.locator('caption')).toHaveText('The made-up codes of Testus et al. 2020');
  await expect(t.locator('thead th')).toHaveText(["The file's code", 'What the row says']);
  await expect(t.locator('tbody tr')).toHaveCount(2);
  await expect(t.locator('tbody tr').first().locator('td')).toHaveText(['PD', 'physiological']);
  // On a phone the table is read as the licences' is: each term a block, what it says under it, the head kept for a screen reader.
  if ((page.viewportSize()?.width ?? 1280) <= 520) {
    await expect(t.locator('thead')).toHaveCSS('position', 'absolute');
    await expect(t.locator('tbody td').first()).toHaveCSS('display', 'block');
  }
  // The address "Lists asked for this page" links, with each state's word said once, and the source's note under it.
  const lists = page.locator('#lists');
  for (const word of ['Taken', 'No entry', 'Name not matched', 'Not shown', 'Not asked']) await expect(lists.locator('b', { hasText: new RegExp(`^${word}$`) }), word).toHaveCount(1);
  await expect(lists).toContainText('that is not a statement about the plant');
  await expect(page.locator('#ls-note-test-values-0')).toHaveText('Testus et al. 2020. A made-up note: the values are shown only where the test says so.');
  await expect(page.locator('#ls-row-test-dormancy')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('r297c 6: a card in a spot the page does not draw yet is drawn nowhere and on no About page', async ({ page, request }) => {
  const html = await (await request.get('/species/hesperocyparis-lusitanica')).text();
  for (const id of ['ls-test-life', 'ls-test-organ', 'ls-test-soil']) expect(html, id).not.toContain(`id="${id}"`);
  expect(html).not.toContain('class="ls-asked"');
  await page.goto('/about/data');
  await ready(page);
  await expect(page.locator('#ls-row-test-life')).toHaveCount(0);
  await expect(page.locator('#ls-row-test-organ')).toHaveCount(0);
  await expect(page.locator('tbody tr[id^="ls-row-"]')).toHaveCount(5);
});
