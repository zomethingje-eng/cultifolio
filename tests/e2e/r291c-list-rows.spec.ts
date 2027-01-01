/**
 * Round 291 (DATA-1's step 1; docs/REVIEW-ROUND-291.md): a list source's rows on the species page and on /about/data,
 * on the fixture corpus's made-up source (fixtures/lists.json: Testus et al. 2020 is no publication):
 * 1. a page that takes its facts (Hesperocyparis lusitanica) has the row in "What it is": the label, what the source
 *    states, and the credit with its version, its licence and the day read, the credit linked; and the line in
 *    "Where it grows wild"; both are in the HTML the server sends, before any script runs; their style attributes
 *    are applied and the site's Content-Security-Policy refuses nothing on the page (no violation event, none said
 *    in the console);
 * 2. a page that is not matched (Copiapoa humilis) draws no row and nowhere says "none" of the source; a page with
 *    none (Copiapoa cinerea), one not asked (Refusia testii, no Kew name) and one that joined after the read
 *    (Welwitschia mirabilis) draw no row: a list of some plants says nothing of the others;
 * 3. /about/data's licences table has one row for each source the read shows, from the same cards: what it gives,
 *    that it is in no species file, the source with its version and the day read, and its licence;
 * 4. the facts are in no species file, CSV or feed (they are joined when a page is served), as the table says;
 * 5. at 390 px and at 1,280 px, in light and dark, the rows fit: no sideways scroll, the row inside the fact list's
 *    width (the pictures are kept as test-results/r291c-*.png).
 *
 * On 06f1dd13 (round 290's tip): 1, 3 and 5 FAILED (no row on the page or in the table); 2 and 4 passed and must
 * keep passing.
 */
import { test, expect, type Page } from '@playwright/test';

async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }
const CREDIT = 'Testus et al. 2020, version 2, CC BY 4.0; read 17 December 2026';

test('r291c 1: a page that takes its facts: the row in "What it is" and the line in "Where it grows wild" @phone', async ({ page, request }) => {
  // Round 297: the rows are drawn by the server and styled by a few rules of a stylesheet the species page imports
  // (src/lib/ui/lists.css), no longer by style attributes. That the policy refuses nothing on the page is still held here, as
  // r82o-csp holds it: in the page's own event and in the console.
  await page.addInitScript(() => {
    (window as unknown as { __refused: string[] }).__refused = [];
    document.addEventListener('securitypolicyviolation', (e) => (window as unknown as { __refused: string[] }).__refused.push(`${e.effectiveDirective} ${e.blockedURI}`));
  });
  const said: string[] = [];
  page.on('console', (m) => { if (/content security policy/i.test(m.text())) said.push(m.text()); });
  await page.goto('/species/hesperocyparis-lusitanica');
  await ready(page);
  const row = page.locator('dl.whatlist > #ls-test-dormancy');
  await expect(row.locator('dt')).toHaveText('Seed dormancy');
  await expect(row.locator('dd')).toHaveText(`physiological (PD) · ${CREDIT}`);
  await expect(row.getByRole('link', { name: 'Testus et al. 2020' })).toHaveAttribute('href', 'https://example.org/testus-2020');
  await expect(row).toHaveAttribute('data-ls', 'taken');
  const line = page.locator('[data-fold="s-habitat"] #ls-test-naturalised');
  // Round 297 (the reviewer's reply 11; round 305's page): an item of the page's own list there, the label in a line
  // of its own over the value and the credit.
  await expect(line.locator('> b')).toHaveText('Naturalised');
  await expect(line).toHaveText(`Naturalisedin 3 regions outside its native range · ${CREDIT}`);
  expect(await line.locator('> b').evaluate((b) => getComputedStyle(b).display)).toBe('block');
  // The stylesheet's classes are applied: the item's own padding and wrapping, the credit's muted ink.
  expect(await line.evaluate((el) => { const c = getComputedStyle(el); return `${c.paddingTop} ${c.overflowWrap}`; })).toBe('10px anywhere');
  const inks = await row.evaluate((el) => [getComputedStyle(el.querySelector('dd')!).color, getComputedStyle(el.querySelector('.ls-cr')!).color]);
  expect(inks[1]).not.toBe(inks[0]);
  expect(await page.evaluate(() => (window as unknown as { __refused: string[] }).__refused)).toEqual([]);
  expect(said).toEqual([]);
  // Drawn by the server: both are in the HTML as sent.
  const html = await (await request.get('/species/hesperocyparis-lusitanica')).text();
  expect(html).toMatch(/<dt><a [^>]*href="\/glossary#term-seed-dormancy"[^>]*>Seed dormancy<\/a><\/dt><dd>physiological \(PD\)<span/); // round 457: its word leads to the glossary
  expect(html).toContain('id="ls-test-naturalised"');
  // Round 333: a card marked shown whose read is not served (the fixture's test-unread) is nowhere on a species page.
  expect(html).not.toContain('test-unread');
  expect(html).not.toContain('Testus et al. 2021');
});

