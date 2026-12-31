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
 * 5. With nothing written by growers, no word of it over the sections on a phone (round 450); the card on a desktop.
 * 6. Nothing on the first screens moves as the page opens, for a visitor and for a reader who grows the plant.
 * 7. The name, the cards' sources and the row of verbs keep their lines in a face 2% wider or narrower, at seven phone widths.
 *
 * On f5dfdb10: 1 FAILED (no sentence; Add under From growers), 3 FAILED (no sentence), 5 FAILED (the card on a phone).
 * 6 for a reader who grows the plant FAILED too, for want of the Add it waits for. 2, 4 and 6 for a visitor passed, and hold.
 * On 73971c23: 7 FAILED (the author beside the name or under it; the cold card's source on one line or two; the verbs on a second row).
 */
import { test, expect, type Page } from '@playwright/test';
import { servePhotos } from './r62w-shapes';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { positionsFromStart, positionMoves } from './helpers/positions';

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
  const flow = ['.top > .hero', 'h1.sci', '#first-quote', '#how-we-know', 'dl.six', '#top-add .btn.pri', '#set-beside', 'section.brief']; // round 450: what the site is and "none yet" are in their sections
  const r = await flowOf(page, flow);
  expect([...r.tops].sort((a, b) => a - b), flow.join(' > ')).toEqual(r.tops);
  expect(r.dom).toBe(true);
  await expect(page.getByRole('link', { name: 'Add to my plants' })).toHaveCount(1);
  // Design's reply 15, 3: the other four on one line under Add, and nowhere else.
  const verbs = page.locator('#top-add .acts2 > .btn');
  await expect(verbs).toHaveText([/^Add to\s+Wanted$/, 'Compare', /^Share card/]);
  const ys = await verbs.evaluateAll((es) => es.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(ys).size, ys.join(' ')).toBe(1);
  await expect(page.locator('#stance')).toBeHidden();
  await expect(page.locator('#growers-card.none')).toBeHidden(); // the run's one server may hold a report another test posted: then its line stands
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

test('r379b 5: From growers, nothing said over the sections on a phone and the card on a desktop, until a report is there', async ({ page }) => {
  await open(page, 390, 844, '/species/refusia-testii'); // the fixture's plant that no file posts a report on (r161a)
  const card = page.locator('#growers-card');
  await expect(card).toBeHidden(); // round 450: its own section says it, with the way to write the first
  await expect(page.locator('#growers-quiet')).toContainText("Growers' guides · none yet · Write the first");
  await expect(page.locator('#growers-quiet').getByRole('link', { name: 'Write the first' })).toHaveAttribute('href', '/guides/write?species=refusia-testii');
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(card).toContainText('Guides are just opening. None to this plant yet.');
  await expect(card.locator('.gslim')).toBeHidden();
  expect((await card.boundingBox())!.height).toBeGreaterThan(50);
});

const WATCH = ['#first-quote', '#how-we-know', 'dl.six', '#top-add', '#set-beside', 'section.brief', '#top-add .acts2'];
for (const grows of [false, true])
  test(`r379b 6: nothing moves as the page opens, for ${grows ? 'a reader who grows the plant' : 'a visitor'}`, async ({ page, context }) => {
    await page.setViewportSize({ width: 390, height: 2600 }); // tall, so every watched part is on the screen and its moves count
    if (grows) {
      await page.goto('/plants'); await ready(page);
      await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
      await inject(page, Object.entries({ acc: '2026-0379', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species' }).map(([k, v]) => ['accession', 'p1', k, v] as Row), Date.now() - 5 * 86_400_000, 'r379bbbbbbbbb001');
      await page.goto(PAGE); await ready(page);
      await expect(page.locator('#top-add .btn.pri')).toHaveText('Add another');
    }
    // The web fonts never come, so one face draws the page throughout and any move is of something that came late.
    await context.route(/\.woff2(\?|$)/, (r) => r.abort());
    await positionsFromStart(context, WATCH);
    await page.goto(PAGE); await ready(page);
    await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
    await page.waitForFunction(() => document.fonts.status === 'loaded');
    if (grows) await expect(page.locator('#top-add .btn.pri')).toHaveText('Add another');
    const m = await positionMoves(page, 2);
    expect(m.frames, 'frames recorded').toBeGreaterThan(5);
    expect(m.moves.map((x) => `${x.sel} ${x.from.top} -> ${x.to.top}`)).toEqual([]);
  });

/**
 * The faces a page is first drawn in differ by machine: Segoe UI and Georgia on Windows, Helvetica and Times on an iPhone, Liberation on
 * GitHub's Linux. Each is scaled to the web font's average width, and a line can still be a percent or two longer in one. Here
 * every letter is set up to 2% of its size wider and narrower, and the parts whose lines are fixed must keep their height.
 * A sentence of prose is not among them: it can take a line more in one face (docs/REVIEW-ROUND-383.md).
 */
test('r379b 7: the plant\'s name, the cards\' sources and the row of verbs keep their lines in a face 2% wider or narrower, at seven phone widths', async ({ page }) => {
  await page.goto(PAGE); await ready(page);
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  for (const w of [320, 360, 375, 390, 393, 412, 430]) {
    await page.setViewportSize({ width: w, height: 2600 });
    const lines = await page.evaluate(() => {
      const parts = [...document.querySelectorAll<HTMLElement>('.idcard h1.sci, dl.six .src, #top-add .acts2')].filter((e) => e.offsetHeight > 0);
      const st = document.createElement('style'); document.head.appendChild(st);
      const seen = parts.map(() => new Set<number>());
      for (const s of [-0.02, -0.01, 0, 0.01, 0.02]) { st.textContent = `* { letter-spacing: ${s}em !important }`; parts.forEach((e, i) => seen[i].add(Math.round(e.getBoundingClientRect().height))); }
      st.remove();
      return parts.map((e, i) => ({ what: (e.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 40), heights: [...seen[i]] }));
    });
    expect(lines.length, 'the name, the cards and the verbs were found').toBeGreaterThan(4);
    expect(lines.filter((l) => Math.max(...l.heights) - Math.min(...l.heights) > 2), `${w} px`).toEqual([]);
  }
});
