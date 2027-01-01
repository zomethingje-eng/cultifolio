/**
 * Round 265 (UX-3's round 109): the species page on a phone, in three depths. Proves:
 * 1. At 390 px the folding sections are closed from the first paint, each a row with its closed line; at 1280 px every
 *    one is open, no line is drawn, and a click on a heading does not close it.
 * 2. No section changes between open and closed after the first paint, on a phone and on a desktop (a MutationObserver
 *    installed before the page's own script, recording every change to `open`).
 * 3. Opening a section and reloading leaves it open, the same section is open on another species, the others closed;
 *    the device's record is per section.
 * 4. A link to a section's anchor opens it and lands on it, from the address and from a link on the page.
 * 5. Every figure is in the HTML as served, with every section closed.
 * On 5cdbef7f: no section folds, every test here FAILED. On 0e57cf41 r265b 1, 2 FAILED in Firefox on GitHub (both tries):
 * every section's own ruling counted as a change (watchFolds says why).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';

// The folds as a reader meets them: nothing kept on the device (the config opens every section for the other specs).
test.use({ storageState: { cookies: [], origins: [] } });

const SP = '/species/welwitschia-mirabilis';
// A page with a habitat climate (the fixture's Welwitschia has none: its climate is pending), for the six and the compare row.
const CL = '/species/copiapoa-cinerea';

/** Record every change to a folding section's `open` after its own ruling, from before any of the page's scripts. A
 * section's inline line (cfFold) marks it `data-folded` and then closes it, in one script and so in one batch of
 * mutations: that change is the ruling, made before the section is drawn (r265a checks the line sits straight after the
 * summary, before the section's content), and is not counted. Any later change to `open` is. A section never ruled (a
 * navigation inside the site) is counted from the first frame. Round 265's gate fix: two animation frames were taken as
 * "the first paint" before, and Firefox can run them while the page is still being parsed, so a section's own ruling,
 * parsed after them, was counted as a change (r265b 1, 2 and 4 on GitHub, dd426e5a and 0e57cf41).
 */
async function watchFolds(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { foldChanges: string[]; painted: boolean };
    w.foldChanges = [];
    w.painted = false;
    requestAnimationFrame(() => requestAnimationFrame(() => (w.painted = true)));
    const ruled = new WeakSet<Element>();
    new MutationObserver((ms) => {
      const rulingNow = new Set<Element>();
      for (const m of ms) if (m.attributeName === 'data-folded' && m.oldValue === null && !ruled.has(m.target as Element)) rulingNow.add(m.target as Element);
      for (const m of ms) {
        const el = m.target as HTMLElement;
        if (m.attributeName !== 'open' || !el.matches?.('details.sfold') || rulingNow.has(el)) continue;
        if ((m.oldValue !== null) === el.hasAttribute('open')) continue;
        if (ruled.has(el) || w.painted) w.foldChanges.push(`${el.dataset.fold} ${(el as HTMLDetailsElement).open}`);
      }
      for (const el of rulingNow) ruled.add(el);
    }).observe(document, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['open', 'data-folded'] });
  });
}

const folds = (page: Page) =>
  page.locator('details.sfold').evaluateAll((ds) =>
    ds
      // A fold the page does not show (From growers with nothing in it, under its quiet line) is not a row.
      .filter((d) => d.getClientRects().length > 0 && !d.classList.contains('opener'))
      .map((d) => ({ id: (d as HTMLElement).dataset.fold!, open: (d as HTMLDetailsElement).open, line: d.querySelector('.cline')?.getBoundingClientRect().height ?? 0, guide: !!d.parentElement?.querySelector('#growers-guide-open') }))
  );

