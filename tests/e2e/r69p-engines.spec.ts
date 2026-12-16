/**
 * Round sixty-nine, agent P (triage-68 P4, IND-13): the fixture home at 390 px moved by a line in Firefox when the web
 * fonts arrived, because the count beside the title fitted on the title's line in one face and not in the other. The
 * count now has a row of its own on a phone, whatever the face, so nothing under it depends on the face's width. Failed
 * on the base: the fixture's count sat on the title's line.
 */
import { test, expect, type Page } from '@playwright/test';

async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });

/**
 * Round eighty-seven (plan D1, DESIGN-87): the visitor's front page leads with one figure, not a title and a count; the
 * count is in the plain facts under it. Round 271: the figure's sentence heads "How it is made" (UX-5 part 3, item 10). What IND-13 asked of the head is asked of the lead: its sentence wraps at the same
 * words in a narrower and a wider face and in the fallback faces, so what follows it does not move a line.
 */
async function leadLines(p: Page) {
  return p.locator('#front-how .chainh').evaluate((h) => Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight)));
}

test('r69p P4: at 390 px the front page\'s lead is as many lines in a narrow face, a wide one and the fallback faces alike (IND-13)', async ({ browser, baseURL }) => {
  // Four contexts, each loading the front page: 30 s ran out once under four engines at once (rounds 121 and 122's gate,
  // passing on its retry; 8.6 s in Firefox the same run).
  test.setTimeout(60_000);
  const lines: Record<string, number> = {};
  for (const face of ['web', 'narrow', 'wide', 'fallback'] as const) {
    const ctx = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, locale: 'en-GB', serviceWorkers: 'block' });
    if (face === 'fallback') await ctx.route(/\.woff2(\?|$)/, (r) => r.abort()); // the site's own files never arrive
    const page = await ctx.newPage();
    await page.goto('/'); await ready(page);
    await page.evaluate(() => document.fonts.ready);
    if (face === 'narrow' || face === 'wide') await page.addStyleTag({ content: `#front-how .chainh { letter-spacing: ${face === 'narrow' ? '-0.01em' : '0.01em'}; }` });
    lines[face] = await leadLines(page);
    await ctx.close();
  }
  expect(new Set(Object.values(lines)).size, JSON.stringify(lines)).toBe(1);
});

/**
 * Round 194's follow-up (merge4's gate, 5 December 2026): the front page's pitch, its title and the paragraph under it, is
 * as many lines in the web face, a narrower and a wider one and the fallback faces. Round 194's title at 1.8125rem took
 * three lines in the web face and two in WebKit's and Firefox's fallback faces, and what follows the head moved 33 px (the
 * next test, and r67h engines 4 in WebKit). On 9f3aa6a: FAILED in WebKit and Firefox (title {web 3, fallback 2}).
 */
test('r69p P4: at 390 px the front page\'s title and pitch are as many lines in a narrow face, a wide one and the fallback faces alike', async ({ browser, baseURL }) => {
  test.setTimeout(60_000);
  const lines: Record<string, string> = {};
  for (const face of ['web', 'narrow', 'wide', 'fallback'] as const) {
    const ctx = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, locale: 'en-GB', serviceWorkers: 'block' });
    if (face === 'fallback') await ctx.route(/\.woff2(\?|$)/, (r) => r.abort());
    const page = await ctx.newPage();
    await page.goto('/'); await ready(page);
    await page.evaluate(() => document.fonts.ready);
    if (face === 'narrow' || face === 'wide') await page.addStyleTag({ content: `.frontpitch #front-h, .frontpitch .frontwhat { letter-spacing: ${face === 'narrow' ? '-0.01em' : '0.01em'}; }` });
    lines[face] = await page.evaluate(() => ['#front-h', '.frontpitch .frontwhat'].map((s) => { const e = document.querySelector(s) as HTMLElement; /* round 263: each of the three paragraphs */ return Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)); }).join(' and '));
    await ctx.close();
  }
  expect(new Set(Object.values(lines)).size, JSON.stringify(lines)).toBe(1);
});

test('r69p P4: what follows the head starts where it did whichever faces are in use (IND-13)', async ({ browser, baseURL }) => {
  const ys: number[] = [];
  for (const fonts of ['web', 'fallback'] as const) {
    const ctx = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, locale: 'en-GB', serviceWorkers: 'block' });
    if (fonts === 'fallback') await ctx.route(/\.woff2(\?|$)/, (r) => r.abort());
    const page = await ctx.newPage();
    await page.goto('/'); await ready(page);
    if (fonts === 'web') await page.evaluate(() => document.fonts.ready);
    const box = (await page.locator('main section.frontpitch').boundingBox())!; // round 271: the pitch is the head; the lead's sentence moved under "How it is made"
    ys.push(box.y + box.height); // where what follows the head starts
    await ctx.close();
  }
  // The faces are scaled to the same average width, not the same height: a few pixels, never a line.
  expect(Math.abs(ys[0] - ys[1])).toBeLessThan(8);
});
