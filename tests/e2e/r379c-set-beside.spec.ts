/**
 * Round 379 (Design's reply 14, 5): the comparison box on the species page. Proves:
 *
 * 1. No red and no green in it, in light and in dark: the two things stand in the chart's line's ink and the text's, each at
 *    4.5 to 1 or more on the box, and as two marks, the lower at the left.
 * 2. The box is as tall as its answer: no blank under its last line, whatever it says, at 390 and 1,280 px.
 * 3. The next page's first paint keeps that answer's room: neither the note at its foot nor anything under it moves as the collection is read, for every
 *    kind of answer, on the same page and at both widths.
 * 4. On another plant's page, whose sentence is another length or kind, the box corrects by a line at most.
 * 5. With no hint kept the page is a first visit's: the box says what it asks, and what is under it does not move.
 * 6. What was kept goes when the last figure does, before the next species page opens.
 * 7. "How cold it gets" says the same comparison beside a grey bar, whichever is the colder.
 *
 * On f5dfdb10: 1 FAILED (a green box and choice), 2 and 3, one test, FAILED (blank under the note: the room of the longest
 * sentence was kept), 6 FAILED (the mark stayed), 7 FAILED (a red bar where the reader's was the colder, a green one where
 * not). 4 and 5 passed, 4 by that same room, and hold.
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { positionsFromStart, positionMoves } from './helpers/positions';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });
const PAGE = '/species/copiapoa-cinerea', OTHER = '/species/copiapoa-humilis';
const DAY = 86_400_000;
const opened = async (page: Page) => { await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 }); await page.waitForFunction(() => document.fonts.status === 'loaded'); };
async function space(page: Page, f: Record<string, unknown>) {
  await page.goto('/plants'); await ready(page); await opened(page);
  await inject(page, Object.entries(f).map(([k, v]) => ['location', 'ws', k, v] as Row), Date.now() - 5 * DAY, 'r379cccccccc0001');
}
const answer = (page: Page) => page.locator('#set-beside-answer');
const shape = (page: Page) => page.locator('#set-beside').evaluate((e) => { const b = e.getBoundingClientRect(); return { h: b.height, blank: b.bottom - e.querySelector('.close')!.getBoundingClientRect().bottom }; });
/** The faces are scaled to one width, not one height: outside Chromium the page settles by up to 3 px as they come, never a line. */
const FACES = (engine: string) => (engine === 'chromium' ? 1 : 4);
/** One sentence at one width is at the edge of a line: since round 432 ("is not known here") the box's 324 px holds the day of light in 8 lines of
 *  the site's face and 7 of the stand-in's, so where the site's face comes after the first paint (Firefox on GitHub's Linux) the foot goes down by that
 *  line, as test 4 allows between two plants. Every other sentence is held to FACES. */
const EDGE = (engine: string, w: number, what: string) => (engine === 'firefox' && w === 390 && what === 'a day of light' ? 24 : 0);
const kept = (page: Page) => page.evaluate(() => localStorage.getItem('cultifolio.beside'));
const KINDS: Array<[string, Record<string, unknown>, RegExp, string]> = [
  ['a coldest night', { name: 'Windowsill', type: 'windowsill', floorC: 8 }, /warmer than the average coldest night/, 'year'],
  ['a room at night', { name: 'Windowsill', type: 'windowsill', floorC: 13, floorRoom: true }, /^Your room at night/, 'night'],
  ['two figures and a long name', { name: 'Upstairs bathroom window', type: 'windowsill', floorC: -12.4, ppfd: 296, lightHours: 8 }, /colder than the average coldest night/, 'year both long'],
  ['a day of light', { name: 'Windowsill', type: 'windowsill', ppfd: 296, lightHours: 8 }, /^Light at your windowsill comes to .* apart\. /, 'light'],
  ['a light reading', { name: 'Windowsill', type: 'windowsill', ppfd: 296 }, /when it was read/, 'reading'],
  ['a lamp', { name: 'Shelf', type: 'shelf', lightHours: 14 }, /^Your lamp is on/, 'lamp']
];