test('r291c 2: not matched, none and not asked draw no row, and never "none"', async ({ page }) => {
  for (const slug of ['copiapoa-humilis', 'copiapoa-cinerea', 'refusia-testii', 'welwitschia-mirabilis']) {
    await page.goto(`/species/${slug}`);
    await ready(page);
    await expect(page.locator('dl.whatlist'), slug).toBeVisible();
    await expect(page.locator('[id^="ls-"]'), slug).toHaveCount(0);
    // Round 327: the page names a source in one spot only, the closed "Lists asked for this page", which says what each
    // list gave it; nowhere else, and never as "none".
    const rest = await page.locator('main').evaluate((m) => { const c = m.cloneNode(true) as HTMLElement; c.querySelector('#lists-asked')?.remove(); return c.textContent ?? ''; });
    expect(rest.includes('Testus'), slug).toBe(false);
    expect(rest.includes('Seed dormancy'), slug).toBe(false);
    // Round 418: but for the one sentence the reviewer wrote for a gathering of works (reply 119), which gives none as one of two reasons.
    const asked = (await page.locator('details#lists-asked').textContent() ?? '').replace('no text shown: none is given, or it is left out by our rules', '');
    expect(asked, slug).not.toMatch(/\bnone\b/);
  }
});

test('r291c 3: /about/data lists the sources the read shows, from the same cards @phone', async ({ page }) => {
  await page.goto('/about/data');
  await ready(page);
  const table = page.getByRole('region', { name: 'The licences, part by part' }).locator('table');
  const rows = table.locator('tbody tr[id^="ls-row-"]');
  await expect(rows).toHaveCount(12); // round 297 and r297s added made-up cards to the fixture; the cold spot's is among them since round 315 turned its word; round 333's test-unread is listed, not read
  const first = table.locator('#ls-row-test-dormancy td');
  await expect(first.nth(0)).toHaveText('The seed dormancy class (a test source) (on the species page, joined when the page is served: in no species file)');
  await expect(first.nth(1)).toHaveText('Testus et al. 2020, a made-up source for the tests, version 2; read 17 December 2026');
  await expect(first.nth(2).getByRole('link', { name: 'CC BY 4.0' })).toHaveAttribute('href', 'https://creativecommons.org/licenses/by/4.0/');
  // A card with no licence address says the licence as words.
  await expect(table.locator('#ls-row-test-naturalised td').nth(2)).toHaveText('CC BY 4.0');
  await expect(table.locator('#ls-row-test-naturalised td').nth(2).locator('a')).toHaveCount(0);
  // Round 333: a card the site is built to show is a row whether or not its read is served (a count of the table made
  // at the build is then never ahead of it); the row says so, and the page says nothing else of that source.
  const unread = table.locator('#ls-row-test-unread td');
  await expect(unread.nth(0)).toHaveText('A fact whose read is not on the site (a test source) (for the species page; in no species file)');
  await expect(unread.nth(1)).toHaveText('Testus et al. 2021, a made-up source for the tests, version 1; not yet read onto the site');
  await expect(unread.nth(2)).toHaveText('CC BY 4.0');
  await expect(rows.last()).toHaveAttribute('id', 'ls-row-test-unread');
  await expect(page.locator('[id^="ls-note-test-unread"], [id^="ls-terms-test-unread"]')).toHaveCount(0);
  await expect(page.locator('#lists')).not.toContainText('A made-up note of a source that is not read');
  await expect(page.locator('[id^="ls-note-test-values"]')).toHaveCount(1); // a read source's note is still printed
});

test('r291c 4: the facts are in no species file, CSV or feed', async ({ request }) => {
  for (const url of ['/api/dossier/k457911', '/browse/csv', '/changes.atom']) {
    const r = await request.get(url);
    const body = await r.text();
    expect(body, url).not.toMatch(/Testus|physiological \(PD\)|in 3 regions outside/);
  }
});

for (const width of [390, 1280]) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`r291c 5: the rows fit at ${width} px, ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.goto('/species/hesperocyparis-lusitanica');
      await ready(page);
      const row = page.locator('#ls-test-dormancy'), line = page.locator('#ls-test-naturalised');
      await expect(row).toBeVisible();
      await expect(line).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      // The row is one of the fact list's: inside the list's width, its label styled as the list's other labels are.
      const fits = await row.evaluate((el) => { const a = el.getBoundingClientRect(), b = el.closest('dl')!.getBoundingClientRect(); return a.left >= b.left - 0.5 && a.right <= b.right + 0.5; });
      expect(fits).toBe(true);
      const sizes = await page.locator('dl.whatlist').evaluate((dl) => [...dl.querySelectorAll('dt')].map((dt) => getComputedStyle(dt).fontSize + ' ' + getComputedStyle(dt).color));
      expect(new Set(sizes).size).toBe(1);
      // The credit is the muted ink, not the text's, in both themes.
      const [fact, credit] = await row.evaluate((el) => [getComputedStyle(el.querySelector('dd')!).color, getComputedStyle(el.querySelector('.ls-cr')!).color]);
      expect(credit).not.toBe(fact);
      await row.scrollIntoViewIfNeeded();
      await page.locator('[data-fold="s-summary"]').screenshot({ path: `test-results/r291c-what-${width}-${scheme}.png` });
      await line.scrollIntoViewIfNeeded();
      await page.locator('[data-fold="s-habitat"]').screenshot({ path: `test-results/r291c-wild-${width}-${scheme}.png` });
    });
  }
}
