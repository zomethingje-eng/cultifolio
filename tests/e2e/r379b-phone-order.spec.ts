/**
 * Round 379 (Design's reply 14, 3): the species page on a phone, in the order a first visit reads it. Proves:
 *
 * 1. At 390 px: the photograph, the names, the first quoted sentence, how the page knows, the six, Add, what the site is,
 *    the comparison, From growers, the other verbs, the brief. The order drawn is the order the keyboard meets, and one Add
 *    is drawn. The first row of the six still stands whole above the tab bar at 390 x 844.
 * 2. At 1,280 px neither the sentence nor the second Add is drawn, and the right column's order is what it was.
 * 3. The sentence is three lines at most. A short one is whole, with no ellipsis; a long one keeps its first three lines, an
 *    ellipsis at the third's end, and its source named on it. "more" opens "What it is", where the whole quotation is with
 *    its credit and licence. The words are never changed in the page: a screen reader meets the whole sentence.
 * 4. A page with no quotation draws nothing there.
 * 5. With nothing written by growers, one line on a phone, its last words the link; the card on a desktop.
 * 6. Nothing on the first screens moves as the page opens, for a visitor and for a reader who grows the plant.
 * 7. Nor do they as the web fonts come, at six phone widths, from the faces of a machine without Segoe UI and Georgia.
 *
 * On f5dfdb10: 1 FAILED (no sentence; Add under From growers), 3 FAILED (no sentence), 5 FAILED (the card on a phone).
 * 6 for a reader who grows the plant FAILED too, for want of the Add it waits for. 2, 4 and 6 for a visitor passed, and hold.
 * On 73971c23: 7 FAILED (a line under the plant's name, or in the cold card, more or fewer).
 */
import { test, expect, type Page } from '@playwright/test';
import { servePhotos } from './r62w-shapes';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { positionsFromStart, positionMoves, startPositions } from './helpers/positions';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });
test.beforeEach(async ({ page }) => { await servePhotos(page); });
const PAGE = '/species/copiapoa-cinerea';
async function open(page: Page, w: number, h: number, path = PAGE) {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(path); await ready(page);
  await page.waitForFunction(() => document.fonts.status === 'loaded');
}
const flowOf = (page: Page, sels: string[]) => page.evaluate((ss) => {
  const els = ss.map((s) => document.querySelector(s)!);
  return { tops: els.map((e) => Math.round(e.getBoundingClientRect().top + scrollY)), dom: els.every((e, i) => !i || !!(els[i - 1].compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING)) };
}, sels);

test('r379b 1: a phone\'s order, drawn and read', async ({ page }) => {
  await open(page, 390, 844);
  const flow = ['.top > .hero', 'h1.sci', '#first-quote', '#how-we-know', 'dl.six', '#top-add .btn.pri', '#top-add .acts2', '#stance', '#set-beside', '#growers-card', 'section.brief'];
  const r = await flowOf(page, flow);
  expect([...r.tops].sort((a, b) => a - b), flow.join(' > ')).toEqual(r.tops);
  expect(r.dom).toBe(true);
  await expect(page.getByRole('link', { name: 'Add one to my plants' })).toHaveCount(1);
  // Design's reply 15, 3: the other four on one line under Add, and nowhere else.
  const verbs = page.locator('#top-add .acts2 > .btn');
  await expect(verbs).toHaveText(['Add to wanted', 'Compare', 'Sow seed', /^Share card/]);
  const ys = await verbs.evaluateAll((es) => es.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(ys).size, ys.join(' ')).toBe(1);
  await expect(page.locator('.lead .acts')).toBeHidden();
  const card = (await page.locator('dl.six > .card').nth(1).boundingBox())!, bar = (await page.locator('#tabbar').boundingBox())!;
  expect(card.y + card.height, 'the first two figures whole over the tab bar').toBeLessThanOrEqual(bar.y);
});

test('r379b 2: a desktop as it was', async ({ page }) => {
  await open(page, 1280, 900);
  await expect(page.locator('#first-quote')).toBeHidden();
  await expect(page.locator('#top-add')).toBeHidden();
  const flow = ['h1.sci', '#stance', '#set-beside', '#growers-card', '.lead .acts .btn.pri', 'section.brief', '#s-summary'];
  const r = await flowOf(page, flow);
  expect([...r.tops].sort((a, b) => a - b), flow.join(' > ')).toEqual(r.tops);
});

