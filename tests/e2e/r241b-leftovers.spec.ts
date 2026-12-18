/**
 * Round 241 (docs/REVIEW-ROUND-241.md; the second review's 88): five small leftovers, the parts a browser holds.
 *
 * 1. The cold section reads "lowest. The cold floor", not "lowest.The cold floor" (Svelte drops a space at a block's
 *    edge; r241a scans for any other).
 * 2. A species page with an iNaturalist lead says its share image's size (og:image:width and og:image:height), the
 *    pixel size of the large copy it names.
 * The axe note on the units switch (aria-allowed-role): the group named "Units" is not the form.
 * 3. The "N photographs" pill over the lead is 32 px to the eye and takes a tap 6 px above and below it: 44 px, as
 *    REVIEW 71 set for first-screen controls (it measured 121 x 32).
 *    Round 336: with the lead photograph loaded (answered by the test: without it, every photograph in the suite failed,
 *    and the failed hero hid the fault). Under a coarse pointer the loaded credit's 44 px tap area (theme.css,
 *    `.hero .cred::after`) was placed against the whole photograph and took every tap on the pill: the six points
 *    5 px and 1 px above, 1 px inside the top and bottom, 1 px and 5 px below, each met a.cred on round 333 with the
 *    photograph loaded, and the pill with it failed. Each is the pill's now (the photograph's box drawn above the
 *    credit's area), and the credit line still takes its own.
 * 4. In the dark theme, My plants' space picker (#plants-space) is drawn on the theme's own field ground (#1d201e) in
 *    its ink, and reads at 4.5 to 1 or better. The review's axe pass measured 4.27; Chromium here measured 8.9, the
 *    picker on the browser's own grey (rgb(59, 59, 59)), the one select of the tracker not on the site's field.
 * 5. /growers/write with no species lands on /growers' "Write a report", not "Not found".
 *
 * On efc2527: no size tags, a tap 5 px above the pill landed on the photograph, the picker on the browser's own
 * dark grey, and the bare address answered 404: FAILED.
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
import { seedWait } from './helpers/pace';
import { allOpen } from './helpers/folds';
import { WRITE_HEADING } from './helpers/growers-page';
import { servePhotos } from './r62w-shapes';

// Round 265: this file reads the long species page; on a phone every section starts open (helpers/folds.ts).
test.beforeEach(async ({ context }) => allOpen(context));

test.use({ serviceWorkers: 'block' });

test('r241b 1: the cold section keeps its space, and the units group is not the form', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const p = page.locator('#record-low');
  await expect(p).toContainText('lowest. The cold floor');
  await expect(p).not.toContainText('lowest.The');
  const g = page.getByRole('group', { name: 'Units' }).first();
  await expect(g).toBeAttached();
  expect(await g.evaluate((el) => el.tagName)).not.toBe('FORM');
  expect(await page.locator('form.useg[role]').count()).toBe(0);
});

test('r241b 2: the share image says its size', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const img = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(img).toMatch(/\/inat\/\d+\/large\.\w+$/);
  const w = Number(await page.locator('meta[property="og:image:width"]').getAttribute('content'));
  const h = Number(await page.locator('meta[property="og:image:height"]').getAttribute('content'));
  expect(Math.max(w, h)).toBeLessThanOrEqual(1024);
  expect(Math.min(w, h)).toBeGreaterThan(0);
});

test('r241b 3: the photographs pill takes a tap 44 px tall, the lead photograph loaded; the credit takes its own @phone', async ({ page }) => {
  await servePhotos(page); // round 336: the photograph loads (the runner refuses outside hosts otherwise)
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const lead = page.locator('.hero.photo:not(.failed) .phbox img');
  await expect.poll(() => lead.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0), { timeout: 15_000 }).toBe(true);
  const pill = page.locator('.phpill').first();
  await expect(pill).toBeVisible();
  const b = (await pill.boundingBox())!;
  for (const d of [-5, -1, 1, b.height - 1, b.height + 1, b.height + 5]) {
    const hit = await page.evaluate(([x, y]) => (document.elementFromPoint(x, y) as Element | null)?.closest('.phpill') != null, [b.x + b.width / 2, b.y + d]);
    expect(hit, `a tap at ${Math.round(d)} px from the pill's top`).toBe(true);
  }
  // The credit line under the photograph still takes a tap on it, and under a finger the room between it and the
  // photograph as well (its area reaches up to the photograph; below it, the name card is drawn over it, as before).
  const cred = page.locator('.hero.photo:not(.failed) a.cred');
  const c = (await cred.boundingBox())!;
  const coarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  for (const y of [c.y + c.height / 2, ...(coarse ? [c.y - 3] : [])]) {
    const hit = await page.evaluate(([x, y]) => (document.elementFromPoint(x, y) as Element | null)?.closest('a.cred') != null, [c.x + Math.min(40, c.width / 2), y]);
    expect(hit, `a tap at ${Math.round(y - c.y)} px from the credit's top`).toBe(true);
  }
});


test('r241b 4: the space picker reads at 4.5 to 1 in the dark theme', async ({ page }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 1000, height: 800 }); // round 274: from 1,100 px the spaces are a left column and the picker is not drawn
  await page.goto('/plants'); await ready(page);
  await page.click('#try-sample');
  await expect(page.locator('html[data-demo]')).toBeAttached({ timeout: 20_000 });
  await expect(page.locator('#plants-space')).toBeVisible({ timeout: seedWait() });
  const ratio = await page.locator('#plants-space').evaluate((el) => {
    const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
    const lum = ([r, g, b]: number[]) => { const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    let bg: number[] = [0, 0, 0, 0];
    for (let n: Element | null = el; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length === 3 || c[3] > 0) { bg = c; break; } }
    const fg = rgb(getComputedStyle(el).color);
    const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
    return (a + 0.05) / (b + 0.05);
  });
  expect(ratio).toBeGreaterThanOrEqual(4.5);
  expect(await page.locator('#plants-space').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(27, 31, 28)'); // round 268's dark card, #1b1f1c
});

test('r241b 5: /growers/write with no species lands on Write a report', async ({ page }) => {
  const r = await page.goto('/growers/write');
  expect(r?.status()).toBe(200);
  await expect(page).toHaveURL(/\/growers#growers-write$/);
  await expect(page.locator('#write-h')).toHaveText(WRITE_HEADING); // round 273: "Write your own" once a report is live
});

/**
 * 6. The owner's note of 8 December 2026, on a phone: the section strip's marked tab sat cut off at its edge as the page
 * scrolled. The strip was moved to keep `a.on` in view, read before Svelte moved the mark, so the tab kept in view was
 * the one before. On efc2527 at 390 px the marked tab ended outside the strip from the fourth section on: FAILED.
 */
