/**
 * Round sixty-two, agent W: the species page keeps what the grower typed (decision 1, outside review A13), the front
 * page's first screen with a live-shaped corpus (decision 8, A10, B1), the phone's hero credit (A12) and compare's
 * fourth species (visitor-words 13). Each failed on the base of round sixty-two.
 *
 * Run against a server already up: PW_REUSE=1 npx playwright test tests/e2e/r62w-pages.spec.ts
 */
import { test, expect, type Page } from '@playwright/test';
import { goneQuiet } from './helpers/settled';
import { servePhotos, liveShapedHome } from './r62w-shapes';

async function ready(p: Page) {
  await p.locator('html[data-ready]').waitFor({ state: 'attached' });
}

test.describe('the species notes draft (A13)', () => {
  /** Write notes on humilis, then open cinerea's editor and type a draft there. */
  async function draftOnCinerea(page: Page) {
    await page.goto('/species/copiapoa-humilis');
    await ready(page);
    await page.getByRole('button', { name: 'Write a note' }).click();
    await page.locator('#my-notes').fill('HUMILIS own notes');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.locator('#your-notes .cult .body')).toHaveText('HUMILIS own notes');
    await page.goto('/species/copiapoa-cinerea');
    await ready(page);
    await page.getByRole('button', { name: 'Write a note' }).click();
    await page.locator('#my-notes').fill('CINEREA draft');
  }
  const humilisTile = (page: Page) => page.locator('[data-fold="s-related"] .relstrip a.reltile[href="/species/copiapoa-humilis"]').first();

  test('a related tile asks first; leaving drops the draft, and the other species keeps its own notes', async ({ page }) => {
    await draftOnCinerea(page);
    let asked = '';
    page.once('dialog', (d) => { asked = d.message(); void d.accept(); });
    await humilisTile(page).click();
    await page.waitForURL(/copiapoa-humilis$/);
    await ready(page);
    expect(asked).toContain('What you typed here will be lost');
    // The page was made afresh: no editor open, no draft carried, humilis's own notes as they were.
    await expect(page.locator('#my-notes')).toHaveCount(0);
    await expect(page.locator('#your-notes .cult .body')).toHaveText('HUMILIS own notes');
    await expect(page.locator('body')).not.toContainText('CINEREA draft');
  });

  test('Cancel on the question keeps the draft on its own page', async ({ page }) => {
    await draftOnCinerea(page);
    page.once('dialog', (d) => void d.dismiss());
    await humilisTile(page).click();
    await goneQuiet(page); // a negative, read once the page has gone quiet (helpers/settled.ts): the refused move would have begun
    expect(page.url()).toMatch(/copiapoa-cinerea$/);
    await expect(page.locator('#my-notes')).toHaveValue('CINEREA draft');
  });

  test('an unchanged editor leaves without asking', async ({ page }) => {
    await page.goto('/species/copiapoa-cinerea');
    await ready(page);
    await page.getByRole('button', { name: 'Write a note' }).click();
    let asked = false;
    page.once('dialog', (d) => { asked = true; void d.dismiss(); });
    await page.locator('a.reltile[href="/species/copiapoa-humilis"]').first().click();
    await page.waitForURL(/copiapoa-humilis$/);
    expect(asked).toBe(false);
  });
});