/** A colour's hue is red or green: the two that read as bad and good. A grey or near-grey has none. */
const isVerdict = ([r, g, b, a]: number[]) => { if (!a) return false; const hi = Math.max(r, g, b), lo = Math.min(r, g, b); if (hi - lo < 24) return false; const h = hi === r ? (60 * (g - b)) / (hi - lo) : hi === g ? 120 + (60 * (b - r)) / (hi - lo) : 240 + (60 * (r - g)) / (hi - lo); const d = (h + 360) % 360; return d < 25 || d > 335 || (d > 80 && d < 175); };
const lum = ([r, g, b]: number[]) => { const f = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a: number[], b: number[]) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

for (const scheme of ['light', 'dark'] as const)
  test(`r379c 1: two inks, no red and no green (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await space(page, KINDS[0][1]);
    await page.goto(PAGE); await ready(page); await opened(page);
    await expect(answer(page)).toHaveText(KINDS[0][2]);
    const c = await page.locator('#set-beside').evaluate((box) => {
      const cv = document.createElement('canvas'); cv.width = cv.height = 1; const x = cv.getContext('2d', { willReadFrequently: true })!;
      const rgb = (s: string) => { x.clearRect(0, 0, 1, 1); x.fillStyle = s; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data]; };
      // Links keep the site's own link colour: they say where to press, not how the two compare.
      const els = [box, ...box.querySelectorAll('.kind, .ans, .ans *, .pl, .pl *, .close')];
      const all = els.flatMap((e) => { const s = getComputedStyle(e); return [['color', s.color], ['background', s.backgroundColor], ['border', s.borderTopWidth === '0px' ? 'transparent' : s.borderTopColor]].map(([k, v]) => ({ of: `${e.className || e.tagName} ${k}`, v: rgb(v) })); });
      const one = (q: string, p: 'color' | 'backgroundColor') => rgb(getComputedStyle(box.querySelector(q)!)[p]);
      return { all, bg: rgb(getComputedStyle(box).backgroundColor), yours: one('.ans .yo', 'color'), its: one('.ans .its', 'color'), text: one('.ans', 'color'), markYours: one('.pl .yo', 'backgroundColor'), markIts: one('.pl .its', 'backgroundColor'), at: ['.pl .its', '.pl .yo'].map((q) => { const r = box.querySelector(q)!.getBoundingClientRect(); return r.left + r.width / 2; }) };
    });
    expect(c.all.filter((e) => isVerdict(e.v)).map((e) => `${e.of} ${e.v}`)).toEqual([]);
    expect(c.yours).toEqual(c.text);
    expect(c.markYours).toEqual(c.yours);
    expect(c.markIts).toEqual(c.its);
    expect(c.its).not.toEqual(c.yours);
    for (const ink of [c.yours, c.its]) expect(contrast(ink, c.bg)).toBeGreaterThanOrEqual(4.5);
    expect(c.at[0], '6.2 °C at the left of 8 °C').toBeLessThan(c.at[1]);
  });

for (const [w, h] of [[390, 2600], [1280, 1400]] as const)
  test(`r379c 2 and 3: as tall as its answer, and its room kept from the first paint (${w} px)`, async ({ page, context, browserName }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: w, height: h });
    for (const [what, f, says, hint] of KINDS) {
      // Every field written, so the space holds what this case says and nothing of the last one's.
      await space(page, { floorC: null, floorRoom: null, ppfd: null, lightHours: null, ...f });
      await page.goto(PAGE); await ready(page); await opened(page);
      await expect(answer(page), what).toHaveText(says);
      const a = await shape(page);
      expect(a.blank, `${what}: no blank under the note`).toBeLessThanOrEqual(20);
      await expect.poll(async () => (await kept(page))?.replace(' stack', ''), what).toBe(hint); // Design's reply 15: with whether the marks' names stand one above the other
      const again = await context.newPage();
      await again.setViewportSize({ width: w, height: h });
      await positionsFromStart(again, ['#growers-card', '#set-beside .close']);
      await again.goto(PAGE); await opened(again);
      await expect(answer(again), what).toHaveText(says);
      const m = await positionMoves(again, FACES(browserName) + EDGE(browserName, w, what));
      expect(m.moves.map((x) => `${what}: ${x.sel} ${x.from.top} -> ${x.to.top}`)).toEqual([]);
      expect(Math.abs((await shape(again)).h - a.h), what).toBeLessThanOrEqual(1);
      await again.close();
    }
  });

for (const [w, h] of [[390, 2600], [1280, 1400]] as const)
  test(`r379c 4: on another plant's page the box corrects by a line at most (${w} px)`, async ({ page, context, browserName }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: w, height: h });
    for (const i of [0, 1, 3]) {
      await space(page, { floorC: null, floorRoom: null, ppfd: null, lightHours: null, ...KINDS[i][1] });
      for (const [from, to] of [[PAGE, OTHER], [OTHER, PAGE]]) {
        await page.goto(from); await ready(page); await opened(page);
        await expect(answer(page)).toContainText(/[Yy]our/);
        await expect.poll(() => kept(page)).not.toBeNull();
        const next = await context.newPage();
        await next.setViewportSize({ width: w, height: h });
        await positionsFromStart(next, ['#growers-card', '#set-beside']);
        await next.goto(to); await opened(next);
        await expect(answer(next)).toContainText(/[Yy]our/);
        // Against the box's own place in the same frame: Copiapoa humilis's name takes a second line as its font comes, and all under it moves with it.
        const all = (await positionMoves(next, FACES(browserName))).moves;
        const moves = all.filter((x) => x.sel === '#growers-card' && !all.some((b) => b.sel === '#set-beside' && b.at === x.at && Math.abs(b.to.top - b.from.top - (x.to.top - x.from.top)) <= 1));
        expect(moves.length, `${KINDS[i][0]}, ${from} to ${to}: once at most`).toBeLessThanOrEqual(1);
        for (const x of moves) expect(Math.abs(x.to.top - x.from.top), `${KINDS[i][0]}, ${from} to ${to}`).toBeLessThanOrEqual(25);
        await next.close();
      }
    }
  });