test('r241b 6: scrolling down a species page, the marked tab is the section reached and sits whole in the strip @phone', async ({ page }) => {
  // Round 265 (UX-3's round 109, item 5): the link row is not drawn under 700 px (the sections' rows are the navigation
  // there, r265b 10), so this reads it at 1280 px, where it is; it was read at 390 px. Round 270 (UX-5 4.3): from 900 px
  // the index of sections replaces the row (r270b), so it is read at 800 px.
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const ids = await page.locator('nav.tabs a[href^="#"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')!.slice(1)));
  expect(ids.length).toBeGreaterThan(5);
  for (const id of ids) {
    // The section's heading just past the line the page counts it at, as a reader's scroll puts it.
    const ok = await page.evaluate(async (id) => {
      const el = document.getElementById(id);
      if (!el || el.getBoundingClientRect().height === 0) return 'skip';
      const line = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + (parseFloat(getComputedStyle(el).scrollMarginTop) || 110);
      scrollTo(0, scrollY + el.getBoundingClientRect().top - line + 2);
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) return 'foot';
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
      return 'ok';
    }, id);
    if (ok !== 'ok') continue;
    const on = page.locator('nav.tabs a.on');
    await expect(on, id).toHaveAttribute('href', `#${id}`);
    const [a, n] = await Promise.all([on.boundingBox(), page.locator('nav.tabs').boundingBox()]);
    expect(a!.x, `${id}: the tab's left edge in the strip`).toBeGreaterThanOrEqual(n!.x - 1);
    expect(a!.x + a!.width, `${id}: the tab's right edge in the strip`).toBeLessThanOrEqual(n!.x + n!.width + 1);
  }
});

/**
 * 7. The guard for 6's second cause, as round 220's for the pages of controls: with the browser's database held 1.5 s
 * past its opening, no section heading of a species page moves when the collection opens (an empty one, at 390 px).
 * On efc2527 "Under your lights" read "Your spaces · opening · what its habitat's light comes to" on one line and then
 * "No space with a lamp yet · …" on two, and every heading from From growers on moved 20 px: FAILED.
 */
test('r241b 7: no section heading of a species page moves when the collection opens @phone', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const open = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (this: IDBFactory, ...a: [string, number?]) {
      const req = open.apply(this, a);
      let held = true;
      req.addEventListener('success', (e) => {
        if (!held) return;
        e.stopImmediatePropagation();
        setTimeout(() => { held = false; req.dispatchEvent(new Event('success')); }, 1500);
      });
      return req;
    };
  });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const tops = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('main h2.sec[id]')].map((h) => [h.id, Math.round(h.getBoundingClientRect().top + scrollY)])));
  expect(await page.evaluate(() => document.documentElement.dataset.collection ?? null), 'measured before the collection opens').toBeNull();
  const before = await tops();
  // Round 270, at the second sighting of a 66 px move (docs/GATE-FAILURES.md): every block in main's height, by its place
  // in the page, so a failure names the block that changed, the cause round 241's probe never caught.
  const heights = () => page.evaluate(() => [...document.querySelectorAll('main *')].map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]}#${e.id} ${Math.round(e.getBoundingClientRect().height)}`));
  const hb = await heights();
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const after = await tops();
  if (JSON.stringify(after) !== JSON.stringify(before)) {
    const ha = await heights();
    const changed = hb.flatMap((h, k) => (ha[k] !== h ? [`${k}: ${h} -> ${ha[k]}`] : [])).slice(0, 30);
    console.log(`r241b 7: blocks whose height changed as the collection opened (the first 30):\n  ${changed.join('\n  ')}`);
  }
  expect(after).toEqual(before);
});

