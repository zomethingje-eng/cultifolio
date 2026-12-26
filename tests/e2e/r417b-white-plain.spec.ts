/**
 * Round 417 (Design's hand-off of 26 December 2026), in the browser. Proves, on the pages of the test set at a phone's width and a
 * computer's, with every fold open:
 * 1. the light page is white, and nothing on it has the old cream or its sunk band for a ground;
 * 2. nothing set in capitals by a style is three words or a question;
 * 3. the six figures' cards, and the tiles of "How cold it gets", have one border on all four sides, in the light theme and the
 *    dark; each figure's name keeps its colour;
 * 4. the dark theme's ground is as it was.
 * On 82d33c8a: 1, 2 and 3 FAIL.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready, addPlant } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

/** Every text set in capitals by its style that is three words or more, or a question; and every ground of an old colour. */
const look = (page: Page) => page.evaluate(() => {
  for (let i = 0; i < 4; i++) for (const d of document.querySelectorAll<HTMLDetailsElement>('details:not([open])')) d.open = true;
  const long: string[] = [], old: string[] = [];
  for (const e of document.querySelectorAll<HTMLElement>('body, body *')) {
    const cs = getComputedStyle(e);
    if (['rgb(250, 248, 243)', 'rgb(241, 238, 230)', 'rgb(250, 246, 238)'].includes(cs.backgroundColor)) old.push(e.className || e.tagName);
    if (cs.textTransform !== 'uppercase' || ['SCRIPT', 'STYLE', 'OPTION', 'INPUT'].includes(e.tagName) || e.closest('.vh')) continue; // .vh: read out, never seen
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue!.trim())) continue;
    const t = [...e.childNodes].filter((n) => n.nodeType === 3 || (getComputedStyle(n as Element).textTransform === 'uppercase' && !(n as Element).classList?.contains('vh'))).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim();
    if (t.includes('?') || t.split(' ').filter((w) => /[\p{L}\p{N}]/u.test(w)).length > 2) long.push(`${e.tagName}.${e.className}: ${t}`);
  }
  return { long, old, page: getComputedStyle(document.body).backgroundColor, root: getComputedStyle(document.documentElement).backgroundColor };
});
const PAGES = ['/', '/browse?r=NAM', '/browse?r=NAM&view=map', '/region', '/region/namibia', '/genus/copiapoa', '/group', '/compare?a=copiapoa-cinerea&b=welwitschia-mirabilis', '/species/copiapoa-cinerea', '/species/welwitschia-mirabilis', '/about', '/about/data', '/about/how', '/growers', '/growers/write', '/plants', '/plants/new', '/propagation/new', '/labels', '/places', '/settings'];

for (const w of [390, 1280]) test(`r417b 1, 2: ${w} px: the page is white; capitals for one or two words alone @phone`, async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: w, height: 844 });
  for (const p of PAGES) {
    await page.goto(p); await ready(page);
    const l = await look(page);
    expect(l.long, p).toEqual([]);
    expect(l.old, p).toEqual([]);
    expect([l.page, l.root], p).toContain('rgb(255, 255, 255)');
  }
});

test('r417b 2: a plant\'s page, its editing form and its report', async ({ page }) => {
  await page.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013'); await ready(page);
  await addPlant(page);
  const at = new URL(page.url()).pathname;
  expect((await look(page)).long).toEqual([]);
  await page.goto(`${at}/report`); await ready(page);
  await expect(page.getByText('Which hemisphere do you grow in?').first()).toBeVisible();
  expect((await look(page)).long).toEqual([]);
});

for (const scheme of ['light', 'dark'] as const) test(`r417b 3, 4: the six cards, ${scheme} @phone`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: scheme });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const sides = (at: string) => page.locator(at).evaluateAll((es) => es.map((e) => { const c = getComputedStyle(e); return ['Top', 'Right', 'Bottom', 'Left'].map((s) => `${c.getPropertyValue(`border-${s.toLowerCase()}-width`)} ${c.getPropertyValue(`border-${s.toLowerCase()}-color`)}`); }));
  const cards = await sides('dl.six:visible .card'), tiles = await sides('#hardiness .htile');
  expect(cards).toHaveLength(6);
  expect(tiles.length).toBeGreaterThan(3);
  for (const c of [...cards, ...tiles]) { expect(new Set(c).size, c.join()).toBe(1); expect(c[0]).toMatch(/^1px /); }
  const names = await page.locator('dl.six:visible .card dt .open').evaluateAll((es) => es.map((e) => getComputedStyle(e).color));
  expect(new Set(names).size).toBe(6);
  if (scheme === 'dark') expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim())).toBe('#131614');
});
