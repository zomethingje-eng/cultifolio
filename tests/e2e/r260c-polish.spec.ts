/**
 * Round 260: the UX hand-off's 94, items 1 to 5, and 97 (Privacy as its own page), as a reader meets them.
 *
 * 1. The year's charts: a strip of twelve month letters above the first chart and another below the last, at 390 and
 *    1280 px; the light chart's "year's mean" at its title's size.
 * 2. A related strip's Compare buttons stand at one height; from 1100 px a strip that fits fills its row.
 * 3. The footer, browse's "Order:" line and "Elsewhere" carry no "·" between links; "Elsewhere" is under 180 px tall.
 * 4. The about pages: at 390 px the tab row is one row high with the current tab in view; at 1280 px /about/how's
 *    contents stay in view as the page scrolls; at 390 px every h2 section links back to them; h2 is never lighter or
 *    smaller than h3.
 * 5. Every search box but /compare's says the one placeholder, whose text has 8 px or more of room at 320 and 390 px.
 * 6. /about/privacy: 200, the heading, six rows, its tab current; /privacy redirects there; /about/how#privacy and
 *    #on-device land by a link to it; every moved id resolves on the new page.
 *
 * On 899260bd: 1 FAILED (one strip, at the top); 2 FAILED (Compare 277 to 315 px down); 3 FAILED (14 dots in the footer);
 * 4 FAILED (three rows at 390 px; the contents at the top only); 5 FAILED (three wordings); 6 FAILED (/about/privacy 404).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';

const SPECIES = '/species/copiapoa-cinerea';
const PLACEHOLDER = 'Search plants'; // round 340
const MOVED = ['withdrawn-text', 'bcss', 'on-device', 'offline-fallback', 'site-square', 'problem-sent', 'lead-q80', 'nel', 'cloud-limit', 'keys-kept', 'http-cache'];

async function at(page: Page, width: number, path: string) {
  await page.setViewportSize({ width, height: 844 });
  await page.goto(path); await ready(page);
}

for (const width of [390, 1280]) {
  test(`r260c 1: the month letters above the first chart and below the last, the mean at the title's size, at ${width} px`, async ({ page }) => {
    await at(page, width, SPECIES);
    const panel = page.locator('#year-panel');
    await panel.scrollIntoViewIfNeeded();
    const strips = panel.locator('.charts > svg.axis');
    await expect(strips).toHaveCount(2);
    for (const i of [0, 1]) expect((await strips.nth(i).locator('text:not(.hab)').allTextContents()).filter((t) => /^[A-Z]/.test(t)).length, `strip ${i}`).toBe(12);
    const boxes = await panel.locator('.charts > svg').evaluateAll((svgs) => svgs.map((s) => ({ axis: s.classList.contains('axis'), top: s.getBoundingClientRect().top })));
    const charts = boxes.filter((b) => !b.axis);
    expect(boxes[0].axis).toBe(true);
    expect(boxes[boxes.length - 1].axis).toBe(true);
    expect(boxes[boxes.length - 1].top).toBeGreaterThan(charts[charts.length - 1].top);
    const mean = panel.locator('.chartname .mean');
    if (await mean.count()) {
      const [m, t] = await mean.evaluate((el) => [getComputedStyle(el).fontSize, getComputedStyle(el.parentElement!).fontSize]);
      expect(m).toBe(t);
    }
  });

  test(`r260c 2: a related strip's Compare buttons at one height, at ${width} px`, async ({ page }) => {
    await at(page, width, SPECIES);
    const strips = page.locator('.relstrip');
    test.skip((await strips.count()) === 0, 'the fixture species has no related strip');
    for (const s of await strips.all()) {
      await s.scrollIntoViewIfNeeded();
      const tops = await s.locator('.relcell').evaluateAll((cells) => cells.map((c) => Math.round((c.lastElementChild as HTMLElement).getBoundingClientRect().top)));
      expect(new Set(tops).size, JSON.stringify(tops)).toBeLessThanOrEqual(1);
      if (width >= 1100) {
        const m = await s.evaluate((el) => ({ fits: el.scrollWidth <= el.clientWidth + 1, right: el.getBoundingClientRect().right, last: (el.lastElementChild as HTMLElement).getBoundingClientRect().right, n: el.children.length }));
        if (m.fits && m.n >= 6) expect(m.right - m.last).toBeLessThanOrEqual(10); // 8 px and the strip's 2 px padding
      }
    }
  });
}

for (const width of [320, 390]) {
  test(`r260c 3: the footer, "Order:" and "Elsewhere" carry no dot between links, at ${width} px`, async ({ page }) => {
    await at(page, width, SPECIES);
    const foot = page.locator('footer.credits .links1');
    await expect(foot.locator('a').first()).toBeAttached();
    expect(await foot.innerText()).not.toContain('·');
    const el = page.locator('#elsewhere');
    if (await el.locator('a').count()) {
      const links = await el.evaluate((p) => [...p.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent ?? '').join(''));
      expect(links).not.toContain('·');
      if (width === 390) expect((await el.boundingBox())!.height).toBeLessThan(180);
    }
    await at(page, width, '/browse?view=list');
    const order = page.locator('.bv .sort:visible, .bv details.sortd:visible').first(); // round 332: under 900 px the order is a fold
    if (await order.count()) expect(await order.textContent()).not.toContain('·');
  });
}

test('r260c 4a: at 390 px the about row is one row high on every about page, the current tab in view', async ({ page }) => {
  for (const [path, id] of [['/about', 'about'], ['/about/how', 'how'], ['/about/privacy', 'privacy'], ['/about/formats', 'formats'], ['/about/posting', 'posting']] as const) {
    await at(page, 390, path);
    const nav = page.locator('nav#about-pages');
    const m = await nav.evaluate((n) => {
      const tops = new Set([...n.querySelectorAll('li')].map((l) => Math.round(l.getBoundingClientRect().top)));
      const on = n.querySelector('a[aria-current="page"]')?.getBoundingClientRect();
      return { rows: tops.size, on: on ? { left: on.left, right: on.right } : null };
    });
    expect(m.rows, path).toBe(1);
    if (m.on) { expect(m.on.left, path).toBeGreaterThanOrEqual(0); expect(m.on.right, path).toBeLessThanOrEqual(390); }
    else expect(id, `${path}: no current tab`).toBe('about'); // /about is the row's own home
  }
});

test('r260c 4b: at 1280 px /about/how\'s contents stay in view as the page scrolls', async ({ page }) => {
  await at(page, 1280, '/about/how');
  const toc = page.locator('nav#contents');
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (const y of [0, 5000, 15000].map((v) => Math.min(v, max))) {
    await page.evaluate((v) => scrollTo(0, v), y);
    // In view: most of the list on screen. At the page's very end the list ends with the text it sits beside, as a
    // sticky list does, so its top may be above the screen's while its links stay in view.
    const seen = await toc.evaluate((n) => { const r = n.getBoundingClientRect(); return Math.min(r.bottom, innerHeight) - Math.max(r.top, 0); });
    expect(seen, `at ${y}`).toBeGreaterThanOrEqual(200);
  }
});

test('r260c 4c: at 390 px every h2 section of /about/how links back to the contents, and h2 is never smaller than h3 (round 268: h2 the serif at 400, h3 the sans at 600)', async ({ page }) => {
  await at(page, 390, '/about/how');
  const missing = await page.locator('article.prose > section:not(.brief)').evaluateAll((ss) => ss.filter((s) => s.querySelector('h2') && !s.querySelector('a[href="#contents"]')).map((s) => s.querySelector('h2')!.id));
  expect(missing).toEqual([]);
  await expect(page.locator('a[href="#contents"]').first()).toBeVisible();
  for (const path of ['/about/how', '/about/formats', '/about/privacy']) {
    await at(page, 390, path);
    const [h2, h3] = await page.evaluate(() => ['h2', 'h3'].map((t) => { const e = document.querySelector(`article.prose ${t}`); if (!e) return null; const c = getComputedStyle(e); return { w: Number(c.fontWeight), s: parseFloat(c.fontSize) }; }));
    if (h2 && h3) { expect(h2.w, path).toBe(400); expect(h2.s, path).toBeGreaterThanOrEqual(h3.s); }
  }
});

for (const width of [320, 390]) {
  test(`r260c 5: every search box but /compare's says the one placeholder, with 8 px of room, at ${width} px`, async ({ page }) => {
    for (const path of ['/', '/search?q=aloe', '/no-such-page-zzz', SPECIES]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(path); await ready(page);
      const boxes = await page.evaluate(() => {
        const out: Array<{ ph: string; room: number; id: string; w: number; fs: string }> = [];
        const ctx = document.createElement('canvas').getContext('2d')!;
        for (const i of document.querySelectorAll<HTMLInputElement>('input[type="search"], input[name="q"]')) {
          if (!i.placeholder || i.offsetParent === null || i.id === 'search' && i.placeholder.startsWith('Search your plants')) continue;
          const c = getComputedStyle(i);
          const ph = getComputedStyle(i, '::placeholder'); // the placeholder's own face, where it differs (the front box on a phone)
          ctx.font = `${c.fontStyle} ${c.fontWeight} ${ph.fontSize || c.fontSize} ${c.fontFamily}`;
          const inner = i.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight);
          out.push({ ph: i.placeholder, room: inner - ctx.measureText(i.placeholder).width, id: i.id, w: i.clientWidth, fs: ph.fontSize });
        }
        return out;
      });
      for (const b of boxes) {
        if (b.ph.startsWith('Search species, genus')) continue; // the catalogue's own filter, not a search of the site
        if (path === '/') expect(b.ph, path).toMatch(/^Search [\d,]+ species$/); // round 360 (Design's front page): the front box counts what it searches
        else expect(b.ph, path).toBe(PLACEHOLDER);
        expect(b.room, `${path}: #${b.id}, ${b.w} px wide, ${b.fs}`).toBeGreaterThanOrEqual(8);
      }
    }
  });
}

test('r260c 6: /about/privacy is a page of its own, and the old addresses land by a link to it', async ({ page }) => {
  await at(page, 1280, '/about/privacy');
  await expect(page.locator('h2#privacy')).toHaveText('What the site knows about you');
  await expect(page.locator('details.full')).toHaveCount(6);
  await expect(page.locator('nav#about-pages a[aria-current="page"]')).toHaveText('Privacy');
  for (const id of MOVED) await expect(page.locator(`[id="${id}"]`), id).toHaveCount(1);
  const r = await page.request.get('/privacy', { maxRedirects: 0 });
  expect(r.status()).toBe(301);
  expect(r.headers()['location']).toMatch(/\/about\/privacy$/);
  for (const hash of ['privacy', 'on-device']) {
    await page.goto(`/about/how#${hash}`); await ready(page);
    const near = await page.locator(`[id="${hash}"]`).evaluate((el) => !!el.closest('section')?.querySelector('a[href="/about/privacy"]'));
    expect(near, hash).toBe(true);
  }
  expect(await page.locator('a[href="/about/how#privacy"]').count()).toBe(0);
});