test.describe('r265b on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('r265b 1, 2: every section closed from the first paint, each with its line; nothing changes after', async ({ page }) => {
    await watchFolds(page);
    await page.goto(SP);
    await ready(page);
    await page.waitForLoadState('networkidle');
    const f = await folds(page);
    expect(f.length).toBeGreaterThan(0);
    for (const s of f) expect(s, s.id).toMatchObject({ open: false });
    // Every row has its line; From growers with a guide has the guide's card under it instead (item 6).
    for (const s of f) if (!s.guide) expect(s.line, `${s.id}'s line`).toBeGreaterThan(0);
    expect(await page.evaluate(() => (window as unknown as { foldChanges: string[] }).foldChanges)).toEqual([]);
  });

  test('r265b 3: what the reader opened stays open, section by section, on every species', async ({ page }) => {
    await page.goto(SP);
    await ready(page);
    await page.locator('details[data-fold="s-registers"] > summary').click();
    await expect(page.locator('details[data-fold="s-registers"]')).toHaveAttribute('open', '');
    // The browser sends a toggle after the change; the device's record follows it.
    await expect.poll(() => page.evaluate(() => localStorage.getItem('cultifolio.openSections'))).toBe('["s-registers"]');
    await page.reload();
    await expect(page.locator('details[data-fold="s-registers"]')).toHaveAttribute('open', '');
    for (const s of await folds(page)) if (s.id !== 's-registers') expect(s, s.id).toMatchObject({ open: false });
    await page.goto('/species/copiapoa-cinerea');
    await ready(page);
    await expect(page.locator('details[data-fold="s-registers"]')).toHaveAttribute('open', '');
    await page.locator('details[data-fold="s-registers"] > summary').click();
    await expect.poll(() => page.evaluate(() => localStorage.getItem('cultifolio.openSections'))).toBe('[]');
    await page.reload();
    await expect(page.locator('details[data-fold="s-registers"]')).not.toHaveAttribute('open', '');
  });

  test('r265b 4: an anchor opens its section and lands on it', async ({ page }) => {
    await watchFolds(page);
    await page.goto(`${SP}#s-registers`);
    await ready(page);
    await expect(page.locator('details[data-fold="s-registers"]')).toHaveAttribute('open', '');
    await expect(page.locator('#s-registers')).toBeInViewport();
    expect(await page.evaluate(() => (window as unknown as { foldChanges: string[] }).foldChanges)).toEqual([]);
  });

  test('r265b 6: the record is never behind a click: its card under the heading, the full record under it (item 7)', async ({ page }) => {
    await page.goto(SP);
    await ready(page);
    const card = page.locator('.fcard');
    await expect(card).toBeVisible();
    await expect(card).toContainText('Every figure on this page names its source and the day it was read.');
    await expect(card).toContainText(/Wild spots: [\d,]+ in range, [\d,]+ open|Spots: /);
    await expect(card).toContainText(/Page built \d{4}-\d{2}-\d{2}/);
    await expect(card.getByRole('link', { name: 'Cite this page' })).toBeVisible();
    await expect(card.getByRole('link', { name: "The page's data" })).toBeVisible();
    const rec = page.locator('details[data-fold="s-facts"]');
    await expect(rec).not.toHaveAttribute('open', '');
    // The heading stands above the card, the card above the fold's row.
    const [h, c, r] = await Promise.all([page.locator('#s-facts'), card, rec.locator('> summary')].map((l) => l.boundingBox()));
    expect(h!.y).toBeLessThan(c!.y);
    expect(c!.y).toBeLessThan(r!.y);
    await rec.locator('> summary').click();
    await expect(rec).toHaveAttribute('open', '');
    await expect(rec.locator('> summary .cltext')).toBeVisible();
    await expect(rec.locator('> summary .optext')).toBeHidden();
    await expect(page.locator('#cite-text')).toBeVisible();
  });

  test('r265b 7: "The record" under the figures opens its section and lands on it, again after the reader closed it; a choice of "Set it beside where you grow" opens "Where you grow" (items 1, 2; rounds 272, 359)', async ({ page }) => {
    await page.goto(CL);
    await ready(page);
    await page.waitForLoadState('networkidle');
    await page.locator('#to-record').click();
    await expect(page.locator('details[data-fold="s-facts"]')).toHaveAttribute('open', '');
    await expect(page.locator('#s-facts')).toBeInViewport();
    // A second tap, the address unchanged, after the reader closed it: it opens again.
    await page.locator('details[data-fold="s-facts"] > summary').click();
    await expect(page.locator('details[data-fold="s-facts"]')).not.toHaveAttribute('open', '');
    await page.locator('#to-record').click();
    await expect(page.locator('details[data-fold="s-facts"]')).toHaveAttribute('open', '');
    // Round 272: the compare row opened the "where you grow" sheet; round 359: each of the four choices that replaced it
    // opens it at its own kind.
    await page.locator('#set-beside summary').click(); // round 450: a small button on a phone
    await page.locator('#set-beside [data-kind=greenhouse]').click();
    await expect(page.locator('#where-temp')).toBeVisible({ timeout: 10_000 });
  });

  test('r265b 8: "Set it beside where you grow" (the compare row until round 359) with nothing set, in its words (item 2); none without a climate', async ({ page }) => {
    await page.goto(SP);
    await ready(page);
    await expect(page.locator('#set-beside')).toHaveCount(0);
    await page.goto(CL);
    await ready(page);
    await page.waitForLoadState('networkidle');
    const box = page.locator('#set-beside');
    await expect(box.locator('h2')).toHaveText('Set it beside where you grow');
    await expect(box.locator('.kind')).toHaveText(['Outdoors', 'Greenhouse', 'Windowsill', 'Under lights']);
    await expect(box.locator('#set-beside-answer')).toHaveText('Each asks one or two figures. The answer appears here, and stays on this device unless you turn on sync.');
  });

  test('r265b 10: the chips and the rows; Full opens every section and a reload keeps it, Brief folds them again (items 5, 10; round 358)', async ({ page }) => {
    // Round 358 (stage 1 of the first-visit rework): Brief and Full, in place of "Open all sections"; the section chips are
    // back on a phone (round 265 had left the link row out).
    await page.goto(CL);
    await ready(page);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('nav.tabs[aria-label="Sections"]')).toBeVisible();
    const sw = page.getByRole('group', { name: 'How much of the page is open' });
    const brief = sw.getByRole('button', { name: 'Brief' }), full = sw.getByRole('button', { name: 'Full' });
    await expect(brief).toHaveAttribute('aria-pressed', 'true');
    for (const s of await folds(page)) expect(s.open, s.id).toBe(false);
    await full.click();
    await expect(full).toHaveAttribute('aria-pressed', 'true');
    for (const s of await folds(page)) expect(s.open, s.id).toBe(true);
    await page.reload();
    await page.waitForLoadState('networkidle');
    for (const s of await folds(page)) expect(s.open, `${s.id} after a reload`).toBe(true);
    await expect(full).toHaveAttribute('aria-pressed', 'true');
    await brief.click();
    for (const s of await folds(page)) expect(s.open, s.id).toBe(false);
    await page.reload();
    for (const s of await folds(page)) expect(s.open, `${s.id} after a reload`).toBe(false);
  });

  test('r265b 11: an open section\'s heading stays under the top bar with Close, and Close returns to the row (item 5)', async ({ page }) => {
    await page.goto(CL);
    await ready(page);
    await page.waitForLoadState('networkidle');
    const sec = page.locator('details[data-fold="s-climate"]');
    await sec.locator('> summary').click();
    await expect(sec).toHaveAttribute('open', '');
    const bar = (await page.locator('#topbar').boundingBox())!.height + (await page.locator('nav.tabs').boundingBox())!.height; // round 358: under the bar and the row of chips
    // Scroll into the middle of the section: its heading stands under the bar, with Close.
    await sec.evaluate((el) => { const r = el.getBoundingClientRect(); scrollTo(0, r.top + scrollY + r.height / 2 - 200); });
    const head = sec.locator('> summary');
    await expect.poll(async () => Math.round((await head.boundingBox())!.y)).toBe(Math.round(bar));
    await expect(head.locator('.cclose')).toBeVisible();
    await expect(head.locator('.cclose')).toHaveText('Close');
    await head.click();
    await expect(sec).not.toHaveAttribute('open', '');
    await expect(head).toBeInViewport();
  });

  test('r265b 12: the brief shows its first sentence, whole, then "more", which shows the rest in place (item 3)', async ({ page }) => {
    await page.goto(CL);
    await ready(page);
    const p = page.locator('.brieftext').filter({ has: page.locator('.brest') });
    await expect(p).toHaveCount(1);
    const first = await p.evaluate((el) => [...el.childNodes].filter((n) => n.nodeType !== Node.COMMENT_NODE).filter((n) => !(n instanceof HTMLElement && (n.classList.contains('brest') || n.classList.contains('briefml')))).map((n) => n.textContent).join(''));
    expect(first.trim()).toMatch(/\.$/);
    await expect(p.locator('.brest')).toBeHidden();
    await p.locator('#brief-more').focus();
    await page.keyboard.press('Space');
    await expect(p.locator('.brest')).toBeVisible();
    await expect(p.locator('label.briefml')).toBeHidden();
    // Nothing rewritten: the parts joined are the whole brief, as a desktop shows it.
    const whole = (await p.textContent())!.replace(/\s*more\s*$/, '').replace(/\s+/g, ' ').trim();
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(p.locator('.brest')).toBeVisible();
    await expect(p.locator('label.briefml')).toBeHidden();
    expect((await p.innerText()).replace(/\s+/g, ' ').trim()).toBe(whole);
  });

  test('r265b 13: printing opens every section and puts back the reader\'s, keeping nothing (printing)', async ({ page }) => {
    await page.goto(CL);
    await ready(page);
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
    for (const s of await folds(page)) expect(s.open, s.id).toBe(true);
    await page.evaluate(() => dispatchEvent(new Event('afterprint')));
    // The reader's state comes back 500 ms after printing (the page's afterprint): wait for it, not for a fixed time.
    await expect.poll(async () => (await folds(page)).every((s) => !s.open)).toBe(true);
    for (const s of await folds(page)) expect(s.open, s.id).toBe(false);
    expect(await page.evaluate(() => localStorage.getItem('cultifolio.openSections') ?? '[]')).toBe('[]');
  });

  test('r265b 14: a page with no habitat climate: no How cold or year rows; the record\'s card shows (items 7, 8)', async ({ page }) => {
    await page.goto(SP);
    await ready(page);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('details[data-fold="s-cold"], details[data-fold="s-climate"]')).toHaveCount(0);
    await expect(page.locator('.fcard')).toBeVisible();
    const quiet = page.locator('#cultivation-quiet');
    const row = page.locator('details[data-fold="s-cultivation"]');
    // One or the other, never both: the quiet line where Cultivation holds nothing else, else a row that says so.
    if (await quiet.isVisible()) {
      await expect(quiet).toHaveText('Growing it · no habitat climate to compare');
      await expect(row).toBeHidden();
    } else {
      await expect(row.locator('.cline')).toHaveText('No habitat climate to compare');
    }
  });

  test('r265b 5: every section\'s content is in the HTML as served', async ({ request }) => {
    const html = await (await request.get(SP)).text();
    expect(html).toContain('id="s-registers"');
    expect(html).toMatch(/<details class="sfold[^"]*"[^>]*open/);
    expect(html).toContain('cfFold(document.currentScript)');
  });
});