test('r379c 5: with nothing kept, the box says what it asks and nothing moves @phone', async ({ page, browserName }) => {
  await positionsFromStart(page, ['#growers-card', '#set-beside']);
  await page.goto(PAGE); await ready(page); await opened(page);
  await expect(answer(page)).toHaveText('Each asks one or two figures. The answer appears here, and stays on this device unless you turn on sync.');
  expect(await kept(page)).toBeNull();
  await expect(page.locator('#set-beside-marks')).toHaveCount(0);
  expect((await shape(page)).blank).toBeLessThanOrEqual(20);
  expect((await positionMoves(page, FACES(browserName))).moves).toEqual([]);
});

test('r379c 6: what was kept goes with the last figure', async ({ page }) => {
  await space(page, KINDS[0][1]);
  await page.goto(PAGE); await ready(page); await opened(page);
  await expect.poll(async () => (await kept(page))?.replace(' stack', '')).toBe('year');
  await space(page, { floorC: null });
  await page.goto('/plants'); await ready(page); await opened(page);
  await expect.poll(() => kept(page)).toBeNull();
});

test('r379c 7: "How cold it gets" says the same comparison with no red or green bar, colder or warmer', async ({ page }) => {
  const bars: string[] = [];
  for (const floorC of [-10.5, 18]) {
    await space(page, { name: 'Greenhouse', type: 'greenhouse', floorC });
    await page.goto(PAGE); await ready(page); await opened(page);
    const line = page.locator('.placeline');
    await expect(line).toContainText(floorC < 0 ? 'colder than' : 'warmer than');
    bars.push(await line.evaluate((e) => { const cv = document.createElement('canvas'); cv.width = cv.height = 1; const x = cv.getContext('2d')!; x.fillStyle = getComputedStyle(e).borderLeftColor; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].join(','); }));
  }
  expect(bars[0]).toBe(bars[1]);
  expect(isVerdict(bars[0].split(',').map(Number)), bars[0]).toBe(false);
});
