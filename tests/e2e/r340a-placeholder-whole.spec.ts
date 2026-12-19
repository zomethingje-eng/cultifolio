/**
 * Round 340: every search box's placeholder is drawn whole, at every width the box is drawn (the reviewer's reply 51, entry
 * 11: "…a family or a reg" in the bar on /compare, "Search a plant, a ge" on a plant's page). The bar's box gives way to the
 * trail from 961 px (round 331), down to 111 px of room on a plant's page with a grower's Sync drawn, where the old wording
 * needed 252.
 * - r340a 1 to 8: at 390, 700, 900, 961, 1024, 1100, 1280 and 1440 px, a grower's Sync drawn, on the pages that draw a search
 *   box (the bar's on every page but / and /search, which have their own), each drawn box's placeholder at its natural width
 *   is no wider than the room the box gives it (its content box; the front page's link, its text's own box).
 * - r340a 9: the bar's search opened over the bar (960 px or less), on /compare and a plant's page, the same.
 * The natural width is the placeholder's text laid out in a span of the box's placeholder face (::placeholder's), in the same
 * task, then removed: the browser's own text layout, not a canvas estimate (round 331: 0.06 px short drew an ellipsis).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });

const acc = (id: string, f: Record<string, unknown>): Row[] => Object.entries(f).map(([k, v]) => ['accession', id, k, v] as Row);
const FIXTURE: Row[] = [
  ['location', 'ws', 'name', 'Kitchen sill'], ['location', 'ws', 'type', 'windowsill'],
  ...acc('p1', { acc: '2026-0001', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', locationId: 'ws', acquired: '2026-12-01' }),
];
const PAGES = ['/', '/search', '/search?q=copiapoa', '/browse', '/compare', '/species/copiapoa-cinerea', '/genus/copiapoa', '/family/cactaceae',
  '/plants', '/plants/p1', '/labels', '/places/ws', '/growers', '/about', '/changes', '/r340-no-such-page'];

async function grower(page: Page) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, FIXTURE, Date.now() - 86_400_000, 'r340aaaaaaaaa001');
  // a visit that opens the collection writes the device's hints (the Sync link's room, round 280), as a grower's visits do
  await page.goto('/plants'); await ready(page);
  await page.locator('a.accrow').first().waitFor({ timeout: 20_000 });
}

type Box = { where: string; ph: string; natural: number; room: number };
/** Every drawn box with a placeholder, and the front page's link in the bar: the placeholder's natural width and its room. */
async function boxes(page: Page): Promise<Box[]> {
  return page.evaluate(() => {
    const out: Box[] = [];
    const lay = (text: string, from: CSSStyleDeclaration) => {
      const s = document.createElement('span');
      for (const k of ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontStretch', 'fontVariant', 'fontFeatureSettings', 'fontKerning', 'letterSpacing', 'wordSpacing', 'textTransform'] as const) s.style[k] = from[k];
      s.style.cssText += ';position:absolute;left:0;top:0;white-space:pre;visibility:hidden;width:max-content;padding:0;border:0;';
      s.textContent = text; document.documentElement.appendChild(s);
      const w = s.getBoundingClientRect().width; s.remove(); return w;
    };
    const name = (e: Element) => `${e.closest('#topbar') ? 'bar' : 'page'} ${e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + [...e.classList][0]}`;
    for (const i of document.querySelectorAll<HTMLInputElement>('input[placeholder]')) {
      if (!i.placeholder || !i.getClientRects().length || i.getBoundingClientRect().width === 0 || getComputedStyle(i).visibility === 'hidden') continue;
      const c = getComputedStyle(i);
      const room = i.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight);
      out.push({ where: name(i), ph: i.placeholder, natural: +lay(i.placeholder, getComputedStyle(i, '::placeholder')).toFixed(2), room: +room.toFixed(2) });
    }
    for (const p of document.querySelectorAll<HTMLElement>('#topbar .site-search.tobox .ph')) {
      if (!p.getClientRects().length) continue;
      out.push({ where: 'bar a.tobox', ph: p.textContent ?? '', natural: +lay(p.textContent ?? '', getComputedStyle(p)).toFixed(2), room: +p.getBoundingClientRect().width.toFixed(2) });
    }
    return out;
  });
}

function whole(found: Box[], at: string) {
  const cut = found.filter((b) => b.natural > b.room).map((b) => `${at}, ${b.where}: "${b.ph}" ${b.natural} px in ${b.room}`);
  expect(cut, 'placeholders drawn cut').toEqual([]);
}

const WIDTHS = [390, 700, 900, 961, 1024, 1100, 1280, 1440];
WIDTHS.forEach((width, n) => {
  test(`r340a ${n + 1}: every search box's placeholder whole, Sync drawn, at ${width} px${width === 390 ? ' @phone' : ''}`, async ({ page }) => {
    test.setTimeout(240_000);
    await grower(page);
    await page.setViewportSize({ width, height: 900 });
    const read = new Set<string>();
    for (const path of PAGES) {
      await page.goto(path); await ready(page);
      // /labels draws its filter once the collection has opened, which Safari's engine does later (round 66, r62g 9)
      if (path === '/labels') await page.locator('#lb-q').waitFor({ timeout: 20_000 });
      // the boxes the app draws after it starts (the browse pages' box takes the plain form's place), then the fonts
      await page.waitForFunction(() => document.fonts.status === 'loaded', undefined, { polling: 50, timeout: 10_000 });
      const found = await boxes(page);
      for (const b of found) read.add(`${path} ${b.where}`);
      whole(found, `${path} at ${width}`);
    }
    // The boxes this width must have read (a count missed which: WebKit draws fewer of the species page's other fields)
    const must = ['/ page #search', '/labels page #lb-q', '/compare page #cmp-q', '/r340-no-such-page page #nf-q',
      ...(width > 960 ? ['/compare bar #site-search', '/plants/p1 bar #site-search', '/species/copiapoa-cinerea bar #site-search'] : [])];
    expect(must.filter((m) => !read.has(m)), 'boxes not read').toEqual([]);
  });
});

test('r340a 9: the bar\'s search opened over the bar, its placeholder whole, at 390 and 900 px @phone', async ({ page }) => {
  test.setTimeout(120_000);
  await grower(page);
  for (const width of [390, 900]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/compare', '/plants/p1']) {
      await page.goto(path); await ready(page);
      await page.locator('#topbar .iconbtn.searchicon').click();
      const box = page.locator('#topbar .site-search input');
      await expect(box, `${path} at ${width}: the opened box`).toBeVisible();
      await page.waitForFunction(() => document.fonts.status === 'loaded', undefined, { polling: 50, timeout: 10_000 });
      const found = (await boxes(page)).filter((b) => b.where.startsWith('bar'));
      expect(found.length, `${path} at ${width}: the bar's box read`).toBeGreaterThan(0);
      whole(found, `${path} at ${width}, opened`);
    }
  }
});