// Round 270 (UX-5 4.3): from 900 px Cultivation, From growers, Photographs, Related, Names & registers and Literature are
// rows that open in place (r270b); the other sections are open, as at every width from 701 px. 701 to 899 px: all open.
const ROWS = new Set(['s-cultivation', 's-growers', 's-published', 's-photos', 's-related', 's-registers', 's-research']);
test.describe('r265b between a phone and a desktop', () => {
  test.use({ viewport: { width: 800, height: 900 } });
  test('r265b 1, 2 (800 px): every section open, no line, a heading click does not close it, nothing changes', async ({ page }) => {
    await watchFolds(page);
    await page.goto(SP);
    await ready(page);
    await page.waitForLoadState('networkidle');
    const f = await folds(page);
    for (const s of f) expect({ open: s.open, line: s.line }, s.id).toEqual({ open: true, line: 0 });
    await expect(page.locator('.fcard')).toBeHidden();
    await expect(page.locator('details[data-fold="s-facts"] > summary')).toBeHidden();
    await page.locator('details[data-fold="s-registers"] > summary h2').click();
    await expect(page.locator('details[data-fold="s-registers"]')).toHaveAttribute('open', '');
    expect(await page.evaluate(() => (window as unknown as { foldChanges: string[] }).foldChanges)).toEqual([]);
  });
});