test('r379b 3: the quoted sentence, three lines at most, its source at the end, "more" the whole of it', async ({ page }) => {
  await open(page, 390, 844);
  const q = page.locator('#first-quote');
  const look = () => q.evaluate((e) => {
    const p = e.querySelector('.pqin')!, box = e.querySelector('.pqbox')!.getBoundingClientRect(), d = e.querySelector('.pqdots')!.getBoundingClientRect(), s = e.querySelector('.pqsrc')!.getBoundingClientRect();
    const range = document.createRange(); range.selectNodeContents([...p.childNodes].find((n) => n.nodeType === 3)!);
    const words = [...range.getClientRects()].filter((r) => r.top < box.bottom - 2);
    const l = parseFloat(getComputedStyle(p).lineHeight);
    return { lines: Math.round(box.height / l), dots: d.top < box.bottom - 2, src: { top: s.top, bottom: s.bottom, left: s.left }, box: { top: box.top, bottom: box.bottom, right: box.right }, over: words.some((r) => r.bottom > s.top + 4 && r.right > s.left + 1) };
  });
  const whole = (await q.locator('.pqin').evaluate((e) => [...e.childNodes].find((n) => n.nodeType === 3)!.textContent))!;
  expect(whole).toMatch(/^“.+”/);
  let g = await look();
  expect(g.lines).toBeLessThanOrEqual(3);
  expect(g.dots, 'a sentence that fits has no ellipsis').toBe(false);
  expect(g.over, 'the source is not over the words').toBe(false);
  await expect(q.locator('.pqsrc')).toHaveText(/^Wikipedia · more/);
  // The page's own rule for a long one, at 320 and 390 px: a sentence of 60 words put in the quotation's place.
  await q.locator('.pqin').evaluate((e) => { e.closest('.pquote')!.classList.add('cut', 'cut2'); ([...e.childNodes].find((n) => n.nodeType === 3) as Text).data = `“${'Copiapoa is a genus of flowering plants in the cactus family from the dry coast of northern Chile '.repeat(3).trim()}.” `; });
  for (const w of [390, 360, 320]) {
    await page.setViewportSize({ width: w, height: 844 });
    g = await look();
    expect(g.lines, `${w} px`).toBe(3);
    expect(g.dots, `${w} px: the ellipsis on the third line`).toBe(true);
    // Design's reply 15, 2: the last word drawn is a whole one, and the ellipsis is over none of it.
    const last = await q.locator('.pqin').evaluate((p) => {
      const t = [...p.childNodes].find((n) => n.nodeType === 3) as Text, box = p.closest('.pqbox')!.getBoundingClientRect(), dots = p.querySelector('.pqdots')!.getBoundingClientRect(), r = document.createRange();
      const words = [...t.data.matchAll(/\S+/g)].map((m) => { r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length); const c = [...r.getClientRects()]; return { w: m[0], parts: c.length, top: c[0].top, right: c[c.length - 1].right }; }).filter((x) => x.top < box.bottom - 2);
      const third = words.filter((x) => x.top > box.bottom - box.height / 3 - 4);
      return { broken: words.filter((x) => x.parts > 1).map((x) => x.w), third: third.length, over: third.some((x) => x.right > dots.left + 1) };
    });
    expect(last, `${w} px`).toEqual({ broken: [], third: last.third, over: false });
    expect(last.third).toBeGreaterThan(0);
    expect(Math.abs(g.src.bottom - g.box.bottom), `${w} px: the source on that line`).toBeLessThanOrEqual(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${w} px`).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await q.getByRole('link', { name: /^more/ }).click();
  await expect(page).toHaveURL(/#s-summary$/);
  await expect(page.locator('details[data-fold="s-summary"]')).toHaveAttribute('open', '');
  await expect(page.locator('#summary-source')).toBeInViewport();
  await expect(page.locator('#summary-source').getByRole('link', { name: /CC BY-SA 4\.0/ })).toBeVisible();
});

test('r379b 4: no quotation, nothing there', async ({ page }) => {
  await open(page, 390, 844, '/species/copiapoa-humilis');
  await expect(page.locator('#summary-source'), 'the test plant with no quotation').toHaveCount(0);
  await expect(page.locator('#first-quote')).toHaveCount(0);
  // The figures' band follows the name card at the distance it had with no such line.
  const gap = await page.evaluate(() => document.querySelector('.sixw')!.getBoundingClientRect().top - document.querySelector('.idcard')!.getBoundingClientRect().bottom);
  expect(gap).toBeLessThanOrEqual(7);
});

test('r379b 5: From growers, one line on a phone and the card on a desktop, until a report is there', async ({ page }) => {
  await open(page, 390, 844, '/species/refusia-testii'); // the fixture's plant that no file posts a report on (r161a)
  const card = page.locator('#growers-card');
  await expect(card.locator('.gwide')).toBeHidden();
  expect((await card.innerText()).replace(/\s+/g, '')).toBe('Fromgrowers:noneforthisplantyet.Writethefirst'); // the engines put the parts' spaces differently
  const link = card.getByRole('link', { name: 'Write the first' });
  await expect(link).toHaveAttribute('href', '/growers/write?species=refusia-testii');
  const tall = (await card.boundingBox())!.height;
  expect(tall, 'one line').toBeLessThan(30);
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(card).toContainText('Reports are just opening. None for this plant yet.');
  await expect(card.locator('.gslim')).toBeHidden();
  expect((await card.boundingBox())!.height).toBeGreaterThan(50);
});

const WATCH = ['#first-quote', '#how-we-know', 'dl.six', '#top-add', '#stance', '#set-beside', '#growers-card', '#top-add .acts2'];
for (const grows of [false, true])
  test(`r379b 6: nothing moves as the page opens, for ${grows ? 'a reader who grows the plant' : 'a visitor'}`, async ({ page, context, browserName }) => {
    await page.setViewportSize({ width: 390, height: 2600 }); // tall, so every watched part is on the screen and its moves count
    if (grows) {
      await page.goto('/plants'); await ready(page);
      await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
      await inject(page, Object.entries({ acc: '2026-0379', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species' }).map(([k, v]) => ['accession', 'p1', k, v] as Row), Date.now() - 5 * 86_400_000, 'r379bbbbbbbbb001');
      await page.goto(PAGE); await ready(page);
      await expect(page.locator('#top-add .btn.pri')).toHaveText('Add another');
    }
    await positionsFromStart(context, WATCH);
    await page.goto(PAGE); await ready(page);
    await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
    await page.waitForFunction(() => document.fonts.status === 'loaded');
    if (grows) await expect(page.locator('#top-add .btn.pri')).toHaveText('Add another');
    // The faces are scaled to one width, not one height: in WebKit the page settles by 3 px as they come, never a line.
    const m = await positionMoves(page, browserName === 'chromium' ? 2 : 4);
    expect(m.frames, 'frames recorded').toBeGreaterThan(5);
    expect(m.moves.map((x) => `${x.sel} ${x.from.top} -> ${x.to.top}`)).toEqual([]);
  });

/**
 * The faces a page is first drawn in differ by machine: Segoe UI and Georgia on Windows, Helvetica or Arial and Times on an iPhone, a Mac and
 * GitHub's Linux. A line that fits its card in one and not in the other moved the page below it as the web font came, and only
 * GitHub's run saw it. Here Windows' own faces are hidden, and the web fonts come late.
 */
const WEB_FACE = () => [...document.fonts].some((f) => /^["']?Source Sans 3["']?$/.test(f.family) && f.status === 'loaded'); // Safari's fonts.check is true of a face not come
for (const w of [360, 375, 390, 393, 412, 430])
  test(`r379b 7: nothing at the top moves as the fonts come, from the faces of a machine without Segoe and Georgia (${w} px)`, async ({ page, browserName }) => {
    await page.setViewportSize({ width: w, height: 1400 });
    await page.route((u) => u.pathname.endsWith('.css') || u.pathname === PAGE, async (r) => {
      const a = await r.fetch();
      await r.fulfill({ response: a, body: (await a.text()).replace(/local\((['"]?)(Segoe|Georgia|Roboto)[^)]*\)/g, 'local("No Such Face")') });
    });
    let come!: () => void; const late = new Promise<void>((r) => { come = r; });
    await page.route(/\.woff2(\?|$)/, async (r) => { await late; await r.continue(); });
    await page.goto(PAGE, { waitUntil: 'commit' }); await ready(page); // styled and started, in the fallback faces
    expect(await page.evaluate(WEB_FACE), 'the web font has not come yet').toBe(false);
    await startPositions(page, ['#first-quote', '#how-we-know', 'dl.six', '#top-add']);
    come();
    await page.waitForFunction(WEB_FACE); await page.waitForFunction(() => document.fonts.status === 'loaded');
    const m = await positionMoves(page, browserName === 'chromium' ? 2 : 4);
    expect(m.frames, 'frames recorded').toBeGreaterThan(0);
    expect(m.moves.map((x) => `${x.sel} ${x.from.top} -> ${x.to.top}`)).toEqual([]);
  });