/**
 * 8. A tab tapped lands its section's heading where every other tab lands its own, and within the line the strip marks a
 * section at, so the tab stays marked once the tap's grace (1.2 s) is over. On efc2527 From growers' heading, drawn by its own component, kept the site's 108 px scroll
 * margin against the page's 64: it landed 44 px lower, past the line the strip counts at, and Cultivation was marked
 * again: FAILED.
 */
test('r241b 8: each tab lands its heading at one height, and stays marked @phone', async ({ page }) => {
  // Round 265 (UX-3's round 109, item 5): the link row is not drawn under 700 px (the sections' rows are the navigation
  // there, r265b 10), so this reads it at 1280 px, where it is; it was read at 390 px. Round 270 (UX-5 4.3): from 900 px
  // the index of sections replaces the row (r270b), so it is read at 800 px.
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  const ids = await page.locator('nav.tabs a[href^="#"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')!.slice(1)));
  const landed: Record<string, number> = {};
  for (const id of ids) {
    await page.locator(`nav.tabs a[href="#${id}"]`).click();
    // The jump settled: the heading in one place over five frames.
    const at = await page.evaluate(async (id) => {
      const el = document.getElementById(id)!;
      const tops: number[] = [];
      for (let i = 0; i < 200 && !(tops.length >= 5 && new Set(tops.slice(-5)).size === 1); i++) { await new Promise(requestAnimationFrame); tops.push(Math.round(el.getBoundingClientRect().top)); }
      // The line the strip counts a heading as passed at (the page's own reading of it): the scroll padding, the first
      // heading's scroll margin, and 8 px. A heading past it is marked only while the tap's grace lasts.
      const first = document.querySelector<HTMLElement>('h2.sec[id]')!;
      const line = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + (parseFloat(getComputedStyle(first).scrollMarginTop) || 110) + 8;
      return { top: tops[tops.length - 1], line, foot: innerHeight + scrollY >= document.documentElement.scrollHeight - 2 };
    }, id);
    if (at.foot) continue; // the page's foot: the last sections cannot reach the line, and the last is marked there
    landed[id] = at.top;
    expect(at.top, `${id} lands within the line the strip marks it at`).toBeLessThanOrEqual(at.line);
    await expect(page.locator('nav.tabs a.on'), id).toHaveAttribute('href', `#${id}`);
  }
  // One height, to within the pixel a fractional scroll rounds to (Firefox lands at 128 and 129).
  const h = Object.values(landed);
  expect(Math.max(...h) - Math.min(...h), JSON.stringify(landed)).toBeLessThanOrEqual(1);
});

/**
 * 9. The owner's second screenshot of 8 December 2026 (Names & registers on a phone): the "Elsewhere" line's links, each
 * made a 44 px box to take a tap, set on lines of the paragraph's own height, so its lines stood unevenly apart. On a
 * touch screen every line of the paragraph is now the tap's height, and each link takes a tap of it (read on Copiapoa
 * cinerea, whose fixture names Tropicos and the IUCN Red List). On efc2527 at 390 px the line pitches were uneven: FAILED.
 */
test('r241b 9: the Elsewhere line stands evenly on a touch screen @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  test.skip(!(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)), 'a mouse takes the links as text; the 44 px tap is for a touch screen');
  const p = page.locator('#elsewhere');
  await expect(p.locator('a').first()).toBeAttached();
  const m = await p.evaluate((el) => {
    // Each line's text, by the glyph boxes of the paragraph's text (a link's box is not its line's).
    const all: number[] = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!n.textContent!.trim()) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      for (const x of r.getClientRects()) if (x.height > 0) all.push(x.bottom);
    }
    all.sort((a, b) => a - b);
    const tops: number[] = [];
    for (const b of all) if (!tops.length || b - tops[tops.length - 1] > 6) tops.push(Math.round(b));
    const pitch = tops.slice(1).map((t, i) => t - tops[i]);
    const links = [...el.querySelectorAll('a')].map((a) => Math.round(a.getBoundingClientRect().height));
    return { lines: tops.length, pitch, links, h: Math.round(el.getBoundingClientRect().height) };
  });
  expect(m.lines, JSON.stringify(m)).toBeGreaterThan(1);
  for (const d of m.pitch) expect(Math.abs(d - 44), JSON.stringify(m)).toBeLessThanOrEqual(1);
  for (const h of m.links) expect(h, JSON.stringify(m)).toBeGreaterThanOrEqual(44);
});
