/**
 * Round 155 (the look hand-off's 49): the top bar and the footer.
 *
 * Proves: at 1280 px the bar's row holds the three places and Add, and About, Labels and Settings are reached from More
 * at 1280 and at 390; the footer's first line is the site's own sentence on every kind of page; /about/how holds the
 * sentence about the AI coding agent; on a 390 px phone the space between the page's last section and the footer is one
 * section's padding.
 *
 * On d4e6736: the row held About, Labels and Settings at 1280; the footer's first line was "Made by Jonathan, …"; the
 * species page's last section ended 140 px above the footer on a phone (main and the footer each kept the tab bar's
 * room). FAILED.
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
import { menuGroup } from './helpers/menu';

test.use({ serviceWorkers: 'block' });
// Round 198 (the review hand-off's 72.13): the first words are the site's short form ($lib/ui/site-words).
const LINE = 'A reference to plants and their native habitats, to inform cultivation, with a private plant record. Every figure names its source and the day it was read. No text about a species is generated.';

test('r155a 1: the row is the places and Add (Growers and Compare among them at 1,280, round 273); About, Labels and Settings are in More at every width', async ({ page }) => {
  for (const w of [1280, 390]) {
    await page.setViewportSize({ width: w, height: 844 });
    await page.goto('/'); await ready(page);
    if (w === 1280) {
      await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link')).toHaveText(['Reference', 'My plants', 'Today', 'Growers', 'Compare']);
      await expect(page.locator('#topbar a.addbtn')).toBeVisible();
    }
    const more = w === 1280 ? page.getByRole('button', { name: 'Menu' }) : page.locator('#tabbar button.moretab');
    await expect.poll(async () => { await more.click(); return more.getAttribute('aria-expanded'); }).toBe('true');
    for (const [l, g] of [['About Cultifolio', 'About'], ['Labels', 'Your plants'], ['Settings', null]] as const) {
      if (g) await menuGroup(page, g); // round 450
      await expect(page.locator('#menu').getByRole('link', { name: l, exact: true })).toBeVisible();
    }
    await page.keyboard.press('Escape');
  }
});

test('r155a 2: the footer\'s first line is the site\'s sentence on every kind of page, and /about/how names the tool', async ({ page }) => {
  for (const p of ['/', '/species/copiapoa-cinerea', '/plants', '/about', '/about/how', '/growers']) {
    await page.goto(p); await ready(page);
    await expect(page.locator('footer.credits .made')).toHaveText(LINE);
    await expect(page.locator('footer.credits')).not.toContainText('Made by');
  }
  await page.goto('/about/how'); await ready(page);
  await expect(page.locator('main')).toContainText('Claude, an AI coding agent, with which the app itself is built. No text about a species is written by it.');
});

test('r155a 3: on a 390 px phone the last section ends one section\'s padding above the footer', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const s of ['copiapoa-cinerea', 'welwitschia-mirabilis']) {
    await page.goto('/species/' + s); await ready(page);
    const gap = await page.evaluate(() => {
      const art = document.querySelector('main > article, main > :last-child')!.getBoundingClientRect();
      return document.querySelector('footer.credits')!.getBoundingClientRect().top - art.bottom;
    });
    const pad = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pad-section')));
    expect(gap, s).toBeLessThanOrEqual(pad + 2);
  }
});
