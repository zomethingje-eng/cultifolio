/**
 * Round 462 (the reviewer's reply 156): published guides on the plant's page. On c0a5672c: 1 and 2 FAILED, no such section.
 * 1. Welwitschia mirabilis: what the site is, said once over both kinds; the section under the growers' own, the newest guide
 *    open and the others closed blocks that open, its source and year at its head and its mix and water whole; each links its own page, and nothing else of it is drawn.
 * 2. In the HTML the server sends; a plant with none has no such section and no row of it in the page's index.
 * 4. Round 463: the front page's four things a plant's page holds, the fourth a row from the day's plant's guide, and a card's
 *    warning first. On 7a13e882 both FAILED, three boxes and no such row.
 * 5. Round 468: the closed guide's "Poisonous" line is in ink. On 909d3f9a FAILED, in the grey of the lines beside it. The order is r462a 5's.
 * 3. The published dataset's files, the index and the feed hold none of it.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { ready } from './helpers/smoke';

test('r462b 1: the section, its first guide open, the others closed @phone', async ({ page }) => {
  await page.goto('/species/welwitschia-mirabilis'); await ready(page);
  await expect(page.locator('#growing-from')).toHaveText('Any growing advice here comes from growers and named sources, never generated.');
  const sec = page.locator('details.sfold[data-fold="s-published"]');
  await expect(sec.locator('.ghead')).toHaveText('From botanic gardens, societies and experienced growers, each named and linked.');
  await expect(sec.locator('.pcard:visible')).toHaveCount(1);
  await expect(sec.locator('details.gmore[open] h3')).toHaveText('UC Davis Botanical Conservatory · 2025');
  await expect(sec.locator('.pcard:visible [data-row="temperature"] dt')).toHaveText('Temperature');
  await expect(sec.locator('.pcard:visible .pwho')).toHaveCount(0); // the page names nobody
  await expect(sec.locator('.pcard:visible .pfoot a')).toHaveAttribute('href', /^https:\/\/conservatory\.ucdavis\.edu\//);
  const line = sec.locator('details.gmore').nth(1);
  await expect(line.locator('summary')).toHaveText(/Henry Shaw Cactus and Succulent Society · 2017/);
  await expect(line.locator('summary .glb').filter({ hasText: 'Water' })).toBeVisible();
  await line.locator('summary').click();
  await expect(line.locator('.pcard')).toBeVisible();
  await expect(line.locator('.prows [data-row="wrong"] dt')).toHaveText('What can go wrong');
  await expect(line.locator('.pwho').last()).toHaveText("Partly from the author's reading.");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.evaluate(() => { const a = document.getElementById('s-growers')!, b = document.getElementById('s-published')!; const c = document.getElementById('your-notes')!, after = (x: Node, y: Node) => !!(x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING); const d = document.getElementById('growing-from')!, e = document.getElementById('s-cultivation')!; return after(e, d) && after(d, a) && after(a, b) && after(b, c); })).toBe(true); // the two kinds together, then the reader's own notes
});

test('r462b 2: in the server\'s HTML, and not on a plant with none', async ({ request }) => {
  const html = await (await request.get('/species/welwitschia-mirabilis')).text();
  expect(html).toContain('id="s-published"');
  expect(html).toContain('Any growing advice here comes from growers and named sources, never generated.');
  // Round 468: the plant with none is looked for, since each round gives more plants one (Copiapoa cinerea, named here before, got its own).
  const guides = readdirSync('published').map((f) => JSON.parse(readFileSync(`published/${f}`, 'utf8')) as { on: string[]; rank: string; about: string });
  const on = new Set(guides.flatMap((g) => g.on)), genera = new Set(guides.filter((g) => g.rank === 'genus').map((g) => g.about));
  const index = (await (await request.get('/api/index')).json()) as { slug: string; name: string }[];
  const plain = index.find((p) => !on.has(p.slug) && !genera.has(p.name.split(' ')[0]));
  expect(plain, 'a plant of the test site with no guide, to it or to its genus').toBeTruthy();
  const none = await (await request.get(`/species/${plain!.slug}`)).text();
  expect(none).toContain('id="s-cultivation"');
  expect(none).not.toContain('s-published');
});

test('r462b 3: in no file the site gives out', async ({ request }) => {
  for (const at of ['/api/index', '/species/welwitschia-mirabilis.json', '/feed.xml']) {
    const r = await request.get(at);
    if (r.ok()) expect(await r.text(), at).not.toMatch(/hscactus|conservatory\.ucdavis/);
  }
});

test('r462b 4: the front page shows a row from a guide, and a card its warning first @phone', async ({ page }) => {
  await page.goto('/'); await ready(page);
  const four = page.locator('.kinds .box');
  await expect(four.locator('h3')).toHaveText(['A quotation', 'A figure with its source', 'A fixed sentence, filled in by rule', 'A row from a guide']);
  await expect(page.locator('#front-guide-row')).toContainText("A published guide's rows are cut short from its own words.");
  await expect(page.locator('#front-how-h + .lead1')).toContainText('It also finds and shortens the facts in published guides');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('r462b 5: the line of a closed guide that warns of poison is in ink on the page, the others in the lighter grey (round 468; on 909d3f9a it was in the grey) @phone', async ({ page }) => {
  // None of the test site's five plants has a guide that warns, so the line as html.ts writes it (r462a 5b) is put into one that does not.
  await page.goto('/species/welwitschia-mirabilis'); await ready(page);
  const shut = page.locator('details.sfold[data-fold="s-published"] details.gmore:not([open])').first();
  const seen = await shut.locator('.glc').evaluate((box) => {
    const plain = box.querySelector('.glb')!, line = document.createElement('span');
    line.className = 'glb glp'; line.innerHTML = '<b>Poisonous</b> All parts are poisonous if eaten, and the sap may irritate the skin and eyes of anyone who cuts the plant';
    box.insertBefore(line, box.firstChild);
    const c = (e: Element) => getComputedStyle(e).color, ink = c(document.querySelector('.glw b')!);
    return { line: c(line) === ink, word: c(line.querySelector('b')!) === ink, plain: c(plain) === ink, whole: line.scrollWidth <= line.clientWidth || getComputedStyle(line).display === 'inline' };
  });
  expect(seen).toEqual({ line: true, word: true, plain: false, whole: true });
  await expect(shut.locator('.glp')).toBeVisible();
});
