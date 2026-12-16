/**
 * Round 283, the gate finding of 16 December (docs/REVIEW-ROUND-283.md; docs/GATE-FAILURES.md): smoke-3's round 59 test
 * (WCAG 2.4.11) failed once in WebKit on 18940c96 and passed on its retry: Shift+Tab from the foot of Copiapoa cinerea
 * reached the chromosome count's reference link in Names & registers, and the link was left under that section's
 * sticky heading (H2.sec). 60 repeats on the PC's WebKit passed.
 *
 * The cause, in keepFocusClear (src/lib/ui/focus.ts, round 59): one frame after a control takes focus by keyboard it
 * measures what covers the top of the screen and scrolls the control clear of it by 8 px. It measured once, before its
 * own scroll. A control off the screen above, in a section whose end is above the screen's top, has no heading stuck over
 * the screen when it is measured: the top bar alone, 52 px at 390, so the control was brought to 60 px. That scroll
 * brings its section under the bar, the section's heading sticks at 52 to 100 px, and the control is under it. The
 * engines bring an off-screen control in themselves when it is focused, before that frame, which hides the fault; a
 * WebKit that had not yet done so when the frame ran (a loaded runner) showed it. Now the measure is taken again after
 * the scroll, until nothing new covers the control.
 *
 * Proves, at 390 in each engine, on Copiapoa cinerea with its sections open, for a link in Names & registers focused by
 * keyboard without the engine's own scroll (`preventScroll`, as the late engine), from where its section has ended
 * above the screen: the link ends clear of every bar and heading (round 59's own check), and clear by 8 px.
 *
 * On 18940c96: FAILED in every engine (the link left at 60 px under H2.sec).
 */
import { test, expect, type Page } from '@playwright/test';

async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

test('r283c 1: a link focused by keyboard from below its section\'s end is not left under the heading that sticks when it is scrolled to, at 390', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 640 });
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  const link = page.locator('#chromosome-line a[href]').first();
  await expect(link).toBeAttached();
  // The section's end 40 px above the screen's top: no heading of it is stuck, and the link is off the screen above.
  const setup = await link.evaluate(async (a: HTMLElement) => {
    const sec = a.closest('details.sfold') as HTMLElement;
    window.scrollBy(0, sec.getBoundingClientRect().bottom + 40);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return { secBottom: Math.round(sec.getBoundingClientRect().bottom), linkTop: Math.round(a.getBoundingClientRect().top), depth: Math.round(a.getBoundingClientRect().top - sec.getBoundingClientRect().top) };
  });
  expect(setup.secBottom).toBeLessThan(0);
  expect(setup.linkTop).toBeLessThan(0);
  expect(setup.depth, 'the link far enough into its section for the heading to stick over it').toBeGreaterThan(200);
  // A key first, so the focus counts as the keyboard's; then focus without the engine's own scroll.
  await page.keyboard.press('Shift');
  await link.evaluate((a: HTMLElement) => a.focus({ preventScroll: true }));
  const end = await page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
    const el = document.activeElement as HTMLElement;
    const r = [...el.getClientRects()].find((b) => b.width > 0 && b.height > 0)!;
    const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    const heading = el.closest('details.sfold')!.querySelector(':scope > summary')!.getBoundingClientRect();
    return {
      covered: at && (at === el || el.contains(at) || at.contains(el)) ? null : `${el.tagName} "${(el.textContent ?? '').trim().slice(0, 30)}" at ${Math.round(r.top)} px under ${at?.tagName}.${at?.className}`,
      gap: Math.round(r.top - heading.bottom),
    };
  });
  expect(end.covered).toBeNull();
  expect(end.gap).toBeGreaterThanOrEqual(7);
});