test.describe('phone, 390 × 844', () => {
  // The service worker blocked: in Safari's engine a page the worker controls sends its photographs past `page.route`
  // (round sixty-five, smoke 1528), so the strip's first three asked the real host and "did not load", and the wait for
  // them ran out, both times (round sixty-six; the all-engines run). Nothing here is about the worker.
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'en-GB', serviceWorkers: 'block' });

  test('the first screen holds the lead and the search; the grouping controls and the first row follow the strip, with a live-shaped corpus (A10, B1; round eighty-seven)', async ({ page }) => {
    await servePhotos(page);
    await liveShapedHome(page);
    await page.goto('/about/how');
    await ready(page);
    // A client-side visit, so the page is drawn from the live-shaped data: twelve photographs that load, 25 letters, long names.
    // Round 102: the catalogue's address, by a link as the tab bar's was (the bare `/` is the front page, with no catalogue).
    await page.evaluate(() => { const a = document.createElement('a'); a.href = '/?by=genus'; document.body.appendChild(a); a.click(); });
    await page.waitForURL(/\/\?by=genus$/);
    await expect(page.locator('section.featured:visible .strip .ftile')).toHaveCount(12); // the one strip, above the search at every width (round seventy-six)
    await expect(page.locator('.letters a')).toHaveCount(25);
    await page.waitForFunction(() => [...document.querySelectorAll<HTMLImageElement>('section.featured .strip img')].slice(0, 3).every((i) => i.complete && i.naturalWidth > 0));
    const m = await page.evaluate(() => {
      const b = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      const tab = b('#tabbar').top;
      return { scrollY, tab, pitchLines: [...document.querySelectorAll('.pitch li')].filter((l) => (l as HTMLElement).offsetParent).length, strip: b('section.featured').height, stripImg: b('section.featured .ftile:nth-child(2) img').height, lead: b('section.lead h1').bottom, barSearch: b('#topbar .searchicon').bottom, search: b('.toolrow .searchbar').top, group: b('.tools .seg').top, chips: b('.tools .chiprow').top, az: b('.tools .azbtn').top, letters: b('.letters').height, rowTop: b('.rows .grow').top, stripTop: b('section.featured').top };
    });
    expect(m.scrollY).toBe(0);
    expect(m.pitchLines).toBe(0); // the welcome line is the introduction while it is shown, the pitch's one sentence after (round sixty-three, V3 and V4)
    expect(m.letters).toBeLessThanOrEqual(48); // one line of letters, not four
    // A loaded photograph keeps its tile's shape (a 112 px square, not 240 px tall). The strip's own height was capped at
    // 200 px here; since round seventy-six a credit is whole on as many lines as it takes, so the photograph is what is held.
    expect(m.stripImg).toBeLessThanOrEqual(112.5);
    expect(m.strip).toBeLessThanOrEqual(240);
    // Round eighty-seven (plan D1, DESIGN-87): the lead's sentence and the top bar's search are the first screen; the search
    // button takes the cursor to the catalogue's box, and the box, every grouping control and the first row come after the
    // strip, in that order, as round seventy-six set them.
    for (const [k, y] of Object.entries({ lead: m.lead, search: m.barSearch })) expect(y, `${k} bottom ${y} against the tab bar at ${m.tab}`).toBeLessThanOrEqual(m.tab);
    for (const y of [m.search, m.group, m.chips, m.az, m.rowTop]) expect(y).toBeGreaterThan(m.stripTop);
    expect(m.rowTop).toBeGreaterThan(Math.max(m.search, m.group, m.chips, m.az));
    // The placeholder fits its box: measured in the box's own font.
    const fit = await page.locator('.toolrow .searchbar').evaluate((el: HTMLInputElement) => {
      const cs = getComputedStyle(el);
      const ctx = document.createElement('canvas').getContext('2d')!;
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      return { text: ctx.measureText(el.placeholder).width, room: el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) };
    });
    expect(fit.text).toBeLessThanOrEqual(fit.room);
  });

  test("the hero credit names the licence first and whole on a phone (A12)", async ({ page }) => {
    await servePhotos(page);
    await page.goto('/species/copiapoa-cinerea');
    await ready(page);
    const lic = page.locator('.hero .cred .lic');
    await expect(lic).toHaveText('CC BY');
    const g = await page.evaluate(() => {
      const l = document.querySelector('.hero .cred .lic') as HTMLElement, by = document.querySelector('.hero .cred .by') as HTMLElement;
      // Cut is measured against the credit's own box: an inline span's own scroll width is 0 in Firefox (round 156: the credit is one line).
      const lb = l.getBoundingClientRect(), cb = (l.closest('.cred') as HTMLElement).getBoundingClientRect();
      return { licTop: lb.top, byTop: by.getBoundingClientRect().top, licCut: lb.right > cb.right + 1 || lb.left < cb.left - 1 };
    });
    expect(g.byTop).toBeGreaterThanOrEqual(g.licTop); // round 156 (the look hand-off's 50): one line under the photograph, wrapping where it must; the licence first
    expect(g.licCut).toBe(false);
  });
});

test.describe('desktop, 1280 × 800', () => {
  test.use({ viewport: { width: 1280, height: 800 }, locale: 'en-GB' });

  // Round seventy-four: the feature this test also followed is gone (the owner's decision 3); the chip's half stays.
  test('a chip click moves no row (A10, B1; second pass, the outside triage\'s 2)', async ({ page }) => {
    await page.goto('/?by=genus'); // round 102: the catalogue's address; the bare `/` is the front page
    await ready(page);
    const at = () => page.evaluate(() => {
      const top = (s: string) => document.querySelector(s)!.getBoundingClientRect().top + scrollY;
      return { search: top('.toolrow .searchbar'), chips: top('.chiprow'), toolEnd: document.querySelector('.toolrow')!.getBoundingClientRect().bottom + scrollY, row: top('.rows .grow') };
    });
    const before = await at();
    // The rows follow the toolbar that governs them: nothing but the letter index between them.
    expect(before.row - before.toolEnd).toBeLessThan(110);
    await page.locator('.chiprow a', { hasText: 'Climate known' }).click();
    await page.waitForURL(/chip=climate/);
    await expect(page.locator('.chiprow a.on')).toContainText('Climate known');
    const after = await at();
    expect(Math.abs(after.chips - before.chips)).toBeLessThan(2); // the chip stays under the pointer
    // The fixture's chip leaves one letter, so the letter line goes: the rows move by that line at most.
    expect(after.row - after.toolEnd).toBeLessThan(110);
    expect(Math.abs(after.row - before.row)).toBeLessThan(50);
  });

  test('compare says when it left a species out of a shared link (visitor-words 13)', async ({ page }) => {
    await page.goto('/compare?s=copiapoa-cinerea,copiapoa-humilis,refusia-testii,welwitschia-mirabilis');
    await ready(page);
    await expect(page.locator('#left-out')).toContainText('Three at a time: Welwitschia mirabilis was left out.');
    await expect(page.locator('#left-out a')).toHaveAttribute('href', /s=copiapoa-humilis,refusia-testii,welwitschia-mirabilis/);
  });
});