test.describe('r265b on a desktop', () => {
  test.use({ viewport: { width: 1280, height: 900 } });
  test('r265b 1, 2: the rows closed with their line from the first paint, the rest open with none; a heading click does not close an open section', async ({ page }) => {
    await watchFolds(page);
    await page.goto(SP);
    await ready(page);
    await page.waitForLoadState('networkidle');
    const f = await folds(page);
    // From growers with a guide has the guide's card under it instead of a line (item 6), as on a phone.
    for (const s of f) expect({ open: s.open, line: s.line > 0 || s.guide }, s.id).toEqual({ open: !ROWS.has(s.id), line: ROWS.has(s.id) });
    if (f.some((s) => s.guide)) await expect(page.locator('#growers-guide-open')).toBeVisible();
    await expect(page.locator('.fcard')).toBeHidden();
    await expect(page.locator('details[data-fold="s-facts"] > summary')).toBeHidden();
    await page.locator('details[data-fold="s-habitat"] > summary h2').click();
    await expect(page.locator('details[data-fold="s-habitat"]')).toHaveAttribute('open', '');
    expect(await page.evaluate(() => (window as unknown as { foldChanges: string[] }).foldChanges)).toEqual([]);
  });
  test('r265b 9: on a desktop too, "The record" under the figures and "Set it beside where you grow", the compare row until round 359 (items 1, 2)', async ({ page }) => {
    await page.goto(CL);
    await ready(page);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('#set-beside')).toBeVisible();
    await expect(page.locator('#set-beside')).toContainText('Set it beside where you grow');
    await page.locator('#to-record').click();
    await expect(page.locator('#s-facts')).toBeInViewport();
  });
});
