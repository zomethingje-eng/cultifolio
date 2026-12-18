/**
 * r315b, round 315 (the reviewer's reply 22): on every served fixture page, "How cold it gets" and its rows in the
 * section index stand where `coldSectionDrawn` says, the rule the page's load tells the lists (r315a holds the load
 * and the lists). A page with a habitat climate draws the section; a page with none draws neither the section nor a
 * row that points to it; and no line of a list stands in that section, since the word for `cold` is not yet turned.
 * Every fixture page, at 1280 (the section index) and at 390 (the phone's).
 */
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ready } from './helpers/smoke';

/** `coldSectionDrawn`'s rule, written out (its module reads the app's aliases, which a spec cannot): a habitat climate.
 * r315a holds that the module's rule is the page's condition and the load's `homes`. */
const coldSectionDrawn = (c: { status: string }) => c.status === 'ok';
const index = JSON.parse(readFileSync('fixtures/dossiers/index.json', 'utf8')) as Array<{ slug: string; key: string }>;
const pages = index.flatMap((e) => {
  try { return [{ slug: e.slug, drawn: coldSectionDrawn((JSON.parse(readFileSync(`fixtures/dossiers/s/v3/${e.key}.json`, 'utf8')) as { climate: { status: string } }).climate) }]; } catch { return []; }
});

test('r315b: "How cold it gets" is drawn on a fixture page exactly where the rule says @phone', async ({ page }) => {
  expect(pages.filter((p) => p.drawn).length, 'pages that draw it').toBeGreaterThan(0);
  expect(pages.filter((p) => !p.drawn).length, 'pages that do not').toBeGreaterThan(0);
  for (const p of pages) {
    await page.goto(`/species/${p.slug}`); await ready(page);
    await expect(page.locator('[data-fold="s-cold"]'), p.slug).toHaveCount(p.drawn ? 1 : 0);
    await expect(page.locator('#hardiness'), p.slug).toHaveCount(p.drawn ? 1 : 0);
    if (!p.drawn) await expect(page.locator('a[href="#hardiness"]'), p.slug).toHaveCount(0);
    await expect(page.locator('[data-fold="s-cold"] [data-ls]'), p.slug).toHaveCount(0);
  }
});
