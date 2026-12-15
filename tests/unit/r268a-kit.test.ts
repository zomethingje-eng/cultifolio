/**
 * Round 268 (UX-5 2.3 and 1.7): the shared pieces that rounds 269 to 275 use, built first so the tracks only use them.
 * The sheet is a dialog: focus moves in, Escape closes it, focus returns to the control that opened it, a press on the
 * dimmed page closes it; a phone sheet rises from the bottom with an 18 px top radius, a desktop one is 480 px and
 * centred. A chip says whether it is pressed and is 44 px to press; the figure tile sets its measure's colour beside its
 * name; the comparison card holds three figures in a row; the row that opens in place is a <details> (so it reads with
 * scripts off) with its one line of fact.
 *
 * On 251c569: src/lib/ui/kit/ did not exist (each FAILED at the import).
 */
import { describe, it, expect, afterAll } from 'vitest';
import { render } from 'svelte/server';
import Kit from './harness/R268Kit.svelte';
import { mount, stopMounting } from './helpers/mount';

afterAll(stopMounting, 60_000); // round 281: closing the browser and its server ran past 10 s under the whole suite's load (15 December)

describe('r268a 1: the pieces as served, scripts off', () => {
  const h = render(Kit).body.replace(/<!--[^]*?-->/g, '');
  it('the row is a <details> with its heading and fact in the summary, its contents in the page', () => {
    expect(h).toMatch(/<details class="orow[^"]*" id="row"[^>]*>\s*<summary[^>]*>[^]*<h2 class="t[^"]*">Where it grows wild<\/h2>[^]*Northern Chile, coastal fog desert[^]*<\/summary>/);
    expect(h).toContain('id="inside"');
  });
  it('a chip button says it is not pressed; a filter chip that is on is a link marked current', () => {
    expect(h).toMatch(/<button type="button" class="chip[^"]*"[^>]*aria-pressed="false"/);
    expect(h).toMatch(/<a class="chip[^"]*fon[^"]*" href="\/browse\?f=cold"[^>]*aria-current="true"/);
  });
  it('the figure tile names its measure beside the colour; the card has three figures', () => {
    expect(h).toContain('style="--m: var(--m-cold)"');
    expect(h).toContain('<p class="nm');
    expect((h.match(/<dt/g) ?? []).length).toBe(3);
  });
  it('the sheet is a closed dialog named by its heading', () => {
    expect(h).toMatch(/<dialog class="sheet[^"]*" aria-labelledby="loc-h"/);
    expect(h).not.toMatch(/<dialog[^>]* open/);
  });
});

describe('r268a 2: in a browser', () => {
  it('the sheet takes focus, Escape closes it and gives focus back; the dimmed page closes it; phone and desktop shapes', async () => {
    const m = await mount('tests/unit/harness/R268Kit.svelte', {}, { viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
    try {
      const p = m.page;
      await p.emulateMedia({ reducedMotion: 'reduce' }); // shapes measured at rest, not mid-slide
      await p.locator('#opener').focus();
      await p.locator('#opener').click();
      await expect.poll(() => p.evaluate(() => (document.querySelector('dialog.sheet') as HTMLDialogElement).open)).toBe(true);
      expect(await p.evaluate(() => !!document.activeElement?.closest('dialog.sheet')), 'focus moved into the sheet').toBe(true);
      const box = await p.locator('dialog.sheet .panel').boundingBox();
      expect(Math.round(box!.y + box!.height), 'a phone sheet sits on the bottom').toBe(800);
      expect(await p.locator('dialog.sheet .panel').evaluate((e) => getComputedStyle(e).borderTopLeftRadius)).toBe('18px');
      await p.keyboard.press('Escape');
      await expect.poll(() => p.evaluate(() => (document.querySelector('dialog.sheet') as HTMLDialogElement).open)).toBe(false);
      expect(await p.evaluate(() => document.activeElement?.id), 'focus back on the opener').toBe('opener');
      await expect.poll(() => p.locator('#closes').textContent()).toBe('1'); // drawn after the close event, not with it
      await p.locator('#opener').click();
      await p.mouse.click(195, 20); // the dimmed page above the panel
      await expect.poll(() => p.evaluate(() => (document.querySelector('dialog.sheet') as HTMLDialogElement).open)).toBe(false);
      await expect.poll(() => p.locator('#closes').textContent()).toBe('2'); // drawn after the close event, not with it
      await p.setViewportSize({ width: 1280, height: 800 });
      await p.locator('#opener').click();
      const d = await p.locator('dialog.sheet .panel').boundingBox();
      expect(Math.round(d!.width), 'the desktop dialog is 480 px').toBe(480);
      expect(Math.abs(d!.x + d!.width / 2 - 640), 'and centred').toBeLessThan(2);
      await p.locator('dialog.sheet .x').click();
      expect(await p.evaluate(() => document.activeElement?.id)).toBe('opener');
    } finally {
      await m.close();
    }
  }, 180_000);
  it('a chip is 44 px to press and toggles aria-pressed; the row opens in place', async () => {
    const m = await mount('tests/unit/harness/R268Kit.svelte', {}, { viewport: { width: 390, height: 800 } });
    try {
      const p = m.page;
      const chip = p.getByRole('button', { name: 'Outdoors' });
      expect(Math.round((await chip.boundingBox())!.height)).toBeGreaterThanOrEqual(44);
      await chip.click();
      await expect.poll(() => chip.getAttribute('aria-pressed')).toBe('true');
      expect(await p.locator('#inside').isVisible()).toBe(false);
      await p.locator('#row summary').click();
      await expect.poll(() => p.locator('#inside').isVisible()).toBe(true);
    } finally {
      await m.close();
    }
  }, 180_000);
});
